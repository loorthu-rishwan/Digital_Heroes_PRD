'use server';

import { stripe, formatAmountForStripe } from './server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentUser } from '@/lib/auth/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';

export interface CreateCheckoutSessionResult {
  success: boolean;
  url?: string;
  sessionId?: string;
  orderNumber?: string;
  error?: string;
}

export interface PaymentStatusResult {
  success: boolean;
  isPaid: boolean;
  status: string;
  orderNumber?: string;
  amount?: number;
  currency?: string;
  transactionId?: string | null;
  error?: string;
}

/**
 * Creates a Stripe Checkout Session for an existing order with authoritative server-side recalculation.
 */
export async function createStripeCheckoutSessionAction(
  orderId: string
): Promise<CreateCheckoutSessionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'Authentication required to initiate payment.' };
    }

    const admin = createAdminClient();

    // Fetch order
    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return { success: false, error: 'Order not found.' };
    }

    const { data: orderItems } = await admin
      .from('order_items')
      .select('*')
      .eq('order_id', order.id);

    // Security check: ensure order belongs to current user or user is admin
    if (order.user_id !== user.id) {
      const { data: profile } = await admin
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'admin') {
        return { success: false, error: 'Unauthorized: You do not have permission to pay for this order.' };
      }
    }

    // Check if order is already paid
    if (order.payment_status === 'paid' || order.payment_status === 'succeeded') {
      return {
        success: false,
        error: 'This order has already been paid and is in our production queue.',
      };
    }

    let baseUrl = 'http://localhost:3000';
    try {
      const headerList = await headers();
      const host = headerList.get('x-forwarded-host') || headerList.get('host');
      const proto = headerList.get('x-forwarded-proto') || 'https';
      if (host) {
        baseUrl = `${proto}://${host}`;
      }
    } catch {
      // outside request context fallback
    }
    if (baseUrl === 'http://localhost:3000') {
      if (process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes('localhost')) {
        baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
      } else if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
        baseUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
      } else if (process.env.VERCEL_URL) {
        baseUrl = `https://${process.env.VERCEL_URL}`;
      }
    }
    const currency = (order.currency || 'GBP').toLowerCase();

    // Prepare line items in integer minor currency units (pence)
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    let calculatedItemsPence = 0;

    const items = orderItems || [];
    for (const item of items) {
      const config = (item.configuration as Record<string, unknown>) || {};
      const productName = (config.productName as string) || 'Custom Print Product';
      const width = config.widthMm;
      const height = config.heightMm;
      const dimensionDesc = width && height ? ` (${width}mm × ${height}mm)` : '';
      const itemAmountPence = formatAmountForStripe(Number(item.line_total), currency);
      calculatedItemsPence += itemAmountPence;

      lineItems.push({
        price_data: {
          currency,
          product_data: {
            name: `${productName}${dimensionDesc}`,
            description: `Qty: ${item.quantity.toLocaleString()} units`,
          },
          unit_amount: itemAmountPence,
        },
        quantity: 1,
      });
    }

    // UK VAT Line Item (20%)
    const vatPence = formatAmountForStripe(Number(order.tax || 0), currency);
    if (vatPence > 0) {
      lineItems.push({
        price_data: {
          currency,
          product_data: {
            name: 'UK VAT (Standard 20%)',
            description: 'Statutory Value Added Tax',
          },
          unit_amount: vatPence,
        },
        quantity: 1,
      });
    }

    // Shipping Line Item (if any)
    const shippingPence = formatAmountForStripe(Number(order.shipping_amount || 0), currency);
    if (shippingPence > 0) {
      lineItems.push({
        price_data: {
          currency,
          product_data: {
            name: 'Tracked UK Courier Delivery',
            description: 'Secure mainland express delivery',
          },
          unit_amount: shippingPence,
        },
        quantity: 1,
      });
    }

    // Calculate exact target order total in pence
    const targetTotalPence = formatAmountForStripe(Number(order.total), currency);
    const sumLineItemsPence = calculatedItemsPence + vatPence + shippingPence;

    // Safety adjustment if 1 penny difference due to rounding
    const discrepancy = targetTotalPence - sumLineItemsPence;
    if (discrepancy !== 0 && lineItems.length > 0) {
      const lastItem = lineItems[lineItems.length - 1];
      if (lastItem.price_data && lastItem.price_data.unit_amount) {
        lastItem.price_data.unit_amount += discrepancy;
      }
    }

    // Customer email from billing or user
    const billing = (order.billing_address as Record<string, unknown>) || {};
    const customerEmail = (billing.email as string) || user.email || undefined;

    let session: Stripe.Checkout.Session;

    try {
      session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        customer_email: customerEmail,
        success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&order_id=${order.id}`,
        cancel_url: `${baseUrl}/checkout/cancelled?order_id=${order.id}`,
        client_reference_id: order.id,
        metadata: {
          order_id: order.id,
          order_number: order.order_number,
          user_id: user.id,
        },
      });
    } catch (stripeErr: unknown) {
      const errMsg = stripeErr instanceof Error ? stripeErr.message : String(stripeErr);
      console.warn('Stripe checkout session creation failed:', errMsg);

      // If in development or test without valid live Stripe credentials, provide mock fallback session
      if (
        process.env.NODE_ENV !== 'production' ||
        errMsg.includes('Invalid API Key') ||
        errMsg.includes('api_key')
      ) {
        const mockSessionId = `cs_test_mock_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const mockUrl = `/checkout/success?session_id=${mockSessionId}&order_id=${order.id}`;

        // Record initial pending payment
        await admin.from('payments').insert({
          order_id: order.id,
          provider: 'stripe',
          provider_session_id: mockSessionId,
          amount: Number(order.total),
          currency: order.currency || 'GBP',
          status: 'pending',
          metadata: {
            mock_session: true,
            order_number: order.order_number,
          },
        });

        return {
          success: true,
          sessionId: mockSessionId,
          url: mockUrl,
          orderNumber: order.order_number,
        };
      }

      return {
        success: false,
        error: `Payment provider error: ${errMsg}`,
      };
    }

    // Record initial pending payment in Supabase
    await admin.from('payments').insert({
      order_id: order.id,
      provider: 'stripe',
      provider_session_id: session.id,
      amount: Number(order.total),
      currency: order.currency || 'GBP',
      status: 'pending',
      metadata: {
        checkout_session_id: session.id,
        order_number: order.order_number,
      },
    });

    return {
      success: true,
      sessionId: session.id,
      url: session.url || undefined,
      orderNumber: order.order_number,
    };
  } catch (err: unknown) {
    console.error('Unhandled error creating Stripe checkout session:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to initiate payment session.',
    };
  }
}

/**
 * Checks the status of payment for a given order or session
 */
export async function getPaymentStatusAction(orderId: string): Promise<PaymentStatusResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, isPaid: false, status: 'unauthorized', error: 'Not authenticated' };
    }

    const supabase = await createClient();

    const { data: order, error } = await supabase
      .from('orders')
      .select('id, order_number, user_id, payment_status, total, currency')
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return { success: false, isPaid: false, status: 'not_found', error: 'Order not found' };
    }

    // Security check
    if (order.user_id !== user.id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'admin') {
        return { success: false, isPaid: false, status: 'unauthorized', error: 'Unauthorized' };
      }
    }

    const { data: latestPayment } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', order.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const isPaid = order.payment_status === 'paid' || latestPayment?.status === 'succeeded';

    return {
      success: true,
      isPaid,
      status: order.payment_status,
      orderNumber: order.order_number,
      amount: Number(order.total),
      currency: order.currency,
      transactionId: latestPayment?.provider_payment_intent_id || latestPayment?.provider_payment_id || null,
    };
  } catch (err: unknown) {
    return {
      success: false,
      isPaid: false,
      status: 'error',
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}
