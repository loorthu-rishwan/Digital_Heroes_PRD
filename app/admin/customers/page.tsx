import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Users,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatCurrency, formatDate } from '@/lib/utils/format';

export const metadata: Metadata = {
  title: 'Customer Accounts | Digital Heroes Admin',
  description: 'Commercial customer roster, spending metrics, and account status management.',
};

export const dynamic = 'force-dynamic';

interface AdminCustomersPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function AdminCustomersPage({ searchParams }: AdminCustomersPageProps) {
  await requireAdmin('/admin/customers');

  const resolvedParams = await searchParams;
  const searchQuery = resolvedParams.q?.trim() || '';
  const statusFilter = resolvedParams.status || 'all';
  const sortOrder = resolvedParams.sort === 'oldest' ? 'asc' : 'desc';
  const currentPage = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const pageSize = 15;
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  // Query customers
  let query = admin
    .from('profiles')
    .select('*', { count: 'exact' })
    .eq('role', 'customer');

  if (searchQuery) {
    query = query.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`);
  }

  if (statusFilter === 'active') {
    query = query.eq('is_active', true);
  } else if (statusFilter === 'inactive') {
    query = query.eq('is_active', false);
  }

  query = query.order('created_at', { ascending: sortOrder === 'asc' });
  query = query.range(from, to);

  const { data: rawCustomers, count } = await query;
  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const customers = (rawCustomers || []) as Array<{
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    company_name: string | null;
    is_active: boolean;
    created_at: string;
  }>;

  // Enrich customers with real order count and collected revenue (paid orders only!)
  const customerMetrics: Record<string, { orderCount: number; paidSpending: number }> = {};

  if (customers.length > 0) {
    const customerIds = customers.map((c) => c.id);
    const { data: customerOrders } = await admin
      .from('orders')
      .select('user_id, total, payment_status')
      .in('user_id', customerIds);

    for (const id of customerIds) {
      customerMetrics[id] = { orderCount: 0, paidSpending: 0 };
    }

    if (customerOrders) {
      for (const ord of customerOrders) {
        if (!customerMetrics[ord.user_id]) {
          customerMetrics[ord.user_id] = { orderCount: 0, paidSpending: 0 };
        }
        customerMetrics[ord.user_id].orderCount += 1;
        // Strictly only paid orders count towards customer spending!
        if (ord.payment_status === 'paid' || ord.payment_status === 'succeeded') {
          customerMetrics[ord.user_id].paidSpending += Number(ord.total) || 0;
        }
      }
    }
  }

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ REGISTERED COMMERCIAL ACCOUNTS ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            Customer Directory & Spending
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            {totalCount} registered customer accounts &bull; Real Supabase authentication profiles
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <form method="GET" action="/admin/customers" className="bg-white p-4 rounded-lg border border-studio-border shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search by customer name or email..."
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
              <option value="all">All Account Statuses</option>
              <option value="active">Active Accounts Only</option>
              <option value="inactive">Suspended / Deactivated Only</option>
            </select>
          </div>

          {/* Sort Order */}
          <div className="sm:col-span-3 flex gap-2">
            <select
              name="sort"
              defaultValue={resolvedParams.sort || 'newest'}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            >
              <option value="newest">Registered (Newest)</option>
              <option value="oldest">Registered (Oldest)</option>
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

      {/* Customers Table */}
      <div className="bg-white rounded-lg border border-studio-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left divide-y divide-stone-200">
            <thead className="bg-[#FAF8F5] text-stone-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Collected Spend</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-stone-400">
                    No customers match your criteria.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const metrics = customerMetrics[c.id] || { orderCount: 0, paidSpending: 0 };

                  return (
                    <tr key={c.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        <Link
                          href={`/admin/customers/${c.id}`}
                          className="hover:text-studio-orange hover:underline"
                        >
                          {c.full_name || 'Customer'}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">
                        {c.email}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500">
                        {c.company_name || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 whitespace-nowrap">
                        {formatDate(c.created_at)}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        {metrics.orderCount}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-800">
                        {formatCurrency(metrics.paidSpending)}
                      </td>
                      <td className="px-4 py-3.5">
                        {c.is_active !== false ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold uppercase text-[9px]">
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-bold uppercase text-[9px]">
                            <XCircle className="w-2.5 h-2.5 text-rose-600" />
                            <span>Suspended</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/customers/${c.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-100 text-stone-800 hover:bg-stone-200 font-bold text-[11px] transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Account</span>
                        </Link>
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
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} customers
            </span>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={`/admin/customers?page=${currentPage - 1}&q=${encodeURIComponent(
                    searchQuery
                  )}&status=${statusFilter}&sort=${resolvedParams.sort || 'newest'}`}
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
                  href={`/admin/customers?page=${currentPage + 1}&q=${encodeURIComponent(
                    searchQuery
                  )}&status=${statusFilter}&sort=${resolvedParams.sort || 'newest'}`}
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
