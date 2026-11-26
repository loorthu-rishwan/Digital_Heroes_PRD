import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  ArrowLeft,
  Package,
  Clock,
  MapPin,
  CreditCard,
  Printer,
  ExternalLink,
  CheckCircle2,
  FileCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireCustomer } from '@/lib/auth/server';
import { formatCurrency, formatDimension, formatDate } from '@/lib/utils/format';
import { Address } from '@/types/orders';
import { ReorderButton } from '@/components/account/ReorderButton';
import { RetryPaymentButton } from '@/components/checkout/RetryPaymentButton';
import { FileText } from 'lucide-react';

interface OrderItemDisplay {
  id: string;
  product_id: string;
  design_id: string | null;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
  configuration: Record<string, unknown>;
  created_at: string;
  [key: string]: unknown;
}

interface OrderEventDisplay {
  id: string;
  previous_status: string | null;
  new_status: string | null;
  message: string | null;
  created_at: string;
}

interface AccountOrderDetailsPageProps {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({ params }: AccountOrderDetailsPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Order ${orderNumber} Details | Digital Heroes Web-to-Print`,
    description: `Track manufacturing progress, review specifications, and inspect pre-press proofs for order ${orderNumber}.`,
  };
}

export default async function AccountOrderDetailsPage({ params }: AccountOrderDetailsPageProps) {
  const { orderNumber } = await params;
  const session = await requireCustomer(`/account/orders/${orderNumber}`);

  const supabase = await createClient();

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      order_items (
        id,
        product_id,
        design_id,
        quantity,
        unit_price,
        line_total,
        configuration,
        created_at
      ),
      order_events (
        id,
        previous_status,
        new_status,
        message,
        created_at
      )
    `
    )
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (error || !order) {
    notFound();
  }

  // Security check: Must belong to customer or admin
  if (order.user_id !== session.user.id && !session.isAdmin) {
    redirect('/account/orders');
  }

  // Query invoice if available
  let invoiceDownloadUrl: string | null = null;
  let invoiceNumber: string | null = null;

  const { data: invoice } = await supabase
    .from('invoices')
    .select('invoice_number, pdf_storage_path')
    .eq('order_id', order.id)
    .maybeSingle();

  if (invoice) {
    invoiceNumber = invoice.invoice_number;
    const { data: signedData } = await supabase.storage
      .from('invoices')
      .createSignedUrl(invoice.pdf_storage_path, 3600);
    invoiceDownloadUrl = signedData?.signedUrl || null;
  }

  const shippingAddr = (order.shipping_address || {}) as unknown as Address;
  const billingAddr = (order.billing_address || {}) as unknown as Address;
  const orderItems = (order.order_items || []) as OrderItemDisplay[];
  const orderEvents = ((order.order_events || []) as OrderEventDisplay[]).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const pipelineSteps = [
    { key: 'order', label: '1. Order Placed', desc: 'Pending payment' },
    { key: 'artwork', label: '2. Artwork Check', desc: 'Preflight audit' },
    { key: 'proof', label: '3. Proof Approval', desc: 'Client sign-off' },
    { key: 'production', label: '4. Press Floor', desc: 'Printing & finishing' },
    { key: 'completed', label: '5. Dispatched', desc: 'Courier tracked' },
  ];

  const currentStepIndex =
    order.status === 'completed'
      ? 5
      : order.status === 'production'
      ? 4
      : order.status === 'proof'
      ? 3
      : order.status === 'artwork'
      ? 2
      : 1;

