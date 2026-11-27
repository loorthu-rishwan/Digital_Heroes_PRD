import { createAdminClient } from '@/lib/supabase/admin';
import {
  sendPaymentSuccessEmail,
  sendInvoiceReadyEmail,
} from '@/lib/email/service';

export interface SettlePaymentParams {
  orderId: string;
  sessionId?: string;
  paymentIntentId?: string | null;
  amount?: number;
  currency?: string;
  customerEmail?: string;
  customerName?: string;
}

export interface SettlePaymentResult {
  success: boolean;
  isPaid: boolean;
  orderNumber?: string;
  invoiceNumber?: string;
  downloadUrl?: string;
  error?: string;
}

/**
 * Authoritative payment settlement:
 * 1. Updates payments table to 'succeeded'
 * 2. Advances order status to 'artwork' and payment_status to 'paid'
 * 3. Records audit log in order_events
 * 4. Generates UK VAT invoice PDF
 * 5. Dispatches customer confirmation emails
 */
export async function settleOrderPayment({
  orderId,
  sessionId,
  paymentIntentId,
  amount,
  currency = 'GBP',
  customerEmail,
  customerName,
}: SettlePaymentParams): Promise<SettlePaymentResult> {
  const supabase = createAdminClient();

  try {
    // 1. Fetch existing order
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('id, order_number, user_id, status, total, payment_status, billing_address')
      .eq('id', orderId)
      .maybeSingle();

    if (orderErr || !order) {
      console.error(`Order ${orderId} not found during payment settlement`);
      return { success: false, isPaid: false, error: 'Order not found' };
    }

    const finalAmount = amount !== undefined ? amount : Number(order.total);

    // 2. Update or insert payment record
    const { data: existingPayment } = await supabase
      .from('payments')
      .select('id')
      .eq('order_id', order.id)
      .maybeSingle();

    if (existingPayment) {
      await supabase
        .from('payments')
        .update({
          status: 'succeeded',
          provider_payment_intent_id: paymentIntentId || null,
          provider_session_id: sessionId || null,
          paid_at: new Date().toISOString(),
          payment_method: 'card',
          amount: finalAmount,
          currency,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingPayment.id);
    } else {
      await supabase.from('payments').insert({
        order_id: order.id,
        provider: 'stripe',
        provider_payment_intent_id: paymentIntentId || null,
        provider_session_id: sessionId || null,
        amount: finalAmount,
        currency,
        status: 'succeeded',
        payment_method: 'card',
        paid_at: new Date().toISOString(),
        metadata: { session_id: sessionId },
      });
    }

    // 3. Advance order status: order -> artwork, payment_status -> paid
    const previousStatus = order.status;
    const nextStatus = previousStatus === 'quote' || previousStatus === 'order' ? 'artwork' : previousStatus;

    await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    // 4. Record audit event in order_events
    await supabase.from('order_events').insert({
      order_id: order.id,
      previous_status: previousStatus,
      new_status: nextStatus,
      message: `Payment authorized (£${finalAmount.toFixed(2)} ${currency}). Order moved to ${nextStatus.toUpperCase()} queue.`,
      created_by: order.user_id,
    });

    // 5. Automatically generate and store UK VAT invoice
    let invoiceNumber = '';
    let downloadUrl: string | undefined;

    try {
      const { getOrCreateInvoiceForOrder } = await import('@/lib/invoices/server');
      const invoiceResult = await getOrCreateInvoiceForOrder(
        order.id,
        paymentIntentId || sessionId || undefined
      );
      if (invoiceResult.success && invoiceResult.invoice) {
        invoiceNumber = invoiceResult.invoice.invoiceNumber;
        downloadUrl = invoiceResult.downloadUrl;
      }
    } catch (invErr) {
      console.error('Error generating VAT invoice after payment settlement:', invErr);
    }

    // 6. Dispatch transactional emails
    const billing = (order.billing_address as Record<string, unknown>) || {};
    const recipientEmail = customerEmail || (billing.email as string) || '';
    const recipientName = customerName || (billing.fullName as string) || 'Valued Customer';

    if (recipientEmail) {
      try {
        await sendPaymentSuccessEmail({
          to: recipientEmail,
          orderNumber: order.order_number,
          customerName: recipientName,
          total: finalAmount,
          invoiceNumber,
          orderId: order.id,
          customerId: order.user_id,
        });

        if (invoiceNumber) {
          await sendInvoiceReadyEmail({
            to: recipientEmail,
            orderNumber: order.order_number,
            invoiceNumber,
            total: finalAmount,
            downloadUrl,
            orderId: order.id,
            customerId: order.user_id,
          });
        }
      } catch (emailErr) {
        console.warn('Failed to dispatch payment confirmation email:', emailErr);
      }
    }

    return {
      success: true,
      isPaid: true,
      orderNumber: order.order_number,
      invoiceNumber,
      downloadUrl,
    };
  } catch (err: unknown) {
    console.error('Unhandled exception in settleOrderPayment:', err);
    return {
      success: false,
      isPaid: false,
      error: err instanceof Error ? err.message : 'Payment settlement error',
    };
  }
}
