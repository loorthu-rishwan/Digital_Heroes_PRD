import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  FileCheck,
  AlertTriangle,
  Clock,
  Eye,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/utils/format';
import { ProofStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Pre-Press Proofs Hub | Digital Heroes Admin',
  description: 'Central pre-press queue, customer correction requests, and versioned artwork approvals.',
};

export const dynamic = 'force-dynamic';

interface AdminProofsHubPageProps {
  searchParams: Promise<{
    status?: string;
    page?: string;
  }>;
}

export default async function AdminProofsHubPage({ searchParams }: AdminProofsHubPageProps) {
  await requireAdmin('/admin/proofs');

  const resolvedParams = await searchParams;
  const statusFilter = resolvedParams.status || 'all';
  const currentPage = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const pageSize = 15;
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  // Fetch count aggregations for proof statuses
  const [
    { count: pendingCount },
    { count: changesCount },
    { count: approvedCount },
    { count: supersededCount },
  ] = await Promise.all([
    admin.from('proofs').select('*', { count: 'exact', head: true }).in('status', ['pending', 'pending_review']),
    admin.from('proofs').select('*', { count: 'exact', head: true }).eq('status', 'changes_requested'),
    admin.from('proofs').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
    admin.from('proofs').select('*', { count: 'exact', head: true }).eq('status', 'superseded'),
  ]);

  let query = admin
    .from('proofs')
    .select(
      `
      id,
      order_id,
      order_item_id,
      version_number,
      status,
      customer_feedback,
      admin_instructions,
      internal_notes,
      created_at,
      approved_at,
      orders:order_id(id, order_number, user_id, profiles:user_id(full_name, email))
    `,
      { count: 'exact' }
    );

  if (statusFilter !== 'all') {
    if (statusFilter === 'pending_review') {
      query = query.in('status', ['pending', 'pending_review']);
    } else {
      query = query.eq('status', statusFilter as ProofStatus);
    }
  }

  query = query.order('created_at', { ascending: false });
  query = query.range(from, to);

  const { data: rawProofs, count } = await query;
  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const proofs = (rawProofs as unknown as Array<{
    id: string;
    order_id: string;
    order_item_id: string;
    version_number: number;
    status: string;
    customer_feedback: string | null;
    admin_instructions: string | null;
    internal_notes: string | null;
    created_at: string;
    approved_at: string | null;
    orders?: {
      id: string;
      order_number: string;
      profiles?: { full_name?: string; email?: string } | null;
    } | null;
  }>) || [];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ ARTWORK QUALITY ASSURANCE ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            Pre-Press Proofing Hub
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            Centrally monitor client sign-offs, revision feedback, and press authorizations.
          </p>
        </div>
      </div>

      {/* Proof Queue Status Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link
          href="/admin/proofs?status=changes_requested"
          className={`p-4 rounded-lg border transition-all ${
            statusFilter === 'changes_requested'
              ? 'bg-rose-50 border-rose-300 ring-1 ring-rose-400'
              : 'bg-white border-studio-border hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold uppercase text-[10px] text-rose-800">Changes Requested</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-900">{changesCount || 0}</div>
          <div className="text-[10px] text-stone-500 mt-1">Requires prepress revision</div>
        </Link>

        <Link
          href="/admin/proofs?status=pending_review"
          className={`p-4 rounded-lg border transition-all ${
            statusFilter === 'pending_review'
              ? 'bg-purple-50 border-purple-300 ring-1 ring-purple-400'
              : 'bg-white border-studio-border hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold uppercase text-[10px] text-purple-800">Awaiting Customer</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-purple-900">{pendingCount || 0}</div>
          <div className="text-[10px] text-stone-500 mt-1">Proof sent to customer</div>
        </Link>

        <Link
          href="/admin/proofs?status=approved"
          className={`p-4 rounded-lg border transition-all ${
            statusFilter === 'approved'
              ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-400'
              : 'bg-white border-studio-border hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold uppercase text-[10px] text-emerald-800">Customer Approved</span>
            <FileCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-900">{approvedCount || 0}</div>
          <div className="text-[10px] text-stone-500 mt-1">Authorized for press run</div>
        </Link>

        <Link
          href="/admin/proofs?status=all"
          className={`p-4 rounded-lg border transition-all ${
            statusFilter === 'all'
              ? 'bg-stone-100 border-stone-400 ring-1 ring-stone-400'
              : 'bg-white border-studio-border hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold uppercase text-[10px] text-stone-700">All Revisions</span>
            <Filter className="w-4 h-4 text-stone-500" />
          </div>
          <div className="text-2xl font-extrabold text-studio-black">
            {(pendingCount || 0) + (changesCount || 0) + (approvedCount || 0) + (supersededCount || 0)}
          </div>
          <div className="text-[10px] text-stone-500 mt-1">Full audit archive</div>
        </Link>
      </div>

      {/* Proofs Table */}
      <div className="bg-white rounded-lg border border-studio-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left divide-y divide-stone-200">
            <thead className="bg-[#FAF8F5] text-stone-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Order Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Feedback / Notes</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {proofs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-stone-400">
                    No proofs match the selected status filter.
                  </td>
                </tr>
              ) : (
                proofs.map((p) => {
                  const ord = p.orders || null;
                  const prof = ord?.profiles || null;

                  return (
                    <tr key={p.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        {ord ? (
                          <Link
                            href={`/admin/orders/${p.order_id}/proofs`}
                            className="hover:text-studio-orange hover:underline"
                          >
                            {ord.order_number}
                          </Link>
                        ) : (
                          p.order_id.slice(0, 8)
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-studio-black truncate max-w-[150px]">
                          {prof?.full_name || 'Customer'}
                        </div>
                        <div className="text-[10px] text-stone-400 truncate max-w-[150px]">
                          {prof?.email || 'N/A'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-stone-900 text-white font-bold text-[10px]">
                          v{p.version_number}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            p.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : p.status === 'changes_requested'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : p.status === 'superseded'
                              ? 'bg-stone-100 text-stone-500 border-stone-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {p.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-xs">
                        {p.customer_feedback ? (
                          <div className="text-rose-700 font-bold truncate">
                            &ldquo;{p.customer_feedback}&rdquo;
                          </div>
                        ) : p.admin_instructions ? (
                          <div className="text-stone-500 truncate">
                            {p.admin_instructions}
                          </div>
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 whitespace-nowrap">
                        {formatDate(p.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${p.order_id}/proofs`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-studio-orange text-white hover:bg-studio-orange/90 font-bold text-[11px] transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Manage Proof</span>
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
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} proof versions
            </span>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={`/admin/proofs?page=${currentPage - 1}&status=${statusFilter}`}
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
                  href={`/admin/proofs?page=${currentPage + 1}&status=${statusFilter}`}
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
