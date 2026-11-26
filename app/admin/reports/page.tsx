import React from 'react';
import { Metadata } from 'next';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Package,
  Calendar,
  Layers,
  Printer,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatCurrency } from '@/lib/utils/format';

export const metadata: Metadata = {
  title: 'Operational Analytics & Reports | Digital Heroes Admin',
  description: 'Verified revenue accounting, order status breakdown, and product throughput statistics.',
};

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  await requireAdmin('/admin/reports');

  const admin = createAdminClient();

  // 1. Fetch real orders with line items and divisions
  const [{ data: orders }, { data: divisions }, { data: products }] = await Promise.all([
    admin.from('orders').select(`
      id,
      status,
      payment_status,
      total,
      subtotal,
      tax,
      discount,
      created_at,
      order_items(id, product_id, quantity, line_total, configuration)
    `),
    admin.from('product_divisions').select('id, name, slug'),
    admin.from('products').select('id, name, division_id'),
  ]);

  const allOrders = orders || [];
  const allDivisions = divisions || [];
  const allProducts = products || [];

  // Financial metrics: STRICTLY paid orders only
  const paidOrders = allOrders.filter(
    (o) => o.payment_status === 'paid' || o.payment_status === 'succeeded'
  );
  const pendingOrders = allOrders.filter(
    (o) => o.payment_status === 'pending'
  );
  const cancelledOrders = allOrders.filter((o) => o.status === 'cancelled');

  const totalCollectedRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const totalNetRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.subtotal) || 0), 0);
  const totalVatCollected = paidOrders.reduce((sum, o) => sum + (Number(o.tax) || 0), 0);
  const pendingPipelineValue = pendingOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  // Status breakdown
  const statusCounts: Record<string, number> = {
    order: 0,
    artwork: 0,
    proof: 0,
    approved: 0,
    production: 0,
    completed: 0,
    cancelled: 0,
  };

  for (const o of allOrders) {
    if (statusCounts[o.status] !== undefined) {
      statusCounts[o.status] += 1;
    }
  }

  // Division throughput (from line items)
  const productDivisionMap: Record<string, string> = {};
  for (const p of allProducts) {
    productDivisionMap[p.id] = p.division_id;
  }

  const divisionThroughput: Record<string, { name: string; units: number; volume: number }> = {};
  for (const div of allDivisions) {
    divisionThroughput[div.id] = { name: div.name, units: 0, volume: 0 };
  }

  for (const o of paidOrders) {
    const rawItems = (o.order_items || []) as unknown as Array<{
      product_id: string;
      quantity: number;
      line_total: number;
    }>;

    for (const item of rawItems) {
      const divId = productDivisionMap[item.product_id];
      if (divId && divisionThroughput[divId]) {
        divisionThroughput[divId].units += item.quantity || 0;
        divisionThroughput[divId].volume += Number(item.line_total) || 0;
      }
    }
  }

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-8 font-mono text-xs">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ FINANCIAL & THROUGHPUT ANALYTICS ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            Production Reports & Revenue
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            Real database metrics &bull; Strictly excludes unpaid and cancelled orders from collected revenue
          </p>
        </div>
      </div>

      {/* Accounting Summary Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Collected Revenue */}
        <div className="bg-white p-5 rounded-lg border border-studio-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] font-bold uppercase">Collected Gross Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-800">
            {formatCurrency(totalCollectedRevenue)}
          </div>
          <div className="text-[10px] text-stone-500">
            From {paidOrders.length} confirmed paid orders
          </div>
        </div>

        {/* Net Subtotal */}
        <div className="bg-white p-5 rounded-lg border border-studio-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] font-bold uppercase">Net Revenue (Excl. VAT)</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-studio-black">
            {formatCurrency(totalNetRevenue)}
          </div>
          <div className="text-[10px] text-stone-500">
            Pre-tax commercial print earnings
          </div>
        </div>

        {/* UK VAT Collected */}
        <div className="bg-white p-5 rounded-lg border border-studio-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] font-bold uppercase">UK VAT Output (20%)</span>
            <ShieldCheck className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-2xl font-extrabold text-stone-800">
            {formatCurrency(totalVatCollected)}
          </div>
          <div className="text-[10px] text-stone-500">
            HMRC tax remittance obligation
          </div>
        </div>

        {/* Uncollected / Pending Pipeline */}
        <div className="bg-white p-5 rounded-lg border border-studio-border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] font-bold uppercase">Pending Payment Pipeline</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700">
            {formatCurrency(pendingPipelineValue)}
          </div>
          <div className="text-[10px] text-stone-500">
            {pendingOrders.length} orders awaiting payment
          </div>
        </div>
      </div>

      {/* Two Column Grid: Order Status Pipeline Breakdown vs Division Throughput */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Status Pipeline Distribution (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-studio-border">
            <h2 className="text-sm font-bold text-studio-black uppercase flex items-center gap-2">
              <Package className="w-4 h-4 text-studio-orange" />
              <span>Orders by Production Stage ({allOrders.length})</span>
            </h2>
          </div>

          <div className="space-y-3">
            {[
              { key: 'order', label: '1. Order Placed (Pending Payment)', count: statusCounts.order, color: 'bg-stone-400' },
              { key: 'artwork', label: '2. Artwork Check / Preflight', count: statusCounts.artwork, color: 'bg-blue-500' },
              { key: 'proof', label: '3. Proof Review (Customer Sign-off)', count: statusCounts.proof, color: 'bg-purple-500' },
              { key: 'approved', label: '4. Proof Approved (Ready for Press)', count: statusCounts.approved, color: 'bg-emerald-500' },
              { key: 'production', label: '5. Press Floor Manufacturing', count: statusCounts.production, color: 'bg-studio-orange' },
              { key: 'completed', label: '6. Dispatched & Completed', count: statusCounts.completed, color: 'bg-emerald-700' },
              { key: 'cancelled', label: '7. Voided / Cancelled', count: statusCounts.cancelled, color: 'bg-rose-400' },
            ].map((st) => {
              const pct = allOrders.length > 0 ? ((st.count / allOrders.length) * 100).toFixed(1) : '0';

              return (
                <div key={st.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-studio-black">{st.label}</span>
                    <span className="text-stone-500 font-bold">
                      {st.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${st.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Division Throughput Breakdown (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-studio-border">
            <h2 className="text-sm font-bold text-studio-black uppercase flex items-center gap-2">
              <Printer className="w-4 h-4 text-studio-orange" />
              <span>Division Throughput & Paid Volume</span>
            </h2>
          </div>

          <div className="space-y-3">
            {allDivisions.map((div) => {
              const data = divisionThroughput[div.id] || { name: div.name, units: 0, volume: 0 };
              const volumePct =
                totalNetRevenue > 0 ? ((data.volume / totalNetRevenue) * 100).toFixed(1) : '0';

              return (
                <div key={div.id} className="p-3.5 rounded bg-[#FAF8F5] border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-studio-black">{div.name}</span>
                    <span className="font-bold text-studio-black">
                      {formatCurrency(data.volume)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span>{data.units.toLocaleString()} units produced</span>
                    <span>{volumePct}% of revenue</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-studio-orange"
                      style={{ width: `${volumePct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
