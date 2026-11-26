import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  HardDrive,
  Search,
  Filter,
  Download,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/utils/format';
import { getProductionFileSignedUrl } from '@/lib/production/storage';

export const metadata: Metadata = {
  title: 'Production Files Archive | Digital Heroes Admin',
  description: 'Master repository of generated print-ready PDFs, 300 DPI rasters, and variable data feeds.',
};

export const dynamic = 'force-dynamic';

interface ProductionFilesPageProps {
  searchParams: Promise<{
    q?: string;
    type?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function ProductionFilesPage({ searchParams }: ProductionFilesPageProps) {
  await requireAdmin('/admin/production/files');

  const resolvedParams = await searchParams;
  const searchQuery = (resolvedParams.q || '').trim();
  const typeFilter = resolvedParams.type || 'all';
  const statusFilter = resolvedParams.status || 'all';
  const page = parseInt(resolvedParams.page || '1', 10);
  const pageSize = 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  let query = admin
    .from('production_files')
    .select(`
      id,
      production_job_id,
      order_id,
      file_name,
      file_path,
      file_type,
      mime_type,
      width_mm,
      height_mm,
      dpi,
      bleed_mm,
      generation_version,
      generation_status,
      file_size_bytes,
      created_at,
      orders:order_id(order_number)
    `, { count: 'exact' });

  if (searchQuery) {
    query = query.ilike('file_name', `%${searchQuery}%`);
  }

  if (typeFilter !== 'all') {
    query = query.eq('file_type', typeFilter);
  }

  if (statusFilter !== 'all') {
    query = query.eq('generation_status', statusFilter);
  }

  query = query.order('created_at', { ascending: false });
  query = query.range(from, to);

  const { data: rawFiles, count } = await query;
  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const files = (rawFiles || []) as any[];

  // Pre-generate 1-hour signed URLs for each listed file
  const signedUrls: Record<string, string> = {};
  for (const f of files) {
    const url = await getProductionFileSignedUrl(f.file_path, 3600);
    if (url) signedUrls[f.id] = url;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 font-mono">
      {/* BREADCRUMB */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-4 text-xs">
        <Link
          href="/admin/production"
          className="inline-flex items-center gap-1.5 text-stone-600 hover:text-stone-900 font-bold uppercase transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Production Management</span>
        </Link>
        <span className="text-stone-400">Total Cloud Files: {totalCount}</span>
      </div>

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-studio-orange" />
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-stone-900">
              Production Files Archive
            </h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Global repository of versioned print PDFs, 300 DPI rasters, and variable-data CSV packages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-stone-100 text-stone-700 text-xs font-bold uppercase">
            Private Storage (1-Hour Signed Tokens)
          </span>
        </div>
      </div>

      {/* SEARCH & FILTERS */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <form method="GET" className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search by file name..."
              className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded text-xs focus:outline-none focus:border-stone-400"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[10px] uppercase text-stone-400 font-bold">Type:</span>
            {[
              { id: 'all', label: 'All Formats' },
              { id: 'print_pdf', label: 'PDF' },
              { id: 'preview_png', label: 'PNG 300 DPI' },
              { id: 'variable_csv', label: 'CSV' },
            ].map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={`/admin/production/files?type=${tab.id}${statusFilter !== 'all' ? `&status=${statusFilter}` : ''}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                  className={`px-2.5 py-1 rounded uppercase tracking-wider text-[10px] font-bold transition-colors ${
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

        {/* FILES TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-stone-500">
                <th className="py-2.5 px-3">File Name</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Order #</th>
                <th className="py-2.5 px-3">Dimensions / Specs</th>
                <th className="py-2.5 px-3">Version</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">File Size</th>
                <th className="py-2.5 px-3">Generated</th>
                <th className="py-2.5 px-3 text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {files.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-stone-400">
                    No production files found matching your search.
                  </td>
                </tr>
              ) : (
                files.map((file) => (
                  <tr key={file.id} className="hover:bg-stone-50/50">
                    <td className="py-3 px-3 font-mono font-bold text-stone-900 max-w-xs truncate" title={file.file_name}>
                      {file.file_name}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700">
                        {file.file_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <Link
                        href={`/admin/orders/${file.order_id}`}
                        className="text-stone-700 hover:text-studio-orange font-bold uppercase"
                      >
                        {file.orders?.order_number || 'Order'}
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-stone-600 text-[11px]">
                      {file.width_mm && file.height_mm ? (
                        <span>
                          {file.width_mm} × {file.height_mm} mm (+{file.bleed_mm}mm)
                        </span>
                      ) : (
                        <span className="text-stone-400">Standard</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold">
                      v{file.generation_version}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          file.generation_status === 'ready'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {file.generation_status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-stone-600 font-mono text-[11px]">
                      {Math.round((file.file_size_bytes || 0) / 1024)} KB
                    </td>
                    <td className="py-3 px-3 text-stone-500 text-[11px] font-mono">
                      {formatDate(file.created_at)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {signedUrls[file.id] ? (
                        <a
                          href={signedUrls[file.id]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 text-white hover:bg-stone-800 text-[11px] font-bold uppercase transition-colors shadow-xs"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </a>
                      ) : (
                        <span className="text-stone-400 text-[10px]">Signed URL Expired</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-stone-200 text-xs">
            <span className="text-stone-500">
              Showing {from + 1}–{Math.min(to + 1, totalCount)} of {totalCount} files
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={`/admin/production/files?page=${page - 1}&type=${typeFilter}${statusFilter !== 'all' ? `&status=${statusFilter}` : ''}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                className={`p-1.5 rounded border border-stone-200 hover:bg-stone-50 ${page <= 1 ? 'pointer-events-none opacity-40' : ''}`}
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
              <span className="font-bold text-stone-700">
                {page} / {totalPages}
              </span>
              <Link
                href={`/admin/production/files?page=${page + 1}&type=${typeFilter}${statusFilter !== 'all' ? `&status=${statusFilter}` : ''}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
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
