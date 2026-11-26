import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  CheckCircle2,
  Package,
  MapPin,
  FileCheck,
  ArrowRight,
  Printer,
  ChevronRight,
  Truck,
} from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { createClient } from '@/lib/supabase/server';
import { requireCustomer } from '@/lib/auth/server';
import { formatCurrency, formatDimension } from '@/lib/utils/format';
import { Address } from '@/types/orders';

interface OrderItemDisplay {
  id: string;
  product_id: string;
  design_id: string | null;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
  configuration: Record<string, unknown>;
  created_at: string;
}

interface OrderConfirmationPageProps {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({ params }: OrderConfirmationPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Order ${orderNumber} Confirmed | Digital Heroes Web-to-Print`,
    description: `Order confirmation and production queue status for ${orderNumber}.`,
  };
}

export default async function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { orderNumber } = await params;
  const session = await requireCustomer(`/order-confirmation/${orderNumber}`);

  const supabase = await createClient();

  // Query order with items
  const { data: order, error } = await supabase
    .from('orders')
    .select(`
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
      )
    `)
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (error || !order) {
    notFound();
  }

  // Security check: Must belong to authenticated user (or user is admin)
  if (order.user_id !== session.user.id && !session.isAdmin) {
    redirect('/orders');
  }

  const shippingAddr = (order.shipping_address || {}) as unknown as Address;
  const orderItems = (order.order_items || []) as OrderItemDisplay[];

  return (
    <main className="min-h-screen py-10 sm:py-16 bg-[#F5F3ED]">
      <Container size="default">
        {/* Top Success Banner */}
        <div className="bg-white rounded-lg border border-studio-border p-6 sm:p-10 mb-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-studio-border">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-700" />
              </div>
              <div>
                <div className="font-mono text-xs font-bold text-studio-orange uppercase tracking-wider mb-1">
                  [ ORDER CONFIRMATION // SUCCESS ]
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
                  Order Successfully Placed!
                </h1>
                <p className="text-stone-500 font-mono text-xs mt-1">
                  Reference: <span className="font-bold text-studio-black">{order.order_number}</span> &bull; Placed on{' '}
                  {new Date(order.created_at).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href={`/orders/${order.order_number}`}
                className="px-4 py-2.5 rounded border border-studio-border bg-stone-50 hover:bg-stone-100 font-mono text-xs font-bold text-studio-black transition-colors inline-flex items-center gap-2"
              >
                <span>View Full Order Details</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Quick Status Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 font-mono text-xs">
            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                ORDER QUEUE STATUS
              </span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                <span className="font-bold text-studio-black uppercase">
                  {order.status === 'order' ? 'QUEUED FOR PREPRESS' : order.status.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                PAYMENT STATUS
              </span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="font-bold text-amber-800 uppercase">
                  {order.payment_status === 'unpaid' ? 'PENDING (PHASE 11 STRIPE)' : order.payment_status.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="bg-stone-50 p-4 rounded border border-stone-200">
              <span className="text-stone-400 block text-[10px] uppercase font-bold mb-1">
                ESTIMATED DISPATCH
              </span>
              <div className="flex items-center gap-2 text-studio-black font-bold">
                <Truck className="w-4 h-4 text-studio-orange" />
                <span>2-4 Business Days</span>
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Grid: Details & Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Items Ordered */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-studio-border">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-studio-orange" />
                  <h2 className="text-base font-bold text-studio-black">
                    Ordered Print Specifications ({orderItems.length} line {orderItems.length === 1 ? 'item' : 'items'})
                  </h2>
                </div>
              </div>

              <div className="divide-y divide-stone-100">
                {orderItems.map((item) => {
                  const cfg = (item.configuration || {}) as Record<string, unknown>;
                  const productName = (cfg.productName as string) || 'Custom Print Job';
                  const designPreviewUrl = cfg.designPreviewUrl as string | undefined;
                  const designName = cfg.designName as string | undefined;
                  const widthMm = Number(cfg.widthMm) || 0;
                  const heightMm = Number(cfg.heightMm) || 0;

                  return (
                    <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                              Format: {formatDimension(widthMm, heightMm)} &bull; Quantity: {item.quantity.toLocaleString()} units
                            </div>
                            {designName && (
                              <div className="text-studio-orange font-bold">
                                Artwork: {designName}
                              </div>
                            )}
                            {item.design_id && (
                              <div className="text-[10px] text-stone-400">
                                Proof ID: {item.design_id.substring(0, 8)}...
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
                          {formatCurrency(Number(item.unit_price))} / unit
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Next Steps Card */}
            <div className="bg-[#FAF8F5] rounded-lg border border-studio-border p-6 font-mono text-xs space-y-4">
              <div className="font-bold text-sm text-studio-black uppercase flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                What Happens Next in Production?
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-stone-600">
                <div className="p-3 bg-white rounded border border-stone-200 space-y-1">
                  <div className="font-bold text-studio-black text-[11px]">1. PRE-PRESS AUDIT</div>
                  <p className="text-[10px] leading-relaxed text-stone-500">
                    Our pre-press team verifies bleed margins (2mm), safe zones, and ICC CMYK color profiles.
                  </p>
                </div>

                <div className="p-3 bg-white rounded border border-stone-200 space-y-1">
                  <div className="font-bold text-studio-black text-[11px]">2. PAYMENT SETTLEMENT</div>
                  <p className="text-[10px] leading-relaxed text-stone-500">
                    Phase 11 Stripe checkout will authorize your card. Your spot in the print queue is held without penalty.
                  </p>
                </div>

                <div className="p-3 bg-white rounded border border-stone-200 space-y-1">
                  <div className="font-bold text-studio-black text-[11px]">3. PRINT & DISPATCH</div>
                  <p className="text-[10px] leading-relaxed text-stone-500">
                    Jobs are scheduled onto direct UV, eco-solvent, or laser presses and dispatched tracked.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Financials & Delivery Address */}
          <div className="lg:col-span-4 space-y-6">
            {/* Financial Summary */}
            <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs">
              <h2 className="font-bold text-studio-black text-sm pb-3 border-b border-studio-border mb-3">
                Payment Breakdown
              </h2>

              <div className="space-y-2 text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal (Net):</span>
                  <span className="font-bold text-studio-black">{formatCurrency(Number(order.subtotal))}</span>
                </div>

                {Number(order.discount) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discounts:</span>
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
                  <span className="text-sm font-extrabold">Total Charged:</span>
                  <span className="text-xl font-extrabold text-studio-orange">
                    {formatCurrency(Number(order.total))}
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping Destination */}
            <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-studio-black text-sm pb-2 border-b border-studio-border">
                <MapPin className="w-4 h-4 text-studio-orange" />
                <span>Shipping Destination</span>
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

            {/* Action Buttons */}
            <div className="space-y-2 pt-2">
              <Link
                href="/orders"
                className="w-full py-3 px-4 rounded bg-studio-black text-white hover:bg-stone-800 font-mono text-xs font-bold flex items-center justify-center gap-2 transition-colors text-center"
              >
                <span>View All My Orders</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products"
                className="w-full py-2.5 px-4 rounded border border-studio-border bg-white text-stone-700 hover:text-studio-black font-mono text-xs font-medium flex items-center justify-center gap-2 transition-colors text-center"
              >
                <span>Continue Shopping Catalogue</span>
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </main>
  );
}
