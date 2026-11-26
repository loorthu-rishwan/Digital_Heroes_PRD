import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Package,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { requireCustomer } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { OrderFilters } from '@/components/account/OrderFilters';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { PIPELINE_STAGES } from '@/types/orders';
import { OrderStatus } from '@/types/database';
import { ReorderButton } from '@/components/account/ReorderButton';

export const metadata: Metadata = {
  title: 'My Orders | Digital Heroes Web-to-Print',
  description: 'Search, filter, and track all your commercial print orders and manufacturing statuses.',
};

export const dynamic = 'force-dynamic';

interface AccountOrdersPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    payment?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function AccountOrdersPage({ searchParams }: AccountOrdersPageProps) {
  const session = await requireCustomer('/account/orders');
  const resolvedParams = await searchParams;

  const searchQuery = resolvedParams.q?.trim() || '';
  const statusFilter = resolvedParams.status || 'all';
  const paymentFilter = resolvedParams.payment || 'all';
  const sortOrder = resolvedParams.sort === 'oldest' ? 'asc' : 'desc';
  const currentPage = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const pageSize = 10;
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const supabase = await createClient();

  // Base query for user's orders
  let query = supabase
    .from('orders')
    .select(
      `
      id,
      order_number,
      status,
      payment_status,
      subtotal,
      discount,
      tax,
      total,
      created_at,
      order_items (
        id,
        product_id,
        design_id,
        quantity,
        unit_price,
        line_total,
        configuration
      )
    `,
      { count: 'exact' }
    )
    .eq('user_id', session.user.id);

  // Apply filters
  if (searchQuery) {
    query = query.ilike('order_number', `%${searchQuery}%`);
  }

  if (statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }

  if (paymentFilter !== 'all') {
    query = query.eq('payment_status', paymentFilter);
  }

  query = query.order('created_at', { ascending: sortOrder === 'asc' });
  query = query.range(from, to);

  const { data: orders, count } = await query;

  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);
  const hasOrders = orders && orders.length > 0;
  const isFiltered = Boolean(searchQuery || statusFilter !== 'all' || paymentFilter !== 'all');

  return (
    <div className="space-y-6">
      {/* Page Title & Breadcrumb */}
      <div>
        <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider block mb-1">
          [ ORDER MANAGEMENT // HISTORY ]
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
          Your Print Orders
        </h1>
        <p className="font-mono text-xs text-stone-500 mt-1">
          Review previous print jobs, track live production stages, and initiate 1-click reorders.
        </p>
      </div>

      {/* Interactive Filters & Search */}
      <OrderFilters />

      {/* Orders List Container */}
      {!hasOrders ? (
        <div className="bg-white rounded-lg border border-studio-border p-12 text-center shadow-sm space-y-4">
          <Package className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="text-lg font-bold text-studio-black">
            {isFiltered ? 'No Orders Match Your Filters' : 'No Orders Placed Yet'}
          </h3>
          <p className="text-stone-500 font-mono text-xs max-w-md mx-auto">
            {isFiltered
              ? 'Try adjusting your search keyword, order status, or payment filter to find what you are looking for.'
              : 'You have not submitted any commercial print jobs yet. Browse our 6 product divisions to configure your first run.'}
          </p>

          <div className="pt-2">
            {isFiltered ? (
              <Button href="/account/orders" variant="outline" size="sm" icon={<RotateCcw className="w-4 h-4" />}>
                Reset Search Filters
              </Button>
            ) : (
              <Button href="/products" variant="primary" size="md" icon={<ArrowRight className="w-4 h-4" />}>
                Browse Product Catalogue
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-studio-border shadow-sm divide-y divide-studio-border overflow-hidden">
            {orders.map((ord) => {
              const stage = PIPELINE_STAGES[ord.status as OrderStatus] || PIPELINE_STAGES.order;
              const itemsList = (ord.order_items || []) as Array<{
                id: string;
                product_id: string;
                design_id: string | null;
                quantity: number;
                unit_price: number | string;
                line_total: number | string;
                configuration: Record<string, unknown>;
              }>;
              const totalUnits = itemsList.reduce((sum, it) => sum + (it.quantity || 1), 0);
              const firstItemCfg = (itemsList[0]?.configuration || {}) as Record<string, unknown>;
              const mainTitle =
                (firstItemCfg.productName as string) ||
                `Commercial Print Run (${totalUnits.toLocaleString()} units)`;

              return (
                <div
                  key={ord.id}
                  className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF8F5] transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/account/orders/${ord.order_number}`}
                        className="font-mono text-sm font-bold text-studio-black hover:text-studio-orange transition-colors"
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
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 uppercase font-bold">
                          Unpaid (Pending)
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-base text-studio-black truncate">{mainTitle}</h3>

                    <div className="font-mono text-xs text-stone-500 flex flex-wrap items-center gap-3">
                      <span>Placed: {formatDate(ord.created_at)}</span>
                      <span>&bull;</span>
                      <span>
                        {itemsList.length} line {itemsList.length === 1 ? 'item' : 'items'} ({totalUnits.toLocaleString()} pcs)
                      </span>
                    </div>
                  </div>

                  {/* Actions & Financials */}
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0 font-mono">
                    <div className="text-right">
                      <div className="text-base font-extrabold text-studio-black">
                        {formatCurrency(Number(ord.total))}
                      </div>
                      <div className="text-[10px] text-stone-400">Includes 20% VAT</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {ord.status === 'proof' && (
                        <Button
                          href={`/account/orders/${ord.order_number}/proofs`}
                          variant="primary"
                          size="sm"
                          icon={<Package className="w-3.5 h-3.5" />}
                        >
                          Review Proof
                        </Button>
                      )}

                      {/* Reorder Button */}
                      <ReorderButton orderNumber={ord.order_number} orderItems={itemsList} />

                      {/* View Details */}
                      <Button
                        href={`/account/orders/${ord.order_number}`}
                        variant="outline"
                        size="sm"
                        icon={<ChevronRight className="w-3.5 h-3.5" />}
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-lg border border-studio-border p-3 font-mono text-xs shadow-sm">
              <span className="text-stone-500">
                Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} orders
              </span>

              <div className="flex items-center gap-2">
                {currentPage > 1 ? (
                  <Link
                    href={`/account/orders?page=${currentPage - 1}&q=${encodeURIComponent(
                      searchQuery
                    )}&status=${statusFilter}&payment=${paymentFilter}&sort=${sortOrder === 'asc' ? 'oldest' : 'newest'}`}
                    className="p-1.5 rounded border border-studio-border hover:bg-stone-50 text-studio-black inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </Link>
                ) : (
                  <span className="p-1.5 rounded border border-stone-200 text-stone-300 cursor-not-allowed inline-flex items-center gap-1">
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </span>
                )}

                <span className="px-2 font-bold text-studio-black">
                  Page {currentPage} of {totalPages}
                </span>

                {currentPage < totalPages ? (
                  <Link
                    href={`/account/orders?page=${currentPage + 1}&q=${encodeURIComponent(
                      searchQuery
                    )}&status=${statusFilter}&payment=${paymentFilter}&sort=${sortOrder === 'asc' ? 'oldest' : 'newest'}`}
                    className="p-1.5 rounded border border-studio-border hover:bg-stone-50 text-studio-black inline-flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <span className="p-1.5 rounded border border-stone-200 text-stone-300 cursor-not-allowed inline-flex items-center gap-1">
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
