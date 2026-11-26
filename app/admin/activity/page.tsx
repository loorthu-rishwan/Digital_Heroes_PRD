import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Activity,
  Clock,
  Package,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  User,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/utils/format';

export const metadata: Metadata = {
  title: 'Audit & System Activity | Digital Heroes Admin',
  description: 'Chronological event stream for order status transitions, proof approvals, and customer corrections.',
};

export const dynamic = 'force-dynamic';

interface AdminActivityPageProps {
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function AdminActivityPage({ searchParams }: AdminActivityPageProps) {
  await requireAdmin('/admin/activity');

  const resolvedParams = await searchParams;
  const currentPage = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const pageSize = 20;
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  const { data: rawEvents, count } = await admin
    .from('order_events')
    .select(
      `
      id,
      order_id,
      previous_status,
      new_status,
      message,
      created_by,
      created_at,
      orders:order_id(id, order_number, user_id),
      profiles:created_by(full_name, email, role)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const events = (rawEvents as unknown as Array<{
    id: string;
    order_id: string;
    previous_status: string | null;
    new_status: string;
    message: string;
    created_by: string | null;
    created_at: string;
    orders?: { id: string; order_number: string } | null;
    profiles?: { full_name?: string; email?: string; role?: string } | null;
  }>) || [];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ IMMUTABLE AUDIT LOG ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            System & Order Activity
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            {totalCount} chronological lifecycle events recorded &bull; Full trace of operator and customer actions
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-studio-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left divide-y divide-stone-200">
            <thead className="bg-[#FAF8F5] text-stone-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">State Transition</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Event Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-stone-400">
                    No activity events recorded yet.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const ord = evt.orders || null;
                  const actor = evt.profiles || null;

                  return (
                    <tr key={evt.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3.5 text-stone-500 whitespace-nowrap">
                        {formatDate(evt.created_at)}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-studio-black whitespace-nowrap">
                        {ord ? (
                          <Link
                            href={`/admin/orders/${ord.id}`}
                            className="hover:text-studio-orange hover:underline"
                          >
                            {ord.order_number}
                          </Link>
                        ) : (
                          evt.order_id.slice(0, 8)
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-bold uppercase text-[10px]">
                          {evt.previous_status ? `${evt.previous_status} → ` : ''}
                          {evt.new_status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {actor ? (
                          <div>
                            <span className="font-bold text-studio-black">
                              {actor.full_name || actor.email}
                            </span>
                            <span className="ml-1 text-[9px] uppercase px-1 py-0.2 rounded bg-stone-100 text-stone-500">
                              {actor.role}
                            </span>
                          </div>
                        ) : (
                          <span className="text-stone-400">System / Anonymous</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-700 max-w-md">
                        {evt.message}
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
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} events
            </span>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={`/admin/activity?page=${currentPage - 1}`}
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
                  href={`/admin/activity?page=${currentPage + 1}`}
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
