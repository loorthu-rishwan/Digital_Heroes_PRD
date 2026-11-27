import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  CheckCircle2,
  Clock,
  ArrowRight,
  FileText,
  Printer,
} from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { createClient } from '@/lib/supabase/server';
import { requireCustomer } from '@/lib/auth/server';
import { formatCurrency } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

interface CheckoutSuccessPageProps {
  searchParams: Promise<{
    session_id?: string;
    order_id?: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Payment Successful | Digital Heroes Web-to-Print',
  description: 'Payment confirmation and invoice download for your print order.',
};

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const { session_id, order_id } = await searchParams;
  const session = await requireCustomer(`/checkout/success?session_id=${session_id || ''}&order_id=${order_id || ''}`);

  if (!order_id && !session_id) {
    redirect('/account/orders');
  }

  const supabase = await createClient();

  // Find order by order_id or lookup via payments session_id
  let targetOrderId = order_id;

  if (!targetOrderId && session_id) {
    const { data: paymentRecord } = await supabase
      .from('payments')
      .select('order_id')
      .eq('provider_session_id', session_id)
      .maybeSingle();

    if (paymentRecord) {
      targetOrderId = paymentRecord.order_id;
    }
  }

  if (!targetOrderId) {
    redirect('/account/orders');
  }

  // Fetch authoritative order
  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', targetOrderId)
    .maybeSingle();

  if (error || !order) {
    redirect('/account/orders');
  }

  // Security check: Must belong to authenticated user (or user is admin)
  if (order.user_id !== session.user.id && !session.isAdmin) {
    redirect('/account/orders');
  }

