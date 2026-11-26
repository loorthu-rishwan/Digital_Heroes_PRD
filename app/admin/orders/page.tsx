import React from 'react';
import Link from 'next/link';
import {
  Download,
  FileCheck,
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Package,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { Button } from '@/components/ui/Button';
import { OrderStatus, PaymentStatus } from '@/types/database';

export const metadata = {
  title: 'Master Order Management | Digital Heroes Admin',
  description: 'Searchable master order records, pre-press proofing, and accounting export.',
};

export const dynamic = 'force-dynamic';

interface AdminOrdersPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    payment?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  await requireAdmin('/admin/orders');

  const resolvedParams = await searchParams;
  const searchQuery = resolvedParams.q?.trim() || '';
  const statusFilter = resolvedParams.status || 'all';
  const paymentFilter = resolvedParams.payment || 'all';
  const sortOrder = resolvedParams.sort === 'oldest' ? 'asc' : 'desc';
  const currentPage = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const pageSize = 15;
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  let query = admin
    .from('orders')
    .select(
      `
      id,
      order_number,
      user_id,
      status,
      payment_status,
      total,
      currency,
      created_at,
      profiles:user_id(full_name, email),
      order_items(id, quantity, configuration)
    `,
      { count: 'exact' }
    );

  if (searchQuery) {
    query = query.ilike('order_number', `%${searchQuery}%`);
  }

  if (statusFilter !== 'all') {
    query = query.eq('status', statusFilter as OrderStatus);
  }

  if (paymentFilter !== 'all') {
    query = query.eq('payment_status', paymentFilter as PaymentStatus);
  }

  query = query.order('created_at', { ascending: sortOrder === 'asc' });
  query = query.range(from, to);

  const { data: rawOrders, count } = await query;

  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const orders = (rawOrders as unknown as Array<{
    id: string;
    order_number: string;
    user_id: string;
    status: string;
    payment_status: string;
    total: number | string;
    currency: string;
    created_at: string;
    profiles?: { full_name?: string; email?: string } | null;
    order_items?: Array<{ id: string; quantity: number }>;
  }>) || [];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ MASTER PRODUCTION ARCHIVE ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            Order Management & Pre-Press
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            {totalCount} total orders recorded &bull; Live database query
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />}>
            Export Xero CSV
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <form method="GET" action="/admin/orders" className="bg-white p-4 rounded-lg border border-studio-border shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search by order number (e.g. DH-2026)..."
              className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            />
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-3">
            <select
              name="status"
              defaultValue={statusFilter}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            >
              <option value="all">All Order Stages</option>
              <option value="order">Order Placed (order)</option>
              <option value="artwork">Artwork Check (artwork)</option>
              <option value="proof">Proof Review (proof)</option>
              <option value="approved">Proof Approved (approved)</option>
              <option value="production">Press Floor (production)</option>
              <option value="completed">Completed / Dispatched</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Payment Filter */}
          <div className="sm:col-span-2">
            <select
              name="payment"
              defaultValue={paymentFilter}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            >
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="unpaid">Unpaid</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          {/* Sort Order */}
          <div className="sm:col-span-2 flex gap-2">
            <select
              name="sort"
              defaultValue={resolvedParams.sort || 'newest'}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
            <button
              type="submit"
              className="px-3 py-2 bg-studio-black text-white rounded font-bold hover:bg-stone-800 transition-colors"
            >
              Filter
            </button>
          </div>
        </div>
      </form>

      {/* Orders Table */}
      <div className="bg-white rounded-lg border border-studio-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left divide-y divide-stone-200">
            <thead className="bg-[#FAF8F5] text-stone-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Order Number</th>
                <th className="px-4 py-3">Placed Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Line Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-stone-400">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const prof = ord.profiles || null;
                  const items = ord.order_items || [];

                  return (
                    <tr key={ord.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="hover:text-studio-orange hover:underline"
                        >
                          {ord.order_number}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 whitespace-nowrap">
                        {formatDate(ord.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-studio-black truncate max-w-[150px]">
                          {prof?.full_name || 'Customer'}
                        </div>
                        <div className="text-[10px] text-stone-400 truncate max-w-[150px]">
                          {prof?.email || 'N/A'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">
                        {items.length} {items.length === 1 ? 'item' : 'items'}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        {formatCurrency(Number(ord.total))}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            ord.payment_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {ord.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700 border border-stone-200">
                          {ord.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/orders/${ord.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-100 text-stone-800 hover:bg-stone-200 font-bold text-[11px] transition-colors"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Details</span>
                          </Link>
                          <Link
                            href={`/admin/orders/${ord.id}/proofs`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-studio-orange text-white hover:bg-studio-orange/90 font-bold text-[11px] transition-colors"
                          >
                            <FileCheck className="w-3 h-3" />
                            <span>Proofs</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server Pagination */}
        {totalPages > 1 && (
          <div className="p-4 bg-[#FAF8F5] border-t border-stone-200 flex items-center justify-between text-stone-600 text-[11px]">
            <span>
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} orders
            </span>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={`/admin/orders?page=${currentPage - 1}&q=${encodeURIComponent(
                    searchQuery
                  )}&status=${statusFilter}&payment=${paymentFilter}&sort=${resolvedParams.sort || 'newest'}`}
                  className="px-2.5 py-1 rounded border border-stone-300 hover:bg-white inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>Previous</span>
                </Link>
              ) : (
                <span className="px-2.5 py-1 rounded border border-stone-200 text-stone-300 inline-flex items-center gap-1 cursor-not-allowed">
                  <ChevronLeft className="w-3 h-3" />
                  <span>Previous</span>
                </span>
              )}

              <span className="font-bold text-studio-black px-2">
                Page {currentPage} of {totalPages}
              </span>

              {currentPage < totalPages ? (
                <Link
                  href={`/admin/orders?page=${currentPage + 1}&q=${encodeURIComponent(
                    searchQuery
                  )}&status=${statusFilter}&payment=${paymentFilter}&sort=${resolvedParams.sort || 'newest'}`}
                  className="px-2.5 py-1 rounded border border-stone-300 hover:bg-white inline-flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              ) : (
                <span className="px-2.5 py-1 rounded border border-stone-200 text-stone-300 inline-flex items-center gap-1 cursor-not-allowed">
                  <span>Next</span>
                  <ChevronRight className="w-3 h-3" />
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
