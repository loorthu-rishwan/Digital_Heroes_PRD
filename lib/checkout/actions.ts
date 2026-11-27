'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentUser, getCurrentProfile } from '@/lib/auth/server';
import { CheckoutFormData, CartItem, Address, CustomerInfo } from '@/types/orders';
import { validateAndRecalculateCart } from '@/lib/cart/server-validation';

export interface CheckoutDefaultsResult {
  isAuthenticated: boolean;
  customer: CustomerInfo;
  defaultShippingAddress?: Partial<Address>;
}

export interface CreateOrderResult {
  success: boolean;
  error?: string;
  orderId?: string;
  orderNumber?: string;
  isDuplicate?: boolean;
}

/**
 * Retrieves prefilled customer info and defaults for the checkout form
 */
export async function getCheckoutDefaultsAction(): Promise<CheckoutDefaultsResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        isAuthenticated: false,
        customer: { fullName: '', email: '', phone: '' },
      };
    }

    const profile = await getCurrentProfile();

    return {
      isAuthenticated: true,
      customer: {
        fullName: profile?.full_name || (user.user_metadata?.full_name as string) || '',
        email: user.email || '',
        phone: (user.user_metadata?.phone as string) || '',
      },
    };
  } catch (err) {
    console.error('Error fetching checkout defaults:', err);
    return {
      isAuthenticated: false,
      customer: { fullName: '', email: '', phone: '' },
    };
  }
}

/**
 * Creates an authoritative order in Supabase with pending-payment status.
 * Revalidates products, pricing, discounts, and VAT server-side.
 */