  // Fetch latest payment record
  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('order_id', order.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let invoiceDownloadUrl: string | undefined;
  let invoiceNumber: string | undefined;

  // If payment is not yet recorded as paid, synchronize it immediately:
  // - Handles mock checkout sessions (cs_test_mock_...) seamlessly
  // - Handles live Stripe sessions directly from Stripe API if webhooks have latency
  if (order.payment_status !== 'paid' && payment?.status !== 'succeeded') {
    const isMock =
      session_id?.startsWith('cs_test_mock_') ||
      Boolean(payment?.metadata && (payment.metadata as Record<string, unknown>).mock_session) ||
      !process.env.STRIPE_SECRET_KEY ||
      process.env.STRIPE_SECRET_KEY.includes('placeholder');

    if (isMock) {
      const { settleOrderPayment } = await import('@/lib/stripe/settle');
      const settleResult = await settleOrderPayment({
        orderId: order.id,
        sessionId: session_id || payment?.provider_session_id || undefined,
        amount: Number(order.total),
        currency: order.currency || 'GBP',
      });
      if (settleResult.success) {
        order.payment_status = 'paid';
        if (settleResult.invoiceNumber) invoiceNumber = settleResult.invoiceNumber;
        if (settleResult.downloadUrl) invoiceDownloadUrl = settleResult.downloadUrl;
      }
    } else if (session_id) {
      try {
        const { stripe } = await import('@/lib/stripe/server');
        const stripeSession = await stripe.checkout.sessions.retrieve(session_id);
        if (stripeSession.payment_status === 'paid') {
          const { settleOrderPayment } = await import('@/lib/stripe/settle');
          const settleResult = await settleOrderPayment({
            orderId: order.id,
            sessionId: stripeSession.id,
            paymentIntentId: (stripeSession.payment_intent as string) || null,
            amount: stripeSession.amount_total ? stripeSession.amount_total / 100 : Number(order.total),
            currency: (stripeSession.currency || 'GBP').toUpperCase(),
            customerEmail: stripeSession.customer_details?.email || undefined,
            customerName: stripeSession.customer_details?.name || undefined,
          });
          if (settleResult.success) {
            order.payment_status = 'paid';
            if (settleResult.invoiceNumber) invoiceNumber = settleResult.invoiceNumber;
            if (settleResult.downloadUrl) invoiceDownloadUrl = settleResult.downloadUrl;
          }
        }
      } catch (stripeErr) {
        console.warn('Could not verify Stripe session synchronously:', stripeErr);
      }
    }
  }

  const isPaid = order.payment_status === 'paid' || payment?.status === 'succeeded';

  // Retrieve or create VAT invoice if not already attached
  if (isPaid && !invoiceNumber) {
    const { getOrCreateInvoiceForOrder } = await import('@/lib/invoices/server');
    const invoiceResult = await getOrCreateInvoiceForOrder(
      order.id,
      payment?.provider_payment_intent_id || payment?.provider_session_id || undefined
    );
    if (invoiceResult.success && invoiceResult.invoice) {
      invoiceNumber = invoiceResult.invoice.invoiceNumber;
      invoiceDownloadUrl = invoiceResult.downloadUrl;
    }
  }

  return (
    <main className="min-h-screen py-10 sm:py-16 bg-[#FAF8F5]">
      <Container size="default">
        {/* Main Status Container */}
        <div className="max-w-3xl mx-auto bg-white rounded-xl border border-studio-border p-6 sm:p-10 shadow-sm">
          {/* Header Status Icon */}
          <div className="text-center pb-8 border-b border-studio-border">
            {isPaid ? (
              <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-amber-600 animate-pulse" />
              </div>
            )}

            <div className="font-mono text-xs font-bold text-studio-orange uppercase tracking-wider mb-1">
              [ STAGE 03 // {isPaid ? 'PAYMENT CONFIRMED' : 'PAYMENT PROCESSING'} ]
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
              {isPaid ? 'Payment Received & Verified!' : 'Payment Being Processed...'}
            </h1>

            <p className="text-stone-500 font-mono text-xs mt-2 max-w-lg mx-auto">
              {isPaid
                ? 'Your card payment has been settled via Stripe. Your order is now prioritized in our pre-press and RIP imposition queue.'
                : 'We are currently synchronizing with Stripe to confirm your transaction. If this takes more than a moment, your status will update automatically.'}
            </p>
          </div>

          {/* Transaction Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-studio-border font-mono text-xs">
            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                ORDER NUMBER
              </span>
              <span className="font-bold text-studio-black text-sm">{order.order_number}</span>
            </div>

            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                TOTAL PAID (INC. 20% VAT)
              </span>
              <span className="font-bold text-studio-orange text-sm">
                {formatCurrency(Number(order.total))} {order.currency || 'GBP'}
              </span>
            </div>

            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                SETTLEMENT STATUS
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isPaid ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                  }`}
                />
                <span className="font-bold uppercase text-studio-black">
                  {isPaid ? 'Paid in Full' : 'Awaiting Webhook Confirmation'}
                </span>
              </div>
            </div>

            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                TRANSACTION REFERENCE
              </span>
              <span className="text-stone-600 truncate block text-[11px]">
                {payment?.provider_payment_intent_id ||
                  payment?.provider_session_id ||
                  session_id ||
                  'stripe_checkout_complete'}
              </span>
            </div>
          </div>

          {/* Pending Status Refresh CTA */}
          {!isPaid && (
            <div className="py-4 text-center border-b border-studio-border bg-amber-50/50 rounded-lg my-4">
              <p className="font-mono text-xs text-amber-800 mb-2">
                Click below to finalize and synchronize this payment:
              </p>
              <a
                href={`/checkout/success?session_id=${session_id || ''}&order_id=${order.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded transition-colors shadow-sm"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Confirm Payment Status</span>
              </a>
            </div>
          )}

          {/* VAT Invoice Section */}
          {isPaid && (
            <div className="py-6 border-b border-studio-border">
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-emerald-100 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-emerald-700" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-emerald-950 font-sans">
                      UK Statutory VAT Invoice Ready
                    </h3>
                    <p className="font-mono text-xs text-emerald-700 mt-0.5">
                      Ref: <span className="font-bold">{invoiceNumber || 'DH-INV-GENERATED'}</span> (Standard 20% VAT Itemized)
                    </p>
                  </div>
                </div>

                {invoiceDownloadUrl && (
                  <a
                    href={invoiceDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-mono text-xs font-bold transition-colors inline-flex items-center justify-center gap-2 shrink-0 shadow-sm"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Download Invoice (PDF)</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Production Stages Notice */}
          <div className="py-6 border-b border-studio-border font-mono text-xs">
            <h3 className="font-bold text-studio-black text-xs uppercase mb-3 flex items-center gap-2">
              <Printer className="w-4 h-4 text-studio-orange" />
              What Happens Next in the Pipeline?
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-stone-50 rounded border border-stone-200 space-y-1">
                <div className="font-bold text-studio-black text-[11px]">1. PREFLIGHT RIP</div>
                <p className="text-[10px] text-stone-500 leading-relaxed">
                  Automated checks verify CMYK ink coverage, bleed margins, and crop bounds.
                </p>
              </div>

              <div className="p-3 bg-stone-50 rounded border border-stone-200 space-y-1">
                <div className="font-bold text-studio-black text-[11px]">2. PROOF APPROVAL</div>
                <p className="text-[10px] text-stone-500 leading-relaxed">
                  You will receive a notification to review and sign off digital proof v1.
                </p>
              </div>

              <div className="p-3 bg-stone-50 rounded border border-stone-200 space-y-1">
                <div className="font-bold text-studio-black text-[11px]">3. PRINT & PACK</div>
                <p className="text-[10px] text-stone-500 leading-relaxed">
                  Jobs are scheduled onto high-speed UV or solvent presses and dispatched tracked.
                </p>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link
              href={`/account/orders/${order.order_number}`}
              className="w-full sm:w-auto px-6 py-3 rounded bg-studio-orange text-white hover:bg-[#E04812] font-mono text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>Track Order in Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/products"
              className="w-full sm:w-auto px-5 py-3 rounded border border-studio-border bg-white text-stone-700 hover:text-studio-black font-mono text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Order Another Print Job</span>
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
