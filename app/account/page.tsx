import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Palette,
  Plus,
  ExternalLink,
  ChevronRight,
  Printer,
} from 'lucide-react';
import { requireCustomer } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { PIPELINE_STAGES } from '@/types/orders';
import { OrderStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Account Overview | Digital Heroes Web-to-Print',
  description: 'Manage your commercial print orders, active proofs, and saved artwork designs.',
};

export const dynamic = 'force-dynamic';

export default async function AccountOverviewPage() {
  const session = await requireCustomer('/account');
  const supabase = await createClient();

  const userId = session.user.id;
  const userName = session.profile?.full_name || 'Customer';
  const userEmail = session.profile?.email || session.user.email || '';

  // 1. Fetch Real Order Statistics for this user
  const { data: allUserOrders } = await supabase
    .from('orders')
    .select('id, status, payment_status, total, created_at')
    .eq('user_id', userId);

  const totalOrdersCount = allUserOrders?.length || 0;
  const pendingOrdersCount =
    allUserOrders?.filter(
      (o) => o.payment_status === 'unpaid' || o.payment_status === 'pending' || o.status === 'order'
    ).length || 0;
  const inProductionCount =
    allUserOrders?.filter((o) => o.status === 'production' || o.status === 'artwork' || o.status === 'proof')
      .length || 0;
  const completedOrdersCount =
    allUserOrders?.filter((o) => o.status === 'completed').length || 0;

  // 2. Fetch Recent Orders (latest 4)
  const { data: recentOrders } = await supabase
    .from('orders')
    .select(`
      id,
      order_number,
      status,
      payment_status,
      subtotal,
      total,
      created_at,
      order_items (
        id,
        quantity,
        line_total,
        configuration
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(4);

  // 3. Fetch Recent Saved Designs (latest 4)
  const { data: recentDesigns } = await supabase
    .from('designs')
    .select('id, name, preview_url, status, updated_at, canvas_data, product_id')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(4);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-lg border border-studio-border p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider block mb-1">
              [ ACCOUNT DASHBOARD // REAL-TIME STATUS ]
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
              Welcome back, {userName}
            </h1>
            <p className="font-mono text-xs text-stone-500 mt-1">
              Commercial Print Client &bull; {userEmail}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              href="/products"
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
            >
              Start New Order
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm font-mono">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-[11px] uppercase font-bold">Total Orders</span>
            <Package className="w-4 h-4 text-studio-black" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-studio-black">
            {totalOrdersCount}
          </div>
          <div className="text-[10px] text-stone-400 mt-1">Lifetime print orders</div>
        </div>

        <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm font-mono">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-[11px] uppercase font-bold">Pending Payment</span>
            <AlertCircle className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-700">
            {pendingOrdersCount}
          </div>
          <div className="text-[10px] text-stone-400 mt-1">Awaiting Phase 11 Stripe</div>
        </div>

        <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm font-mono">
          <div className="flex items-center justify-between text-studio-orange mb-2">
            <span className="text-[11px] uppercase font-bold">In Production</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-studio-orange">
            {inProductionCount}
          </div>
          <div className="text-[10px] text-stone-400 mt-1">Prepress & print floor</div>
        </div>

        <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm font-mono">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-[11px] uppercase font-bold">Dispatched</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
            {completedOrdersCount}
          </div>
          <div className="text-[10px] text-stone-400 mt-1">Delivered to customer</div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <section className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-studio-border">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-studio-orange" />
            <h2 className="text-base font-bold text-studio-black">Recent Orders</h2>
          </div>
          <Link
            href="/account/orders"
            className="font-mono text-xs font-bold text-stone-600 hover:text-studio-orange transition-colors inline-flex items-center gap-1"
          >
            <span>View All ({totalOrdersCount})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!recentOrders || recentOrders.length === 0 ? (
          <div className="text-center py-10 px-4 font-mono text-xs space-y-3">
            <Package className="w-10 h-10 text-stone-300 mx-auto" />
            <div className="font-bold text-studio-black">No print orders placed yet</div>
            <p className="text-stone-500 max-w-sm mx-auto">
              Configure products with your exact dimensions and finishing specifications to place your first run.
            </p>
            <Button href="/products" variant="primary" size="sm">
              Explore 6 Product Divisions
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {recentOrders.map((ord) => {
              const stage = PIPELINE_STAGES[ord.status as OrderStatus] || PIPELINE_STAGES.order;
              const itemsList = (ord.order_items || []) as Array<{
                quantity?: number;
                configuration?: Record<string, unknown>;
              }>;
              const itemsCount = itemsList.reduce((sum, it) => sum + (it.quantity || 1), 0);
              const firstItemCfg = (itemsList[0]?.configuration || {}) as Record<string, unknown>;
              const title = (firstItemCfg.productName as string) || `Print Job (${itemsCount.toLocaleString()} units)`;

              return (
                <div
                  key={ord.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F5] transition-colors rounded p-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Link
                        href={`/account/orders/${ord.order_number}`}
                        className="font-mono text-xs font-bold text-studio-black hover:text-studio-orange transition-colors"
                      >
                        {ord.order_number}
                      </Link>
                      <Badge
                        variant={
                          ord.status === 'completed'
                            ? 'success'
                            : ord.status === 'proof'
                            ? 'orange'
                            : 'dark'
                        }
                        size="sm"
                        dot
                      >
                        {stage.label}
                      </Badge>
                      {ord.payment_status === 'unpaid' && (
                        <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold uppercase">
                          Unpaid
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-studio-black truncate">{title}</div>
                    <div className="font-mono text-[11px] text-stone-500 mt-0.5">
                      Placed on {formatDate(ord.created_at)} &bull; {ord.order_items?.length || 1} line item ({itemsCount.toLocaleString()} units)
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-auto shrink-0 font-mono">
                    <span className="font-bold text-sm text-studio-black">
                      {formatCurrency(Number(ord.total))}
                    </span>
                    <Link
                      href={`/account/orders/${ord.order_number}`}
                      className="px-3 py-1.5 rounded border border-studio-border bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors inline-flex items-center gap-1"
                    >
                      <span>Details</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Saved Designs Section */}
      <section className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-studio-border">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-studio-orange" />
            <h2 className="text-base font-bold text-studio-black">Recent Artwork & Designs</h2>
          </div>
          <Link
            href="/account/designs"
            className="font-mono text-xs font-bold text-stone-600 hover:text-studio-orange transition-colors inline-flex items-center gap-1"
          >
            <span>View All Designs</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!recentDesigns || recentDesigns.length === 0 ? (
          <div className="text-center py-10 px-4 font-mono text-xs space-y-3">
            <Palette className="w-10 h-10 text-stone-300 mx-auto" />
            <div className="font-bold text-studio-black">No saved designs yet</div>
            <p className="text-stone-500 max-w-sm mx-auto">
              Open any catalogue product in the Fabric.js visual designer to build and save custom print artwork.
            </p>
            <Button href="/products" variant="outline" size="sm">
              Explore Products to Design
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentDesigns.map((design) => {
              const canvasData = (design.canvas_data || {}) as Record<string, unknown>;
              const productSlug = (canvasData.productSlug as string) || 'custom-die-cut-stickers';

              return (
                <div
                  key={design.id}
                  className="bg-[#FAF8F5] rounded border border-studio-border p-3 flex flex-col justify-between hover:border-studio-orange transition-all group"
                >
                  <div className="space-y-2">
                    <div className="w-full h-32 rounded bg-white border border-studio-border flex items-center justify-center overflow-hidden">
                      {design.preview_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={design.preview_url}
                          alt={design.name}
                          className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <Printer className="w-8 h-8 text-stone-300" />
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-xs text-studio-black truncate group-hover:text-studio-orange transition-colors">
                        {design.name}
                      </h3>
                      <div className="font-mono text-[10px] text-stone-500 mt-0.5">
                        Updated {formatDate(design.updated_at)}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-stone-200">
                    <Link
                      href={`/design/${productSlug}?designId=${design.id}`}
                      className="w-full py-1.5 px-2 rounded bg-white border border-studio-border hover:bg-stone-50 font-mono text-[11px] font-bold text-studio-black flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Open in Editor</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Redirect Legacy /dashboard to /account if ever hit directly */}
    </div>
  );
}