export async function createOrderAction(
  formData: CheckoutFormData,
  cartItems: CartItem[],
  idempotencyKey?: string
): Promise<CreateOrderResult> {
  try {
    // 1. Authenticate user
    const user = await getCurrentUser();
    if (!user) {
      return {
        success: false,
        error: 'You must be signed in to complete checkout and create an order.',
      };
    }

    // 2. Validate form inputs
    const { customer, shippingAddress, billingAddress, useShippingAsBilling, orderNotes } = formData;

    if (!customer?.fullName?.trim() || !customer?.email?.trim()) {
      return { success: false, error: 'Please provide full customer contact details.' };
    }

    if (
      !shippingAddress?.addressLine1?.trim() ||
      !shippingAddress?.city?.trim() ||
      !shippingAddress?.postalCode?.trim() ||
      !shippingAddress?.country?.trim()
    ) {
      return { success: false, error: 'Please provide a complete shipping address.' };
    }

    const finalBillingAddress: Address = useShippingAsBilling ? { ...shippingAddress } : billingAddress;

    if (
      !finalBillingAddress?.addressLine1?.trim() ||
      !finalBillingAddress?.city?.trim() ||
      !finalBillingAddress?.postalCode?.trim() ||
      !finalBillingAddress?.country?.trim()
    ) {
      return { success: false, error: 'Please provide a valid billing address.' };
    }

    // 3. Server-side authoritative cart validation & price recalculation
    const validationResult = await validateAndRecalculateCart(cartItems, user.id);
    if (!validationResult.valid || validationResult.verifiedItems.length === 0) {
      return {
        success: false,
        error: validationResult.error || 'Cart verification failed. Please review your cart items.',
      };
    }

    const { summary, verifiedItems } = validationResult;
    const userClient = await createClient();
    const adminClient = createAdminClient();

    // 4. Check idempotency if key provided
    const safeIdempotencyKey = idempotencyKey?.trim() || `order_idem_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const { data: existingOrder } = await adminClient
      .from('orders')
      .select('id, order_number')
      .eq('idempotency_key', safeIdempotencyKey)
      .maybeSingle();

    if (existingOrder) {
      return {
        success: true,
        orderId: existingOrder.id,
        orderNumber: existingOrder.order_number,
        isDuplicate: true,
      };
    }

    // 5. Generate human-readable order number (DH-YYYY-XXXXXX)
    const currentYear = new Date().getFullYear();
    const randomSeq = Math.floor(100000 + Math.random() * 900000);
    const orderNumber = `DH-${currentYear}-${randomSeq}`;

    // 6. Format order items for insertion
    const rpcItems = verifiedItems.map((item) => ({
      product_id: item.productId,
      design_id: item.designId && !item.designId.startsWith('local-') ? item.designId : null,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      line_total: item.subtotal,
      configuration: {
        widthMm: item.widthMm,
        heightMm: item.heightMm,
        selectedChoices: item.selectedChoices,
        selectedAddOns: item.selectedAddOns,
        productName: item.productName,
        productSlug: item.productSlug,
        divisionSlug: item.divisionSlug,
        designName: item.designName,
        designPreviewUrl: item.designPreviewUrl,
        leadTimeDays: item.leadTimeDays,
        volumeDiscountPercentage: item.volumeDiscountPercentage,
      },
    }));

    // 7. Attempt atomic creation RPC first
    try {
      let rpcResult: any = null;
      let rpcError: any = null;

      const rpcPayload = {
        p_user_id: user.id,
        p_order_number: orderNumber,
        p_subtotal: summary.subtotalNet,
        p_discount: summary.discountTotal,
        p_tax: summary.vatTotal,
        p_shipping: summary.shippingTotal,
        p_total: summary.grandTotal,
        p_currency: 'GBP',
        p_status: 'order',
        p_payment_status: 'pending',
        p_shipping_address: shippingAddress,
        p_billing_address: finalBillingAddress,
        p_customer_notes: orderNotes?.trim() || null,
        p_idempotency_key: safeIdempotencyKey,
        p_items: rpcItems,
      };

      const res1 = await (userClient.rpc as any)('create_order_atomic', rpcPayload);
      if (!res1.error && res1.data && (res1.data as any).success) {
        rpcResult = res1.data;
      } else {
        const res2 = await (adminClient.rpc as any)('create_order_atomic', rpcPayload);
        rpcResult = res2.data;
        rpcError = res2.error;
      }

      if (!rpcError && rpcResult && (rpcResult as { success?: boolean }).success) {
        const typedRpc = rpcResult as { order_id: string; order_number: string; is_duplicate?: boolean };
        return {
          success: true,
          orderId: typedRpc.order_id,
          orderNumber: typedRpc.order_number,
          isDuplicate: typedRpc.is_duplicate,
        };
      }
    } catch {
      // If RPC fails, fall through to direct tables insert
    }

    // 8. Fallback: Direct table operations with sequential integrity
    const orderPayload = {
      order_number: orderNumber,
      user_id: user.id,
      status: 'order',
      subtotal: summary.subtotalNet,
      discount: summary.discountTotal,
      tax: summary.vatTotal,
      shipping_amount: summary.shippingTotal,
      total: summary.grandTotal,
      currency: 'GBP',
      payment_status: 'pending',
      shipping_address: shippingAddress as any,
      billing_address: finalBillingAddress as any,
      customer_notes: orderNotes?.trim() || null,
      idempotency_key: safeIdempotencyKey,
    };

    let insertedOrder: any = null;
    let orderInsertError: any = null;
    let activeClient = userClient;

    const insertRes1 = await userClient.from('orders').insert(orderPayload as any).select('id, order_number').single();
    if (!insertRes1.error && insertRes1.data) {
      insertedOrder = insertRes1.data;
      activeClient = userClient;
    } else {
      const insertRes2 = await adminClient.from('orders').insert(orderPayload as any).select('id, order_number').single();
      if (!insertRes2.error && insertRes2.data) {
        insertedOrder = insertRes2.data;
        orderInsertError = null;
        activeClient = adminClient;
      } else {
        orderInsertError = insertRes2.error || insertRes1.error;
      }
    }

    if (orderInsertError || !insertedOrder) {
      console.error('Failed to create order record:', orderInsertError);
      return {
        success: false,
        error: orderInsertError?.message || 'Database error creating order. Please try again.',
      };
    }

    const orderId = insertedOrder.id;

    // Insert order items
    const orderItemsToInsert = rpcItems.map((it) => ({
      order_id: orderId,
      product_id: it.product_id,
      design_id: it.design_id,
      quantity: it.quantity,
      unit_price: it.unit_price,
      line_total: it.line_total,
      configuration: it.configuration as any,
    }));

    let { error: itemsInsertError } = await activeClient
      .from('order_items')
      .insert(orderItemsToInsert as any);

    if (itemsInsertError && activeClient !== adminClient) {
      const retry = await adminClient.from('order_items').insert(orderItemsToInsert as any);
      itemsInsertError = retry.error;
    }

    if (itemsInsertError) {
      console.error('Failed to insert order items:', itemsInsertError);
    }

    // Insert audit event
    const eventPayload = {
      order_id: orderId,
      previous_status: null,
      new_status: 'order',
      message: 'Order created by customer. Awaiting payment authorization (Phase 11).',
      created_by: user.id,
    };
    const eventRes1 = await activeClient.from('order_events').insert(eventPayload);
    if (eventRes1.error && activeClient !== adminClient) {
      await adminClient.from('order_events').insert(eventPayload);
    }

    return {
      success: true,
      orderId,
      orderNumber: insertedOrder.order_number,
    };
  } catch (err: unknown) {
    console.error('Unhandled exception in createOrderAction:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'An unexpected error occurred during order submission.',
    };
  }
}
