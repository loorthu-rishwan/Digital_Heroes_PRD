'use client';

import React, { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, RotateCcw, ArrowUpDown } from 'lucide-react';

export function OrderFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSearch = searchParams.get('q') || '';
  const currentStatus = searchParams.get('status') || 'all';
  const currentPayment = searchParams.get('payment') || 'all';
  const currentSort = searchParams.get('sort') || 'newest';

  const [searchTerm, setSearchTerm] = useState(currentSearch);

  const applyFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    // Reset pagination to page 1 on filter changes
    params.delete('page');

    for (const [key, val] of Object.entries(updates)) {
      if (val === null || val === '' || val === 'all') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    }

    startTransition(() => {
      router.push(`/account/orders?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters({ q: searchTerm.trim() || null });
  };

  const handleReset = () => {
    setSearchTerm('');
    startTransition(() => {
      router.push('/account/orders');
    });
  };

  const hasActiveFilters = Boolean(currentSearch || (currentStatus && currentStatus !== 'all') || (currentPayment && currentPayment !== 'all') || currentSort !== 'newest');

  return (
    <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm space-y-4">
      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by order number (e.g. DH-2026-1001)..."
            className="w-full pl-9 pr-4 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 rounded bg-studio-black text-white hover:bg-stone-800 font-mono text-xs font-bold transition-colors shrink-0"
        >
          {isPending ? 'Searching...' : 'Search'}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 rounded border border-studio-border text-stone-600 hover:text-studio-black font-mono text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
            title="Reset all filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </form>

      {/* Filter Row: Status, Payment, Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Order Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-stone-400 text-[11px] uppercase">Status:</span>
            <select
              value={currentStatus}
              onChange={(e) => applyFilters({ status: e.target.value })}
              className="px-2 py-1 rounded border border-studio-border bg-white text-xs text-studio-black focus:outline-none focus:border-studio-orange"
            >
              <option value="all">All Stages</option>
              <option value="order">Order Placed</option>
              <option value="artwork">Artwork Check</option>
              <option value="proof">Proof Approval</option>
              <option value="production">In Production</option>
              <option value="completed">Completed & Dispatched</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Payment Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-stone-400 text-[11px] uppercase">Payment:</span>
            <select
              value={currentPayment}
              onChange={(e) => applyFilters({ payment: e.target.value })}
              className="px-2 py-1 rounded border border-studio-border bg-white text-xs text-studio-black focus:outline-none focus:border-studio-orange"
            >
              <option value="all">All Payments</option>
              <option value="unpaid">Unpaid / Pending</option>
              <option value="paid">Paid & Settled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>

        {/* Sort Order */}
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="w-3.5 h-3.5 text-stone-400" />
          <span className="text-stone-400 text-[11px] uppercase">Sort:</span>
          <select
            value={currentSort}
            onChange={(e) => applyFilters({ sort: e.target.value })}
            className="px-2 py-1 rounded border border-studio-border bg-white text-xs text-studio-black focus:outline-none focus:border-studio-orange"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>
    </div>
  );
}
