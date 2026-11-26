import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Printer,
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Layers,
  FileCheck,
  HardDrive,
  FileText,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/utils/format';
import { CreateJobButton } from '@/components/admin/CreateJobButton';

export const metadata: Metadata = {
  title: 'Production Management | Digital Heroes Admin',
  description: 'Industrial print job queue, automated RIP generation, and 300 DPI pre-press workflow.',
};

export const dynamic = 'force-dynamic';

interface AdminProductionPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function AdminProductionPage({ searchParams }: AdminProductionPageProps) {
  await requireAdmin('/admin/production');

  const resolvedParams = await searchParams;
  const searchQuery = (resolvedParams.q || '').trim();
  const statusFilter = resolvedParams.status || 'all';
  const page = parseInt(resolvedParams.page || '1', 10);
  const pageSize = 15;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  // 1. Fetch KPI metrics
  const [
    { count: totalJobsCount },
    { count: queuedCount },
    { count: generatingCount },
    { count: readyCount },
    { count: inProductionCount },
    { count: completedCount },
    { count: failedCount },
  ] = await Promise.all([
    admin.from('production_jobs').select('*', { count: 'exact', head: true }),
    admin.from('production_jobs').select('*', { count: 'exact', head: true }).eq('status', 'queued'),
    admin.from('production_jobs').select('*', { count: 'exact', head: true }).in('status', ['validating', 'generating']),
    admin.from('production_jobs').select('*', { count: 'exact', head: true }).eq('status', 'ready'),
    admin.from('production_jobs').select('*', { count: 'exact', head: true }).eq('status', 'in_production'),
    admin.from('production_jobs').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    admin.from('production_jobs').select('*', { count: 'exact', head: true }).eq('status', 'failed'),
  ]);

  // 2. Query Jobs with filters and pagination
  let query = admin
    .from('production_jobs')
    .select(`
      id,
      job_number,
      order_id,
      order_item_id,
      product_id,
      approved_proof_id,
      status,
      created_at,
      started_at,
      completed_at,
      metadata,
      orders:order_id(id, order_number, status, payment_status, profiles:user_id(full_name, email)),
      order_items:order_item_id(id, quantity, unit_price, configuration),
      proofs:approved_proof_id(version, status),
      products:product_id(name, slug, division_id)
    `, { count: 'exact' });

  if (searchQuery) {
    query = query.ilike('job_number', `%${searchQuery}%`);
  }

  if (statusFilter !== 'all') {
    if (statusFilter === 'generating') {
      query = query.in('status', ['validating', 'generating']);
    } else {
      query = query.eq('status', statusFilter);
    }
  }

  query = query.order('created_at', { ascending: false });
  query = query.range(from, to);

  const { data: rawJobs, count } = await query;
  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  // 3. Query Orders Eligible for Production (orders in approved or production status with approved proofs)
  const { data: eligibleOrders } = await admin
    .from('orders')
    .select(`
      id,
      order_number,
      status,
      payment_status,
      created_at,
      profiles:user_id(full_name, email),
      order_items(
        id,
        quantity,
        configuration,
        products:product_id(name)
      )
    `)
    .in('status', ['approved', 'production'])
    .in('payment_status', ['paid', 'succeeded'])
    .order('created_at', { ascending: false })
    .limit(5);

  const jobsList = (rawJobs || []) as any[];