  return (
    <div className="space-y-6">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-stone-600 hover:text-studio-black transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Orders</span>
        </Link>

        <span className="font-mono text-xs text-stone-500">
          Order Reference: <span className="font-bold text-studio-black">{order.order_number}</span>
        </span>
      </div>

      {/* Master Order Banner */}
      <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-studio-border">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-studio-orange uppercase tracking-wider">
                [ PRODUCTION ORDER ]
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold uppercase">
                {order.payment_status === 'unpaid' ? 'Payment Pending (Phase 11 Stripe)' : order.payment_status}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
              {order.order_number}
            </h1>
            <p className="text-xs font-mono text-stone-500 mt-1">
              Placed on {formatDate(order.created_at)} &bull; Currency: {order.currency}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/account/orders/${order.order_number}/proofs`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-studio-orange text-white hover:bg-studio-orange/90 font-mono text-xs font-bold shadow-xs transition-colors"
            >
              <FileCheck className="w-4 h-4" />
              <span>Review Artwork Proofs</span>
            </Link>
            <ReorderButton orderNumber={order.order_number} orderItems={orderItems} variant="outline" />
          </div>
        </div>

        {/* Manufacturing Pipeline Timeline */}
        <div className="pt-6">
          <span className="font-mono text-[10px] text-stone-400 font-bold uppercase tracking-wider block mb-3">
            MANUFACTURING PIPELINE PROGRESSION
          </span>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-xs">
            {pipelineSteps.map((step, idx) => {
              const stepNum = idx + 1;
              const isCompleted = stepNum < currentStepIndex;
              const isCurrent = stepNum === currentStepIndex;

              return (
                <div
                  key={step.key}
                  className={`p-3 rounded border text-left transition-all ${
                    isCurrent
                      ? 'border-studio-orange bg-orange-50/50 shadow-sm'
                      : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                      : 'border-stone-200 bg-stone-50/60 text-stone-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase">{step.label}</span>
                    {isCompleted ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : isCurrent ? (
                      <span className="w-2 h-2 rounded-full bg-studio-orange animate-ping" />
                    ) : null}
                  </div>
                  <div className="text-[10px] text-stone-500 leading-tight">{step.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Specification Details & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Items & Events */}
        <div className="lg:col-span-8 space-y-6">
          {/* Items Card */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <h2 className="text-base font-bold text-studio-black pb-3 border-b border-studio-border mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-studio-orange" />
              <span>Configured Print Items ({orderItems.length})</span>
            </h2>

            <div className="divide-y divide-stone-100">
              {orderItems.map((item) => {
                const cfg = (item.configuration || {}) as Record<string, unknown>;
                const productName = (cfg.productName as string) || 'Custom Print Job';
                const productSlug = cfg.productSlug as string | undefined;
                const designPreviewUrl = cfg.designPreviewUrl as string | undefined;
                const designName = cfg.designName as string | undefined;
                const widthMm = Number(cfg.widthMm) || 0;
                const heightMm = Number(cfg.heightMm) || 0;
                const selectedChoices = (cfg.selectedChoices || {}) as Record<string, string>;

                return (
                  <div key={item.id} className="py-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded bg-[#FAF8F5] border border-studio-border shrink-0 flex items-center justify-center overflow-hidden">
                          {designPreviewUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={designPreviewUrl}
                              alt={productName}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Printer className="w-6 h-6 text-stone-300" />
                          )}
                        </div>

                        <div>
                          <h3 className="font-bold text-sm text-studio-black">{productName}</h3>
                          <div className="font-mono text-xs text-stone-500 mt-0.5 space-y-0.5">
                            <div>
                              Dimensions: {formatDimension(widthMm, heightMm)} &bull; Quantity:{' '}
                              {item.quantity.toLocaleString()} pcs
                            </div>
                            {designName && (
                              <div className="text-studio-orange font-bold">
                                Artwork: {designName}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono self-end sm:self-auto">
                        <div className="text-sm font-extrabold text-studio-black">
                          {formatCurrency(Number(item.line_total))}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          {formatCurrency(Number(item.unit_price))} / pc
                        </div>
                      </div>
                    </div>

                    {/* Selected Options Badges */}
                    {Object.keys(selectedChoices).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1 pl-20">
                        {Object.entries(selectedChoices).map(([key, val]) => (
                          <span
                            key={key}
                            className="px-2 py-0.5 rounded bg-stone-100 border border-stone-200 font-mono text-[10px] text-stone-700"
                          >
                            {key}: <span className="font-bold text-studio-black">{String(val)}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Links to visual designer & proofs */}
                    <div className="pt-1 pl-20 flex flex-wrap items-center gap-4">
                      {productSlug && (
                        <Link
                          href={`/design/${productSlug}${item.design_id ? `?designId=${item.design_id}` : ''}`}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-stone-600 hover:text-studio-black font-bold"
                        >
                          <span>Inspect Canvas in Design Editor</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      <Link
                        href={`/account/orders/${order.order_number}/proofs?item=${item.id}`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-studio-orange hover:underline font-bold"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>Inspect Prepress Proof & Versions</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customer Notes */}
          {order.customer_notes && (
            <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs">
              <span className="font-bold text-studio-black uppercase block mb-1">
                Customer Production Notes
              </span>
              <p className="text-stone-600 bg-stone-50 p-3 rounded border border-stone-200">
                {order.customer_notes}
              </p>
            </div>
          )}

          {/* Audit / Timeline Events */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <h2 className="text-base font-bold text-studio-black pb-3 border-b border-studio-border mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-studio-orange" />
              <span>Order Event History ({orderEvents.length})</span>
            </h2>

            {orderEvents.length === 0 ? (
              <div className="font-mono text-xs text-stone-400 py-2">
                No subsequent state changes recorded yet.
              </div>
            ) : (
              <div className="space-y-4">
                {orderEvents.map((evt) => (
                  <div key={evt.id} className="flex items-start gap-3 font-mono text-xs">
                    <div className="w-2 h-2 rounded-full bg-studio-orange shrink-0 mt-1.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-studio-black uppercase">
                          Status changed to {evt.new_status || 'order'}
                        </span>
                        <span className="text-stone-400 text-[10px]">
                          {new Date(evt.created_at).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {evt.message && <p className="text-stone-600 mt-0.5">{evt.message}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Financials & Addresses */}
        <div className="lg:col-span-4 space-y-6">
          {/* Financial Summary */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs">
            <h2 className="font-bold text-studio-black text-sm pb-3 border-b border-studio-border mb-3">
              Financial Breakdown
            </h2>

            <div className="space-y-2 text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal (Net):</span>
                <span className="font-bold text-studio-black">{formatCurrency(Number(order.subtotal))}</span>
              </div>

              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discounts Applied:</span>
                  <span className="font-bold">-{formatCurrency(Number(order.discount))}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>UK VAT (20%):</span>
                <span>{formatCurrency(Number(order.tax))}</span>
              </div>

              <div className="flex justify-between">
                <span>Shipping:</span>
                <span className="text-emerald-700 font-bold uppercase">Free (0.00)</span>
              </div>

              <div className="flex justify-between items-baseline pt-3 border-t border-studio-border text-studio-black">
                <span className="text-sm font-extrabold">Order Total:</span>
                <span className="text-xl font-extrabold text-studio-orange">
                  {formatCurrency(Number(order.total))}
                </span>
              </div>
            </div>

            {/* Payment & Invoice Action */}
            <div className="mt-4 pt-4 border-t border-studio-border">
              {order.payment_status === 'paid' ? (
                invoiceDownloadUrl ? (
                  <a
                    href={invoiceDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-3 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold flex items-center justify-center gap-2 transition-colors text-xs"
                  >
                    <FileText className="w-4 h-4 text-emerald-700" />
                    <span>Download VAT Invoice ({invoiceNumber})</span>
                  </a>
                ) : (
                  <div className="text-center text-[11px] text-emerald-700 bg-emerald-50 py-2 rounded border border-emerald-200 font-bold">
                    ✓ Paid in Full via Stripe
                  </div>
                )
              ) : (
                <div className="space-y-2">
                  <div className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200 font-bold text-center">
                    Payment Status: Unpaid / Pending
                  </div>
                  <RetryPaymentButton orderId={order.id} />
                </div>
              )}
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-studio-black text-sm pb-2 border-b border-studio-border">
              <MapPin className="w-4 h-4 text-studio-orange" />
              <span>Shipping Address</span>
            </div>
            <div className="text-stone-700 space-y-0.5 leading-relaxed">
              <div className="font-bold text-studio-black">{shippingAddr.fullName}</div>
              {shippingAddr.company && <div>{shippingAddr.company}</div>}
              <div>{shippingAddr.addressLine1}</div>
              {shippingAddr.addressLine2 && <div>{shippingAddr.addressLine2}</div>}
              <div>
                {shippingAddr.city}, {shippingAddr.postalCode}
              </div>
              <div>{shippingAddr.country}</div>
              {shippingAddr.phone && <div className="text-stone-500 pt-1">Tel: {shippingAddr.phone}</div>}
            </div>
          </div>

          {/* Billing Address */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-studio-black text-sm pb-2 border-b border-studio-border">
              <CreditCard className="w-4 h-4 text-stone-600" />
              <span>Billing Address</span>
            </div>
            <div className="text-stone-700 space-y-0.5 leading-relaxed">
              <div className="font-bold text-studio-black">{billingAddr.fullName}</div>
              <div>{billingAddr.addressLine1}</div>
              <div>
                {billingAddr.city}, {billingAddr.postalCode}
              </div>
              <div>{billingAddr.country}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
