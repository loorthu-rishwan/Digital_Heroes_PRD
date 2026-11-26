import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  ArrowUpRight,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/server';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { PaymentStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Payments & Transactions Ledger | Digital Heroes Admin',
  description: 'Manage Stripe transactions, inspect payment settlements, and review VAT invoices.',
};

export const dynamic = 'force-dynamic';

interface AdminPaymentsPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
  }>;
}

export default async function AdminPaymentsPage({ searchParams }: AdminPaymentsPageProps) {
  await requireAdmin('/admin/payments');
  const { status, search } = await searchParams;

  const admin = createAdminClient();

  // Fetch all payments for KPIs
  const { data: allPayments } = await admin
    .from('payments')
    .select('id, amount, status, currency');

  const paymentsList = allPayments || [];
  const totalSettled = paymentsList
    .filter((p) => p.status === 'succeeded')
    .reduce((acc, p) => acc + Number(p.amount), 0);

  const totalPending = paymentsList
    .filter((p) => p.status === 'pending')
    .reduce((acc, p) => acc + Number(p.amount), 0);

  const failedCount = paymentsList.filter((p) => p.status === 'failed').length;
  const successCount = paymentsList.filter((p) => p.status === 'succeeded').length;
  const totalProcessed = paymentsList.length;
  const successRate = totalProcessed > 0 ? Math.round((successCount / totalProcessed) * 100) : 100;

  // Build filtered query
  let query = admin
    .from('payments')
    .select(`
      id,
      order_id,
      provider,
      provider_payment_id,
      provider_session_id,
      provider_payment_intent_id,
      amount,
      currency,
      status,
      payment_method,
      paid_at,
      failure_reason,
      created_at,
      orders (
        id,
        order_number,
        total,
        status,
        user_id,
        billing_address,
        profiles (
          id,
          email,
          full_name,
          company_name
        )
      )
    `)
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status as PaymentStatus);
  }

  const { data: rawPayments } = await query;

  // Fetch invoices map for quick invoice download access
  const { data: rawInvoices } = await admin
    .from('invoices')
    .select('order_id, invoice_number, pdf_storage_path');

  const invoiceMap = new Map<string, { number: string; path: string }>();
  if (rawInvoices) {
    for (const inv of rawInvoices) {
      invoiceMap.set(inv.order_id, { number: inv.invoice_number, path: inv.pdf_storage_path });
    }
  }

  let filteredPayments = rawPayments || [];

  // Filter client-side by search query if specified
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filteredPayments = filteredPayments.filter((p) => {
      const order = p.orders as unknown as {
        order_number?: string;
        profiles?: { email?: string; full_name?: string };
      };
      const orderNumber = order?.order_number?.toLowerCase() || '';
      const email = order?.profiles?.email?.toLowerCase() || '';
      const name = order?.profiles?.full_name?.toLowerCase() || '';
      const txId = (
        p.provider_payment_intent_id ||
        p.provider_session_id ||
        p.provider_payment_id ||
        ''
      ).toLowerCase();

      return (
        orderNumber.includes(q) ||
        email.includes(q) ||
        name.includes(q) ||
        txId.includes(q)
      );
    });
  }

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-studio-orange uppercase tracking-wider text-[11px]">
              [ FINANCIAL LEDGER // STRIPE PAYMENTS ]
            </span>
            <span className="px-2 py-0.5 rounded font-bold uppercase text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300">
              Live Gateway Active
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black">
            Payments & Settlement Portal
          </h1>
          <p className="text-stone-500 text-xs mt-0.5">
            Audit Stripe transactions, monitor real-time settlement states, and access statutory UK VAT invoices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders"
            className="px-3.5 py-2 rounded border border-studio-border bg-white text-stone-700 hover:text-studio-black font-bold uppercase transition-colors"
          >
            Orders Queue
          </Link>
          <Link
            href="/admin/reports"
            className="px-3.5 py-2 rounded bg-studio-black text-white hover:bg-stone-800 font-bold uppercase transition-colors"
          >
            Revenue Analytics
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-500">
            <span className="uppercase text-[11px] font-bold">Total Settled</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-studio-black">
            {formatCurrency(totalSettled)}
          </div>
          <div className="text-[10px] text-stone-400">
            {successCount} authorized transactions
          </div>
        </div>

        <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-500">
            <span className="uppercase text-[11px] font-bold">Pending Settlement</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700">
            {formatCurrency(totalPending)}
          </div>
          <div className="text-[10px] text-stone-400">
            Awaiting customer card confirmation
          </div>
        </div>

        <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-500">
            <span className="uppercase text-[11px] font-bold">Failed Payments</span>
            <AlertCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700">
            {failedCount}
          </div>
          <div className="text-[10px] text-stone-400">
            Declined by card issuer / timeout
          </div>
        </div>

        <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-500">
            <span className="uppercase text-[11px] font-bold">Authorization Rate</span>
            <TrendingUp className="w-4 h-4 text-studio-orange" />
          </div>
          <div className="text-2xl font-extrabold text-studio-black">
            {successRate}%
          </div>
          <div className="text-[10px] text-stone-400">
            Stripe 3D Secure conversion index
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <form className="relative flex-1 w-full" method="GET">
          <input type="hidden" name="status" value={status || 'all'} />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            name="search"
            defaultValue={search || ''}
            placeholder="Search by order number, customer email, transaction ID..."
            className="w-full pl-9 pr-4 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
          />
        </form>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-stone-400 text-[10px] uppercase font-bold mr-1 shrink-0">
            Filter:
          </span>
          {[
            { id: 'all', label: 'All' },
            { id: 'succeeded', label: 'Succeeded' },
            { id: 'pending', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
          ].map((tab) => (
            <Link
              key={tab.id}
              href={`/admin/payments?status=${tab.id}${search ? `&search=${encodeURIComponent(search)}` : ''}`}
              className={`px-3 py-1.5 rounded font-bold uppercase text-[10px] transition-colors shrink-0 ${
                (status || 'all') === tab.id
                  ? 'bg-studio-orange text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg border border-studio-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-studio-border text-[11px] text-stone-500 uppercase">
                <th className="py-3 px-4 font-bold">Transaction / Session ID</th>
                <th className="py-3 px-4 font-bold">Order Ref</th>
                <th className="py-3 px-4 font-bold">Customer Details</th>
                <th className="py-3 px-4 font-bold">Amount</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold">Date & Time</th>
                <th className="py-3 px-4 font-bold text-right">Tax Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    No payment records found matching the active filters.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const order = p.orders as unknown as {
                    id: string;
                    order_number: string;
                    total: number;
                    profiles?: { email?: string; full_name?: string; company_name?: string | null };
                    billing_address?: Record<string, string>;
                  };
                  const customer = order?.profiles;
                  const billing = order?.billing_address;
                  const customerName =
                    customer?.full_name || billing?.fullName || 'Valued Customer';
                  const customerEmail = customer?.email || billing?.email || '—';
                  const txRef =
                    p.provider_payment_intent_id ||
                    p.provider_session_id ||
                    p.provider_payment_id ||
                    p.id;
                  const invoice = invoiceMap.get(p.order_id);

                  return (
                    <tr key={p.id} className="hover:bg-stone-50/70 transition-colors">
                      {/* Transaction Reference */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-studio-black truncate max-w-[170px]" title={txRef}>
                          {txRef}
                        </div>
                        <div className="text-[10px] text-stone-400 uppercase">
                          {p.provider} &bull; {p.payment_method || 'card'}
                        </div>
                      </td>

                      {/* Order Ref */}
                      <td className="py-3 px-4">
                        {order ? (
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="font-bold text-studio-orange hover:underline inline-flex items-center gap-1"
                          >
                            <span>{order.order_number}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-stone-400">Unknown</span>
                        )}
                      </td>

                      {/* Customer Info */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-studio-black">{customerName}</div>
                        <div className="text-[10px] text-stone-500">{customerEmail}</div>
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 font-bold text-studio-black text-sm">
                        {formatCurrency(Number(p.amount))} {p.currency}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {p.status === 'succeeded' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Succeeded</span>
                          </span>
                        ) : p.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-300">
                            <Clock className="w-3 h-3 animate-pulse" />
                            <span>Pending</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-100 text-rose-800 border border-rose-300"
                            title={p.failure_reason || 'Declined'}
                          >
                            <AlertCircle className="w-3 h-3" />
                            <span>Failed</span>
                          </span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-stone-500 text-[11px]">
                        <div>{formatDate(p.created_at)}</div>
                        <div className="text-[10px] text-stone-400">
                          {new Date(p.created_at).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      {/* Tax Invoice */}
                      <td className="py-3 px-4 text-right">
                        {invoice ? (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200"
                            title={invoice.number}
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{invoice.number}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-stone-400 uppercase">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
