/**
 * Transactional Email Dispatcher & Delivery Audit Service
 * Powered by Nodemailer with complete delivery logging in Supabase email_notifications table.
 */

import nodemailer from 'nodemailer';
import { renderEmailTemplate } from './templates';
import { SendEmailOptions } from '@/types/payments';
import { createAdminClient } from '@/lib/supabase/admin';

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Creates the Nodemailer transport based on environment variables.
 * Gracefully creates a mock/json transport when SMTP is not configured in local development.
 */
function createTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass && !host.includes('example') && !user.includes('placeholder')) {
    const port = Number(process.env.SMTP_PORT) || 587;
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  // Fallback to stream transport in development/testing (does not attempt external network connection)
  return nodemailer.createTransport({
    streamTransport: true,
    newline: 'windows',
    buffer: true,
  });
}

/**
 * Dispatches an email notification and records the result in the email_notifications audit table.
 */
export async function sendTransactionalEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  const supabase = createAdminClient();
  const fromAddress = process.env.EMAIL_FROM || 'Digital Heroes Print <orders@digitalheroes.example>';

  try {
    const rendered = renderEmailTemplate(options.template, options.data);
    const transport = createTransport();

    let messageId: string = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    let sendError: string | null = null;

    try {
      const info = await transport.sendMail({
        from: fromAddress,
        to: options.to,
        subject: options.subject || rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      if (info && info.messageId) {
        messageId = info.messageId;
      }
    } catch (err: unknown) {
      sendError = err instanceof Error ? err.message : String(err);
      console.warn('SMTP transmission error:', sendError);
    }

    const deliveryStatus = sendError ? 'failed' : 'sent';

    // Record audit in email_notifications table
    try {
      await supabase.from('email_notifications').insert({
        customer_id: options.customerId || null,
        order_id: options.orderId || null,
        notification_type: options.template,
        recipient: options.to,
        subject: options.subject || rendered.subject,
        provider_message_id: messageId,
        status: deliveryStatus,
        error_message: sendError,
        metadata: {
          template: options.template,
          customer_email: options.to,
        },
        sent_at: deliveryStatus === 'sent' ? new Date().toISOString() : null,
      });
    } catch (dbErr) {
      console.warn('Failed to insert email audit record:', dbErr);
    }

    if (sendError) {
      return { success: false, error: sendError };
    }

    return { success: true, messageId };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown email dispatch error';
    console.error('Fatal error in sendTransactionalEmail:', errorMsg);
    return { success: false, error: errorMsg };
  }
}

// ----------------------------------------------------------------------------
// Convenience Helper Functions
// ----------------------------------------------------------------------------

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  total: number;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Order Confirmation - ${params.orderNumber}`,
    template: 'order_confirmation',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendPaymentSuccessEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  total: number;
  invoiceNumber?: string;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Payment Receipt: Order ${params.orderNumber}`,
    template: 'payment_success',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendPaymentFailedEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  total: number;
  failureReason: string;
  orderId: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Payment Action Required: Order ${params.orderNumber}`,
    template: 'payment_failed',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendInvoiceReadyEmail(params: {
  to: string;
  orderNumber: string;
  invoiceNumber: string;
  total: number;
  downloadUrl?: string;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `VAT Invoice Available: ${params.invoiceNumber}`,
    template: 'invoice_ready',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendProofReadyEmail(params: {
  to: string;
  orderNumber: string;
  version: number;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Proof Ready for Review (v${params.version}) - Order ${params.orderNumber}`,
    template: 'proof_ready',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendProofApprovedEmail(params: {
  to: string;
  orderNumber: string;
  version: number;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Proof Approved - Order ${params.orderNumber}`,
    template: 'proof_approved',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendStatusUpdateEmail(params: {
  to: string;
  orderNumber: string;
  statusTitle: string;
  statusMessage: string;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Status Update: Order ${params.orderNumber} - ${params.statusTitle}`,
    template: 'status_update',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}

export async function sendProductionCompletedEmail(params: {
  to: string;
  orderNumber: string;
  trackingNumber: string;
  courierName: string;
  orderId?: string;
  customerId?: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `Dispatched: Order ${params.orderNumber} is on the way`,
    template: 'production_completed',
    data: params,
    orderId: params.orderId,
    customerId: params.customerId,
  });
}
