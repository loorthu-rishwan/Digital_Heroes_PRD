import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Layers,
  Search,
  Plus,
  Edit,
  ExternalLink,
  Printer,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProductActiveToggle } from '@/components/admin/ProductActiveToggle';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'Product Catalogue Management | Digital Heroes Admin',
  description: 'Manage production SKUs, division mapping, base pricing, and active status.',
};

export const dynamic = 'force-dynamic';

interface AdminProductsPageProps {
  searchParams: Promise<{
    q?: string;
    division?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  await requireAdmin('/admin/products');

  const resolvedParams = await searchParams;
  const searchQuery = resolvedParams.q?.trim() || '';
  const divisionFilter = resolvedParams.division || 'all';
  const statusFilter = resolvedParams.status || 'all';
  const currentPage = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const pageSize = 15;
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  // Fetch divisions for filter dropdown
  const { data: divisions } = await admin
    .from('product_divisions')
    .select('id, name, slug')
    .order('display_order', { ascending: true });

  let query = admin
    .from('products')
    .select(
      `
      id,
      name,
      slug,
      division_id,
      base_price,
      is_active,
      is_featured,
      min_quantity,
      lead_time_days,
      image_url,
      created_at,
      product_divisions:division_id(id, name, slug)
    `,
      { count: 'exact' }
    );

  if (searchQuery) {
    query = query.or(`name.ilike.%${searchQuery}%,slug.ilike.%${searchQuery}%`);
  }

  if (divisionFilter !== 'all') {
    query = query.eq('division_id', divisionFilter);
  }

  if (statusFilter === 'active') {
    query = query.eq('is_active', true);
  } else if (statusFilter === 'archived') {
    query = query.eq('is_active', false);
  }

  query = query.order('name', { ascending: true });
  query = query.range(from, to);

  const { data: rawProducts, count } = await query;
  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const products = (rawProducts as unknown as Array<{
    id: string;
    name: string;
    slug: string;
    division_id: string;
    base_price: number | string;
    is_active: boolean;
    is_featured: boolean;
    min_quantity: number;
    lead_time_days: number;
    image_url: string | null;
    created_at: string;
    product_divisions?: { id: string; name: string; slug: string } | null;
  }>) || [];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ PRINT PRODUCT ROSTER ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            Product Catalogue & SKUs
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            {totalCount} catalogue products configured &bull; Backed by PostgreSQL
          </p>
        </div>

        <div>
          <Button
            href="/admin/products/new"
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
          >
            Create Product
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <form method="GET" action="/admin/products" className="bg-white p-4 rounded-lg border border-studio-border shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search by product name or slug..."
              className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            />
          </div>

          {/* Division Filter */}
          <div className="sm:col-span-3">
            <select
              name="division"
              defaultValue={divisionFilter}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            >
              <option value="all">All Product Divisions</option>
              {divisions?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-3 flex gap-2">
            <select
              name="status"
              defaultValue={statusFilter}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="archived">Archived Only</option>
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

      {/* Products Table */}
      <div className="bg-white rounded-lg border border-studio-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left divide-y divide-stone-200">
            <thead className="bg-[#FAF8F5] text-stone-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Division</th>
                <th className="px-4 py-3">Base Price</th>
                <th className="px-4 py-3">Lead Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-stone-400">
                    No products found matching your search.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const div = p.product_divisions || null;

                  return (
                    <tr key={p.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="hover:text-studio-orange hover:underline"
                        >
                          {p.name}
                        </Link>
                        {p.is_featured && (
                          <span className="ml-2 px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 text-[9px] font-bold uppercase">
                            Featured
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 font-mono text-[11px]">
                        {p.slug}
                      </td>
                      <td className="px-4 py-3.5 text-stone-700">
                        {div?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-studio-black">
                        {formatCurrency(Number(p.base_price))}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500">
                        {p.lead_time_days} {p.lead_time_days === 1 ? 'day' : 'days'}
                      </td>
                      <td className="px-4 py-3.5">
                        <ProductActiveToggle
                          productId={p.id}
                          isActive={p.is_active}
                          productName={p.name}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-100 text-stone-800 hover:bg-stone-200 font-bold text-[11px] transition-colors"
                          >
                            <Edit className="w-3 h-3" />
                            <span>Edit</span>
                          </Link>
                          <Link
                            href={`/products/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-stone-400 hover:text-studio-black text-[11px] px-1"
                            title="View product on public storefront"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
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
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} products
            </span>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={`/admin/products?page=${currentPage - 1}&q=${encodeURIComponent(
                    searchQuery
                  )}&division=${divisionFilter}&status=${statusFilter}`}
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
                  href={`/admin/products?page=${currentPage + 1}&q=${encodeURIComponent(
                    searchQuery
                  )}&division=${divisionFilter}&status=${statusFilter}`}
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
