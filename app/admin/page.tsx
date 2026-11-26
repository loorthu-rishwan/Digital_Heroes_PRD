import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Package,
  FileCheck,
  AlertTriangle,
  Clock,
  Printer,
  ShieldCheck,
  CreditCard,
  Users,
  Layers,
  ArrowRight,
  TrendingUp,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { formatCurrency, formatDate } from '@/lib/utils/format';

export const metadata: Metadata = {
  title: 'Admin Console & Operations | Digital Heroes',
  description: 'Commercial web-to-print operations, pre-press proofing, and live order pipeline metrics.',
};

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const admin = createAdminClient();

  // 1. Fetch real aggregate metrics in parallel
  const [
    { count: totalOrdersCount },
    { count: newOrdersCount },
    { count: pendingPaymentsCount },
    { count: awaitingProofCount },
    { count: proofApprovalCount },
    { count: approvedProductionCount },
    { count: completedOrdersCount },
    { count: registeredCustomersCount },
    { count: activeProductsCount },
    { data: recentOrdersData },
    { data: changesRequestedProofs },
    { data: recentActivityEvents },
  ] = await Promise.all([
    admin.from('orders').select('*', { count: 'exact', head: true }),
    admin.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'order'),
    admin.from('orders').select('*', { count: 'exact', head: true }).eq('payment_status', 'pending'),
    admin.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'artwork'),
    admin.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'proof'),
    admin.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
    admin.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    admin.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
    admin.from('products').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin
      .from('orders')
      .select('id, order_number, user_id, status, payment_status, total, created_at, profiles:user_id(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(6),
    admin
      .from('proofs')
      .select('id, order_id, version_number, customer_feedback, updated_at, orders:order_id(order_number)')
      .eq('status', 'changes_requested')
      .order('updated_at', { ascending: false })
      .limit(4),
    admin
      .from('order_events')
      .select('id, order_id, previous_status, new_status, message, created_at, orders:order_id(order_number)')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  const recentOrders = (recentOrdersData as unknown as Array<{
    id: string;
    order_number: string;
    user_id: string;
    status: string;
    payment_status: string;
    total: number | string;
    created_at: string;
    profiles?: { full_name?: string; email?: string } | null;
  }>) || [];

  const changeRequests = (changesRequestedProofs as unknown as Array<{
    id: string;
    order_id: string;
    version_number: number;
    customer_feedback: string | null;
    updated_at: string;
    orders?: { order_number?: string } | null;
  }>) || [];

  const activityEvents = (recentActivityEvents as unknown as Array<{
    id: string;
    order_id: string;
    previous_status: string | null;
    new_status: string;
    message: string;
    created_at: string;
    orders?: { order_number?: string } | null;
  }>) || [];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-8 font-mono">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ REAL-TIME PRODUCTION TELEMETRY ]
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black tracking-tight">
            Studio Operations Overview
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Real Supabase database records &bull; Commercial print house workflow
          </p>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/orders"
            className="px-3 py-1.5 rounded bg-studio-black text-white text-xs font-bold hover:bg-stone-800 transition-colors"
          >
            All Orders
          </Link>
          <Link
            href="/admin/proofs"
            className="px-3 py-1.5 rounded bg-studio-orange text-white text-xs font-bold hover:bg-studio-orange/90 transition-colors"
          >
            Prepress Proofs
          </Link>
          <Link
            href="/admin/products/new"
            className="px-3 py-1.5 rounded bg-white border border-studio-border text-stone-700 hover:text-studio-black text-xs font-bold transition-colors"
          >
            + Add Product
          </Link>
        </div>
      </div>

      {/* SECTION A: KEY METRICS TILES */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Orders */}
        <div className="bg-white p-4 rounded-lg border border-studio-border shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-1">
            <span className="text-[10px] font-bold uppercase">Total Orders</span>
            <Package className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-extrabold text-studio-black">
            {totalOrdersCount || 0}
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Lifetime customer runs</div>
        </div>

        {/* New Orders */}
        <div className="bg-white p-4 rounded-lg border border-studio-border shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-1">
            <span className="text-[10px] font-bold uppercase">New Orders</span>
            <Clock className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-blue-600">
            {newOrdersCount || 0}
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Awaiting prepress intake</div>
        </div>

        {/* Proof Approval Queue */}
        <div className="bg-white p-4 rounded-lg border border-studio-border shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-1">
            <span className="text-[10px] font-bold uppercase">Proof Review</span>
            <FileCheck className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-purple-600">
            {proofApprovalCount || 0}
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Pending customer sign-off</div>
        </div>

        {/* Approved for Production */}
        <div className="bg-white p-4 rounded-lg border border-studio-border shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-1">
            <span className="text-[10px] font-bold uppercase">Ready for Press</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">
            {approvedProductionCount || 0}
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Proof signed off</div>
        </div>

        {/* Pending Payments */}
        <div className="bg-white p-4 rounded-lg border border-studio-border shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-1">
            <span className="text-[10px] font-bold uppercase">Pending Pay</span>
            <CreditCard className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600">
            {pendingPaymentsCount || 0}
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Held prior to press run</div>
        </div>

        {/* Customers / Active Products */}
        <div className="bg-white p-4 rounded-lg border border-studio-border shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-1">
            <span className="text-[10px] font-bold uppercase">Accounts & SKUs</span>
            <Users className="w-3.5 h-3.5 text-stone-600" />
          </div>
          <div className="text-2xl font-extrabold text-studio-black">
            {registeredCustomersCount || 0} <span className="text-xs font-normal text-stone-400">/ {activeProductsCount || 0}</span>
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Active users / Products</div>
        </div>
      </div>

      {/* SECTION B & C: RECENT ORDERS & PENDING ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* RECENT ORDERS TABLE (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-studio-border">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-studio-orange" />
              <h2 className="text-sm font-bold text-studio-black uppercase">Recent Orders</h2>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-studio-orange hover:underline inline-flex items-center gap-1"
            >
              <span>View All ({totalOrdersCount || 0})</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-400">
              No orders registered in database yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-stone-100">
                <thead className="bg-[#FAF8F5] text-stone-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Order</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {recentOrders.map((ord) => {
                    const prof = ord.profiles || null;

                    return (
                      <tr key={ord.id} className="hover:bg-stone-50 transition-colors">
                        <td className="py-3 px-3 font-bold text-studio-black">
                          {ord.order_number}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-studio-black truncate max-w-[140px]">
                            {prof?.full_name || 'Customer'}
                          </div>
                          <div className="text-[10px] text-stone-400 truncate max-w-[140px]">
                            {prof?.email || 'N/A'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-stone-500 whitespace-nowrap">
                          {formatDate(ord.created_at)}
                        </td>
                        <td className="py-3 px-3 font-bold text-studio-black">
                          {formatCurrency(Number(ord.total))}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700 border border-stone-200">
                            {ord.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <Link
                            href={`/admin/orders/${ord.id}`}
                            className="text-studio-orange hover:underline font-bold text-[11px] mr-3"
                          >
                            Details
                          </Link>
                          <Link
                            href={`/admin/orders/${ord.id}/proofs`}
                            className="text-stone-700 hover:text-studio-black font-bold text-[11px]"
                          >
                            Proofs
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* PENDING ACTIONS QUEUE (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Customer Change Requests */}
          <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-studio-border">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="text-xs font-bold text-studio-black uppercase">
                  Correction Requests ({changeRequests.length})
                </h3>
              </div>
              <Link href="/admin/proofs" className="text-[10px] text-studio-orange hover:underline font-bold">
                View Queue
              </Link>
            </div>

            {changeRequests.length === 0 ? (
              <div className="p-4 rounded bg-stone-50 text-center text-xs text-stone-400">
                No active change requests pending.
              </div>
            ) : (
              <div className="space-y-2.5">
                {changeRequests.map((cr) => (
                  <Link
                    key={cr.id}
                    href={`/admin/orders/${cr.order_id}/proofs`}
                    className="block p-3 rounded bg-rose-50/70 border border-rose-200 hover:bg-rose-100/70 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-rose-900 text-[11px]">
                        Order {cr.orders?.order_number || cr.order_id.slice(0, 8)}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-200 text-rose-900 font-bold uppercase">
                        v{cr.version_number}
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-800 line-clamp-2">
                      &ldquo;{cr.customer_feedback}&rdquo;
                    </p>
                    <div className="text-[9px] text-rose-600 mt-1">
                      Requested {formatDate(cr.updated_at)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Shortcuts */}
          <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-studio-black pb-2 border-b border-studio-border uppercase">
              Management Modules
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link
                href="/admin/customers"
                className="p-3 rounded bg-[#FAF8F5] border border-studio-border hover:bg-stone-100 transition-colors flex flex-col items-start gap-1"
              >
                <Users className="w-4 h-4 text-studio-black" />
                <span className="font-bold text-studio-black text-[11px]">Customers</span>
                <span className="text-[9px] text-stone-400">Profiles & spending</span>
              </Link>
              <Link
                href="/admin/products"
                className="p-3 rounded bg-[#FAF8F5] border border-studio-border hover:bg-stone-100 transition-colors flex flex-col items-start gap-1"
              >
                <Layers className="w-4 h-4 text-studio-black" />
                <span className="font-bold text-studio-black text-[11px]">Products</span>
                <span className="text-[9px] text-stone-400">Catalogue & prices</span>
              </Link>
              <Link
                href="/admin/divisions"
                className="p-3 rounded bg-[#FAF8F5] border border-studio-border hover:bg-stone-100 transition-colors flex flex-col items-start gap-1"
              >
                <Printer className="w-4 h-4 text-studio-black" />
                <span className="font-bold text-studio-black text-[11px]">Divisions</span>
                <span className="text-[9px] text-stone-400">6 Print divisions</span>
              </Link>
              <Link
                href="/admin/reports"
                className="p-3 rounded bg-[#FAF8F5] border border-studio-border hover:bg-stone-100 transition-colors flex flex-col items-start gap-1"
              >
                <TrendingUp className="w-4 h-4 text-studio-black" />
                <span className="font-bold text-studio-black text-[11px]">Analytics</span>
                <span className="text-[9px] text-stone-400">Paid revenue metrics</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION D: RECENT AUDIT ACTIVITY FEED */}
      <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-studio-border">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-studio-orange" />
            <h2 className="text-sm font-bold text-studio-black uppercase">Recent System Activity</h2>
          </div>
          <Link href="/admin/activity" className="text-xs font-bold text-studio-orange hover:underline">
            View Full Audit Log &rarr;
          </Link>
        </div>

        {activityEvents.length === 0 ? (
          <div className="py-6 text-center text-xs text-stone-400">
            No system activity recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {activityEvents.map((evt) => (
              <div key={evt.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-studio-orange shrink-0 mt-1.5" />
                  <div>
                    <span className="font-bold text-studio-black uppercase text-[11px] mr-2">
                      {evt.orders?.order_number ? `Order ${evt.orders.order_number}` : 'Order Event'}
                    </span>
                    <span className="text-stone-600">{evt.message}</span>
                  </div>
                </div>
                <div className="text-[10px] text-stone-400 shrink-0 sm:text-right">
                  {formatDate(evt.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
