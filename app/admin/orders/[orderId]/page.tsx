import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import {
  ArrowLeft,
  Package,
  Clock,
  Printer,
  FileCheck,
  CreditCard,
  MapPin,
  ExternalLink,
  ShieldCheck,
  User,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/server';
import { OrderStatusUpdater } from '@/components/admin/OrderStatusUpdater';
import { CreateJobButton } from '@/components/admin/CreateJobButton';
import { formatCurrency, formatDimension, formatDate } from '@/lib/utils/format';
import { OrderStatus } from '@/types/database';
import { FileText } from 'lucide-react';

interface AdminOrderDetailsPageProps {
  params: Promise<{ orderId: string }>;
}

export async function generateMetadata({ params }: AdminOrderDetailsPageProps): Promise<Metadata> {
  const { orderId } = await params;
  return {
    title: `Order Details (${orderId.slice(0, 8)}) | Digital Heroes Admin`,
    description: 'Inspect order specifications, financial records, audit logs, and update manufacturing state.',
  };
}

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailsPage({ params }: AdminOrderDetailsPageProps) {
  const { orderId } = await params;
  await requireAdmin(`/admin/orders/${orderId}`);

  const admin = createAdminClient();

  // Fetch complete order with line items, customer profile, and audit events
  const { data: rawOrder, error } = await admin
    .from('orders')
    .select(`
      *,
      profiles:user_id(id, full_name, email, phone, company_name, created_at),
      order_items(
        id,
        product_id,
        design_id,
        quantity,
        unit_price,
        line_total,
        configuration,
        created_at,
        designs:design_id(name, preview_url)
      ),
      order_events(
        id,
        previous_status,
        new_status,
        message,
        created_at
      )
    `)
    .eq('id', orderId)
    .maybeSingle();

  if (error || !rawOrder) {
    notFound();
  }

  const order = rawOrder as unknown as {
    id: string;
    order_number: string;
    user_id: string;
    status: OrderStatus;
    payment_status: string;
    subtotal: number | string;
    discount: number | string;
    tax: number | string;
    total: number | string;
    currency: string;
    customer_notes?: string | null;
    shipping_address?: Record<string, string> | null;
    billing_address?: Record<string, string> | null;
    created_at: string;
    profiles?: {
      id: string;
      full_name?: string;
      email?: string;
      phone?: string | null;
      company_name?: string | null;
      created_at: string;
    } | null;
    order_items?: Array<{
      id: string;
      product_id: string;
      design_id: string | null;
      quantity: number;
      unit_price: number | string;
      line_total: number | string;
      configuration: Record<string, unknown>;
      created_at: string;
      designs?: { name: string; preview_url: string | null } | null;
    }>;
    order_events?: Array<{
      id: string;
      previous_status: string | null;
      new_status: string;
      message: string;
      created_at: string;
    }>;
  };

  const customer = order.profiles || null;
  const items = order.order_items || [];
  const events = (order.order_events || []).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const shipping = order.shipping_address || {};
  const billing = order.billing_address || {};

  // Fetch production jobs for this order
  const { data: rawProductionJobs } = await admin
    .from('production_jobs')
    .select('id, job_number, order_item_id, status, created_at')
    .eq('order_id', orderId);

  const productionJobs = (rawProductionJobs || []) as Array<{
    id: string;
    job_number: string;
    order_item_id: string;
    status: string;
    created_at: string;
  }>;

  // Fetch payment records and invoice
  const { data: latestPayment } = await admin
    .from('payments')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: invoice } = await admin
    .from('invoices')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();

  let invoiceDownloadUrl: string | null = null;
  if (invoice) {
    const { data: signed } = await admin.storage
      .from('invoices')
      .createSignedUrl(invoice.pdf_storage_path, 3600);
    invoiceDownloadUrl = signed?.signedUrl || null;
  }

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-stone-600 hover:text-studio-black uppercase font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Orders</span>
        </Link>

        <span className="text-stone-400">
          Order ID: <code className="text-studio-black font-bold">{order.id}</code>
        </span>
      </div>

      {/* Header Banner */}
      <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-studio-border">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-bold text-studio-orange uppercase tracking-wider text-[11px]">
                [ MASTER ORDER FILE ]
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] border ${
                  order.payment_status === 'paid'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                Payment: {order.payment_status}
              </span>
              <span className="px-2 py-0.5 rounded font-bold uppercase text-[10px] bg-stone-900 text-white">
                Stage: {order.status}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
              Order {order.order_number}
            </h1>
            <p className="text-stone-500 mt-0.5 text-[11px]">
              Placed on {formatDate(order.created_at)} &bull; Currency: {order.currency}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/admin/orders/${order.id}/proofs`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-studio-orange text-white hover:bg-studio-orange/90 font-bold transition-colors shadow-xs"
            >
              <FileCheck className="w-4 h-4" />
              <span>Pre-Press Proofs Hub</span>
            </Link>
          </div>
        </div>

        {/* Customer Quick Summary */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-stone-600">
          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Customer Account
            </span>
            {customer ? (
              <div>
                <Link
                  href={`/admin/customers/${customer.id}`}
                  className="font-bold text-studio-orange hover:underline inline-flex items-center gap-1"
                >
                  <span>{customer.full_name || 'Customer'}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
                <div className="text-stone-400 text-[10px]">{customer.email}</div>
                {customer.company_name && (
                  <div className="text-stone-500 text-[10px]">{customer.company_name}</div>
                )}
              </div>
            ) : (
              <span className="text-stone-400">Guest / Unregistered</span>
            )}
          </div>

          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Shipping Destination
            </span>
            <div className="text-stone-600 text-[11px]">
              {shipping.full_name && <div className="font-bold">{shipping.full_name}</div>}
              {shipping.line1 && <div>{shipping.line1}</div>}
              {shipping.city && (
                <div>
                  {shipping.city}, {shipping.postal_code}
                </div>
              )}
            </div>
          </div>

          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Financial Total
            </span>
            <div className="text-base font-extrabold text-studio-black">
              {formatCurrency(Number(order.total))}
            </div>
            <div className="text-[10px] text-stone-400">
              Net: {formatCurrency(Number(order.subtotal))} + VAT: {formatCurrency(Number(order.tax))}
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Left (Items & Timeline) vs Right (Status Controls & Financials) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Items & Event History */}
        <div className="lg:col-span-8 space-y-6">
          {/* Ordered Line Items */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-studio-black pb-3 border-b border-studio-border flex items-center gap-2 uppercase">
              <Package className="w-4 h-4 text-studio-orange" />
              <span>Configured Line Items ({items.length})</span>
            </h2>

            <div className="divide-y divide-stone-100">
              {items.map((item) => {
                const cfg = item.configuration || {};
                const productName = (cfg.productName as string) || 'Print Item';
                const widthMm = Number(cfg.widthMm) || 0;
                const heightMm = Number(cfg.heightMm) || 0;
                const designPreview = (cfg.designPreviewUrl as string) || item.designs?.preview_url;
                const designName = (cfg.designName as string) || item.designs?.name;
                const choices = (cfg.selectedChoices || {}) as Record<string, string>;

                return (
                  <div key={item.id} className="py-4 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 rounded bg-[#FAF8F5] border border-studio-border shrink-0 flex items-center justify-center overflow-hidden">
                          {designPreview ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={designPreview} alt={productName} className="w-full h-full object-contain" />
                          ) : (
                            <Printer className="w-6 h-6 text-stone-300" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-studio-black text-sm">{productName}</h3>
                          <div className="text-stone-500 text-[11px] mt-0.5 space-y-0.5">
                            <div>
                              Format: {formatDimension(widthMm, heightMm)} &bull; Quantity: {item.quantity.toLocaleString()} pcs
                            </div>
                            {designName && (
                              <div className="text-studio-orange font-bold">
                                Customer Artwork: {designName}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-bold text-studio-black text-sm">
                          {formatCurrency(Number(item.line_total))}
                        </div>
                        <div className="text-[10px] text-stone-400">
                          {formatCurrency(Number(item.unit_price))} / pc
                        </div>
                      </div>
                    </div>

                    {/* Options Badges */}
                    {Object.keys(choices).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-17">
                        {Object.entries(choices).map(([k, v]) => (
                          <span
                            key={k}
                            className="px-2 py-0.5 rounded bg-stone-100 border border-stone-200 text-[10px] text-stone-600"
                          >
                            {k}: <strong className="text-studio-black">{String(v)}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Line item production job status / button */}
                    <div className="flex items-center justify-between pl-17 pt-1">
                      {productionJobs.find((pj) => pj.order_item_id === item.id) ? (
                        <Link
                          href={`/admin/production/jobs/${productionJobs.find((pj) => pj.order_item_id === item.id)?.id}`}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-studio-orange hover:underline font-mono"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Job: {productionJobs.find((pj) => pj.order_item_id === item.id)?.job_number} ({productionJobs.find((pj) => pj.order_item_id === item.id)?.status})</span>
                        </Link>
                      ) : (
                        (order.status === 'approved' || order.status === 'production') && (
                          <CreateJobButton
                            orderId={order.id}
                            orderItemId={item.id}
                            orderNumber={order.order_number}
                            label="Initialize Production Job"
                          />
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Production Jobs Hub Integration */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-studio-border">
              <h2 className="text-sm font-bold text-studio-black flex items-center gap-2 uppercase">
                <Printer className="w-4 h-4 text-studio-orange" />
                <span>Production Print Jobs ({productionJobs.length})</span>
              </h2>
              <Link
                href="/admin/production"
                className="text-[11px] font-bold text-studio-orange hover:underline uppercase"
              >
                Production Queue →
              </Link>
            </div>

            {productionJobs.length === 0 ? (
              <div className="p-4 bg-stone-50 rounded border border-dashed border-stone-200 text-center space-y-2">
                <p className="text-stone-500 text-xs">No production jobs initialized for this order yet.</p>
                {(order.status === 'approved' || order.status === 'production') && (
                  <p className="text-[11px] text-stone-400">
                    Use the line item action buttons or visit the Production Queue to queue print-ready imposition.
                  </p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {productionJobs.map((pj) => (
                  <div key={pj.id} className="py-2.5 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/production/jobs/${pj.id}`}
                          className="font-bold text-studio-black hover:text-studio-orange font-mono"
                        >
                          {pj.job_number}
                        </Link>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700">
                          {pj.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400">
                        Created {formatDate(pj.created_at)}
                      </div>
                    </div>

                    <Link
                      href={`/admin/production/jobs/${pj.id}`}
                      className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold uppercase text-[10px]"
                    >
                      Open Job
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Customer Production Notes */}
          {order.customer_notes && (
            <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-2">
              <span className="font-bold text-studio-black uppercase text-[11px] block">
                Customer Special Instructions / Notes
              </span>
              <p className="p-3 rounded bg-[#FAF8F5] border border-stone-200 text-stone-700">
                {order.customer_notes}
              </p>
            </div>
          )}

          {/* Audit Trail Timeline */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-studio-black pb-3 border-b border-studio-border flex items-center gap-2 uppercase">
              <Clock className="w-4 h-4 text-studio-orange" />
              <span>Order State Audit Trail ({events.length})</span>
            </h2>

            {events.length === 0 ? (
              <div className="py-4 text-center text-stone-400">No events recorded yet.</div>
            ) : (
              <div className="space-y-3">
                {events.map((evt) => (
                  <div key={evt.id} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-studio-orange shrink-0 mt-1.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-studio-black uppercase">
                          Transition to {evt.new_status}
                        </span>
                        <span className="text-stone-400 text-[10px]">
                          {formatDate(evt.created_at)}
                        </span>
                      </div>
                      <p className="text-stone-600 text-[11px] mt-0.5">{evt.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Lifecycle Controls & Breakdown */}
        <div className="lg:col-span-4 space-y-6">
          {/* Order Status Management Component */}
          <OrderStatusUpdater
            orderId={order.id}
            currentStatus={order.status}
            paymentStatus={order.payment_status}
          />

          {/* Financial Breakdown Card */}
          <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-studio-black pb-2 border-b border-studio-border uppercase">
              Accounting Summary
            </h3>
            <div className="space-y-2 text-stone-600 text-[11px]">
              <div className="flex justify-between">
                <span>Net Subtotal:</span>
                <span className="font-bold text-studio-black">{formatCurrency(Number(order.subtotal))}</span>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount:</span>
                  <span>-{formatCurrency(Number(order.discount))}</span>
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
              <div className="pt-2 border-t border-studio-border flex justify-between font-bold text-sm text-studio-black">
                <span>Grand Total:</span>
                <span>{formatCurrency(Number(order.total))}</span>
              </div>
            </div>
          </div>

          {/* Payment & VAT Invoice Card */}
          <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-studio-black pb-2 border-b border-studio-border flex items-center justify-between uppercase">
              <span className="flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-studio-orange" />
                Payment & Invoice
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  order.payment_status === 'paid'
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {order.payment_status}
              </span>
            </h3>

            <div className="space-y-1.5 text-stone-600 text-[11px]">
              <div className="flex justify-between">
                <span>Provider:</span>
                <span className="font-bold text-studio-black uppercase">{latestPayment?.provider || 'Stripe'}</span>
              </div>

              {latestPayment?.provider_payment_intent_id && (
                <div className="flex justify-between">
                  <span>Payment Intent:</span>
                  <span className="text-stone-700 truncate max-w-[160px]">{latestPayment.provider_payment_intent_id}</span>
                </div>
              )}

              {latestPayment?.provider_session_id && (
                <div className="flex justify-between">
                  <span>Session Ref:</span>
                  <span className="text-stone-700 truncate max-w-[160px]">{latestPayment.provider_session_id}</span>
                </div>
              )}

              {invoice && (
                <div className="flex justify-between items-center pt-2 border-t border-stone-100">
                  <span>VAT Invoice:</span>
                  <span className="font-bold text-studio-black">{invoice.invoice_number}</span>
                </div>
              )}
            </div>

            {invoiceDownloadUrl && (
              <div className="pt-2">
                <a
                  href={invoiceDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold flex items-center justify-center gap-2 transition-colors text-xs text-center"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Download Tax Invoice (PDF)</span>
                </a>
              </div>
            )}
          </div>

          {/* Production Jobs Hub Integration */}
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-studio-border">
              <h2 className="text-sm font-bold text-studio-black flex items-center gap-2 uppercase">
                <Printer className="w-4 h-4 text-studio-orange" />
                <span>Production Print Jobs ({productionJobs.length})</span>
              </h2>
              <Link
                href="/admin/production"
                className="text-[11px] font-bold text-studio-orange hover:underline uppercase"
              >
                Production Queue →
              </Link>
            </div>

            {productionJobs.length === 0 ? (
              <div className="p-4 bg-stone-50 rounded border border-dashed border-stone-200 text-center space-y-2">
                <p className="text-stone-500 text-xs">No production jobs initialized for this order yet.</p>
                {(order.status === 'approved' || order.status === 'production') && (
                  <p className="text-[11px] text-stone-400">
                    Use the line item action buttons or visit the Production Queue to queue print-ready imposition.
                  </p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {productionJobs.map((pj) => (
                  <div key={pj.id} className="py-2.5 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/production/jobs/${pj.id}`}
                          className="font-bold text-studio-black hover:text-studio-orange font-mono"
                        >
                          {pj.job_number}
                        </Link>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700">
                          {pj.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400">
                        Created {formatDate(pj.created_at)}
                      </div>
                    </div>

                    <Link
                      href={`/admin/production/jobs/${pj.id}`}
                      className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold uppercase text-[10px]"
                    >
                      Open Job
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