  function getStatusBadge(status: string) {
    switch (status) {
      case 'ready':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
      case 'in_production':
        return 'bg-blue-50 text-blue-800 border-blue-300 font-bold';
      case 'completed':
        return 'bg-stone-100 text-stone-700 border-stone-300';
      case 'validating':
      case 'generating':
        return 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse font-bold';
      case 'failed':
        return 'bg-red-50 text-red-800 border-red-300 font-bold';
      case 'cancelled':
        return 'bg-stone-100 text-stone-400 border-stone-200 line-through';
      default:
        return 'bg-purple-50 text-purple-800 border-purple-300 font-bold';
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 font-mono">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-studio-orange" />
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-stone-900">
              Production Management
            </h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Industrial print queue, server-side PDFKit RIP imposition, 300 DPI rasterization, and variable data feeds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/production/files"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white border border-stone-200 text-stone-700 hover:text-stone-900 hover:border-stone-400 text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
          >
            <HardDrive className="w-3.5 h-3.5 text-stone-500" />
            <span>Files Archive</span>
          </Link>
          <Link
            href="/admin/orders?status=approved"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-stone-900 text-white hover:bg-stone-800 text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
          >
            <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Approved Orders</span>
          </Link>
        </div>
      </div>

      {/* 1. METRICS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 text-xs">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Total Jobs</div>
          <div className="text-2xl font-black text-stone-900">{totalJobsCount || 0}</div>
          <div className="text-[10px] text-stone-500">Historical queue</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-purple-600 font-bold">Queued</div>
          <div className="text-2xl font-black text-purple-700">{queuedCount || 0}</div>
          <div className="text-[10px] text-stone-500">Awaiting generation</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-amber-600 font-bold">Generating</div>
          <div className="text-2xl font-black text-amber-700">{generatingCount || 0}</div>
          <div className="text-[10px] text-stone-500">RIP pipeline processing</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-emerald-600 font-bold">Ready for Press</div>
          <div className="text-2xl font-black text-emerald-700">{readyCount || 0}</div>
          <div className="text-[10px] text-stone-500">PDF/PNG files generated</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-blue-600 font-bold">In Production</div>
          <div className="text-2xl font-black text-blue-700">{inProductionCount || 0}</div>
          <div className="text-[10px] text-stone-500">On physical presses</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-1">
          <div className="text-[10px] uppercase tracking-widest text-red-600 font-bold">Failed</div>
          <div className="text-2xl font-black text-red-700">{failedCount || 0}</div>
          <div className="text-[10px] text-stone-500">Requires pre-press review</div>
        </div>
      </div>

      {/* 2. ELIGIBLE ORDERS QUEUE (Ready to initialize job) */}
      {eligibleOrders && eligibleOrders.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
                Eligible Orders Awaiting Production Job Initialization
              </h2>
            </div>
            <span className="text-[11px] text-stone-500">
              Orders fully paid with approved customer proofs
            </span>
          </div>

          <div className="divide-y divide-stone-100 text-xs">
            {eligibleOrders.map((ord: any) => (
              <div key={ord.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/orders/${ord.id}`}
                      className="font-bold text-stone-900 hover:text-studio-orange uppercase"
                    >
                      {ord.order_number}
                    </Link>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-bold uppercase">
                      {ord.status}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-blue-800 font-bold uppercase">
                      {ord.payment_status}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Customer: <span className="font-semibold text-stone-700">{ord.profiles?.full_name || 'Customer'}</span> ({ord.profiles?.email})  •  {formatDate(ord.created_at)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {ord.order_items?.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-2 p-2 bg-stone-50 rounded border border-stone-200">
                      <div className="text-[11px] text-stone-800 font-medium">
                        {item.products?.name || item.configuration?.productName || 'Print Item'} (Qty: {item.quantity})
                      </div>
                      <CreateJobButton
                        orderId={ord.id}
                        orderItemId={item.id}
                        orderNumber={ord.order_number}
                        label="Initialize Job"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SEARCH & STATUS FILTERS */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <form method="GET" className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search by Job # (e.g. JOB-2026-0001)..."
              className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded text-xs focus:outline-none focus:border-stone-400"
            />
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'all', label: 'All Jobs' },
              { id: 'queued', label: 'Queued' },
              { id: 'generating', label: 'Generating' },
              { id: 'ready', label: 'Ready for Press' },
              { id: 'in_production', label: 'In Production' },
              { id: 'completed', label: 'Completed' },
              { id: 'failed', label: 'Failed' },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={`/admin/production?status=${tab.id}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                  className={`px-3 py-1.5 rounded uppercase tracking-wider text-[11px] font-bold transition-colors ${
                    active
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* 4. PRODUCTION JOBS TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-stone-500">
                <th className="py-2.5 px-3">Job Number</th>
                <th className="py-2.5 px-3">Order Reference</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Product / SKU</th>
                <th className="py-2.5 px-3">Quantity</th>
                <th className="py-2.5 px-3">Approved Proof</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Created</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {jobsList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-stone-400">
                    No production jobs match the selected filter.
                  </td>
                </tr>
              ) : (
                jobsList.map((job) => {
                  const config = job.order_items?.configuration || {};
                  const width = config.widthMm || config.width_mm || 0;
                  const height = config.heightMm || config.height_mm || 0;

                  return (
                    <tr key={job.id} className="hover:bg-stone-50/50">
                      <td className="py-3 px-3 font-mono font-bold text-stone-900">
                        <Link
                          href={`/admin/production/jobs/${job.id}`}
                          className="hover:text-studio-orange transition-colors"
                        >
                          {job.job_number}
                        </Link>
                      </td>
                      <td className="py-3 px-3">
                        <Link
                          href={`/admin/orders/${job.order_id}`}
                          className="text-stone-700 hover:text-stone-900 font-bold uppercase hover:underline"
                        >
                          {job.orders?.order_number || 'N/A'}
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-stone-700">
                        {job.orders?.profiles?.full_name || 'Customer'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-stone-900">
                          {job.products?.name || config.productName || 'Custom Product'}
                        </div>
                        {width > 0 && height > 0 && (
                          <div className="text-[10px] text-stone-500 font-mono">
                            {width}mm × {height}mm
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-stone-700 font-mono">
                        {job.order_items?.quantity || 1}
                      </td>
                      <td className="py-3 px-3">
                        {job.proofs ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            v{job.proofs.version}
                          </span>
                        ) : (
                          <span className="text-[10px] text-stone-400">None</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border ${getStatusBadge(
                            job.status
                          )}`}
                        >
                          {job.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-stone-500 text-[11px] font-mono">
                        {formatDate(job.created_at)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/admin/production/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold uppercase transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-stone-200 text-xs">
            <span className="text-stone-500">
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} jobs
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={`/admin/production?page=${page - 1}&status=${statusFilter}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                className={`p-1.5 rounded border border-stone-200 hover:bg-stone-50 ${page <= 1 ? 'pointer-events-none opacity-40' : ''}`}
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
              <span className="font-bold text-stone-700">
                {page} / {totalPages}
              </span>
              <Link
                href={`/admin/production?page=${page + 1}&status=${statusFilter}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                className={`p-1.5 rounded border border-stone-200 hover:bg-stone-50 ${page >= totalPages ? 'pointer-events-none opacity-40' : ''}`}
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
