import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import {
  Printer,
  ArrowLeft,
  FileText,
  FileCheck,
  HardDrive,
  Download,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Layers,
  Sliders,
  Scissors,
  Eye,
  Info,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/utils/format';
import { ProductionJobActions } from '@/components/admin/ProductionJobActions';
import { getProductionFileSignedUrl } from '@/lib/production/storage';
import { ProductionJobStatus } from '@/types/production';

export const metadata: Metadata = {
  title: 'Production Job Inspection | Digital Heroes Admin',
  description: 'Inspect approved artwork, pre-press validation, and download print-ready RIP assets.',
};

export const dynamic = 'force-dynamic';

interface JobDetailPageProps {
  params: Promise<{
    jobId: string;
  }>;
}

export default async function ProductionJobDetailPage({ params }: JobDetailPageProps) {
  await requireAdmin('/admin/production');

  const { jobId } = await params;
  if (!jobId) notFound();

  const admin = createAdminClient();

  // 1. Fetch Job with complete relations
  const { data: rawJob, error: jobError } = await admin
    .from('production_jobs')
    .select(`
      *,
      orders:order_id(
        id,
        order_number,
        status,
        payment_status,
        created_at,
        shipping_address,
        profiles:user_id(full_name, email, phone)
      ),
      order_items:order_item_id(
        id,
        product_id,
        quantity,
        unit_price,
        configuration
      ),
      proofs:approved_proof_id(*),
      products:product_id(name, slug, division_id, product_divisions(name, slug))
    `)
    .eq('id', jobId)
    .single();

  if (jobError || !rawJob) {
    notFound();
  }

  const job = rawJob as any;
  const config = (job.order_items?.configuration as Record<string, unknown>) || {};
  const widthMm = Number(config.widthMm || config.width_mm || 100);
  const heightMm = Number(config.heightMm || config.height_mm || 100);
  const bleedMm = Number(config.bleedMm || config.bleed_mm || 2.0);
  const safeZoneMm = 3.0;
  const quantity = job.order_items?.quantity || 1;
  const productName = job.products?.name || (config.productName as string) || 'Custom Print SKU';
  const divisionName = job.products?.product_divisions?.name || (config.divisionName as string) || 'Print Production';

  // 2. Fetch Production Files for this Job
  const { data: rawFiles } = await admin
    .from('production_files')
    .select('*')
    .eq('production_job_id', jobId)
    .order('generation_version', { ascending: false })
    .order('created_at', { ascending: false });

  const files = (rawFiles || []) as any[];
  const activeFiles = files.filter((f) => f.generation_status === 'ready');
  const supersededFiles = files.filter((f) => f.generation_status === 'superseded');

  // 3. Pre-compute 1-hour authenticated signed download URLs for active files
  const signedUrls: Record<string, string> = {};
  for (const f of activeFiles) {
    const url = await getProductionFileSignedUrl(f.file_path, 3600);
    if (url) signedUrls[f.id] = url;
  }

  // 4. Pre-compute signed URL for approved customer proof
  let approvedProofUrl: string | null = null;
  if (job.proofs?.file_path) {
    const { data: proofSigned } = await admin.storage
      .from('proofs')
      .createSignedUrl(job.proofs.file_path, 3600);
    approvedProofUrl = proofSigned?.signedUrl || null;
  }

  // 5. Fetch Variable Data Job if exists
  const { data: variableDataJob } = await admin
    .from('variable_data_jobs')
    .select('*')
    .eq('production_job_id', jobId)
    .maybeSingle();

  // 6. Fetch Order Audit Events
  const { data: events } = await admin
    .from('order_events')
    .select('*')
    .eq('order_id', job.order_id)
    .order('created_at', { ascending: false })
    .limit(8);

  // Status Styling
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

  const pdfFile = activeFiles.find((f) => f.file_type === 'print_pdf');
  const pngFile = activeFiles.find((f) => f.file_type === 'preview_png');
  const csvFile = activeFiles.find((f) => f.file_type === 'variable_csv');

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 font-mono">
      {/* BREADCRUMB */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-4 text-xs">
        <Link
          href="/admin/production"
          className="inline-flex items-center gap-1.5 text-stone-600 hover:text-stone-900 font-bold uppercase transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Production Queue</span>
        </Link>

        <span className="text-stone-400">
          Job Reference: <code className="text-stone-900 font-bold">{job.job_number}</code>
        </span>
      </div>

      {/* HEADER BAR */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <Printer className="w-5 h-5 text-studio-orange" />
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-stone-900">
              {job.job_number}
            </h1>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs uppercase tracking-wider border ${getStatusBadge(
                job.status
              )}`}
            >
              {job.status.replace('_', ' ')}
            </span>
          </div>
          <div className="text-xs text-stone-500">
            Order: <Link href={`/admin/orders/${job.order_id}`} className="font-bold text-stone-800 hover:underline">{job.orders?.order_number}</Link>
            {'  •  '}Customer: <span className="font-semibold text-stone-800">{job.orders?.profiles?.full_name}</span>
            {'  •  '}Created: {formatDate(job.created_at)}
          </div>
        </div>

        {/* INTERACTIVE ACTIONS */}
        <ProductionJobActions
          jobId={job.id}
          jobNumber={job.job_number}
          currentStatus={job.status as ProductionJobStatus}
          hasFiles={activeFiles.length > 0}
        />
      </div>

      {/* 4 INFORMATIONAL PANES */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Pane 1: Order & Customer */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
            <FileText className="w-4 h-4 text-stone-700" />
            <h3 className="font-bold uppercase tracking-wider text-stone-900">Order Context</h3>
          </div>
          <div className="space-y-1.5 text-stone-600">
            <div>
              <span className="text-stone-400 text-[10px] uppercase block">Order Number</span>
              <span className="font-bold text-stone-900">{job.orders?.order_number}</span>
            </div>
            <div>
              <span className="text-stone-400 text-[10px] uppercase block">Payment Status</span>
              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                {job.orders?.payment_status}
              </span>
            </div>
            <div>
              <span className="text-stone-400 text-[10px] uppercase block">Customer Email</span>
              <span className="font-medium text-stone-800">{job.orders?.profiles?.email}</span>
            </div>
          </div>
        </div>

        {/* Pane 2: Product & Substrate */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
            <Layers className="w-4 h-4 text-stone-700" />
            <h3 className="font-bold uppercase tracking-wider text-stone-900">Product & Specs</h3>
          </div>
          <div className="space-y-1.5 text-stone-600">
            <div>
              <span className="text-stone-400 text-[10px] uppercase block">Product SKU</span>
              <span className="font-bold text-stone-900">{productName}</span>
            </div>
            <div>
              <span className="text-stone-400 text-[10px] uppercase block">Division</span>
              <span className="font-medium text-stone-800">{divisionName}</span>
            </div>
            <div>
              <span className="text-stone-400 text-[10px] uppercase block">Press Quantity</span>
              <span className="font-bold text-stone-900 text-sm">{quantity} Units</span>
            </div>
          </div>
        </div>

        {/* Pane 3: Approved Artwork Proof */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
            <FileCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold uppercase tracking-wider text-stone-900">Approved Proof</h3>
          </div>
          <div className="space-y-1.5 text-stone-600">
            {job.proofs ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400 text-[10px] uppercase">Version</span>
                  <span className="font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[10px]">
                    v{job.proofs.version} (Approved)
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 text-[10px] uppercase block">Signed-Off Date</span>
                  <span className="font-medium text-stone-800">
                    {job.proofs.approved_at ? formatDate(job.proofs.approved_at) : 'Customer Accepted'}
                  </span>
                </div>
                {approvedProofUrl && (
                  <div className="pt-1">
                    <a
                      href={approvedProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-studio-orange hover:underline"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Inspect Approved Proof</span>
                    </a>
                  </div>
                )}
              </>
            ) : (
              <div className="text-stone-400">No proof record linked.</div>
            )}
          </div>
        </div>

        {/* Pane 4: Pre-Press Machine Parameters */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
            <Scissors className="w-4 h-4 text-stone-700" />
            <h3 className="font-bold uppercase tracking-wider text-stone-900">Pre-Press Parameters</h3>
          </div>
          <div className="space-y-1 text-stone-600 text-[11px]">
            <div className="flex justify-between">
              <span className="text-stone-400">Trim Size:</span>
              <span className="font-bold text-stone-900">{widthMm} × {heightMm} mm</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Bleed Box:</span>
              <span className="font-semibold text-stone-800">{widthMm + bleedMm * 2} × {heightMm + bleedMm * 2} mm</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Bleed Margin:</span>
              <span className="font-semibold text-stone-800">+{bleedMm} mm per side</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Resolution:</span>
              <span className="font-bold text-emerald-700">300 DPI</span>
            </div>
          </div>
        </div>
      </div>

      {/* GENERATED PRODUCTION FILES GALLERY */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-studio-orange" />
              Active Print-Ready Assets (v{job.metadata?.generation_version || 1})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Secure private cloud artifacts generated by server-side PDFKit and Sharp rasterization engines.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-600 border border-stone-200">
              1-Hour Temporary Signed Access
            </span>
          </div>
        </div>

        {activeFiles.length === 0 ? (
          <div className="p-8 text-center bg-stone-50 rounded-xl border border-dashed border-stone-300 space-y-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="font-bold text-stone-900">No Production Files Generated Yet</div>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              This job is currently queued. Click &quot;Generate Production Files&quot; in the header above to run the automated pre-press imposition pipeline.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Print-Ready PDF Card */}
            {pdfFile && (
              <div className="p-5 rounded-xl border border-stone-200 bg-[#FAF8F5] space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-100 text-red-800 border border-red-200">
                      PDF Print RIP
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Ready
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-stone-900 text-sm truncate" title={pdfFile.file_name}>
                      {pdfFile.file_name}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {Math.round((pdfFile.file_size_bytes || 0) / 1024)} KB  •  Vector Imposition + Crop Marks
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-600 space-y-1 p-2.5 bg-white rounded border border-stone-200">
                    <div className="flex justify-between">
                      <span className="text-stone-400">Sheet Size:</span>
                      <span className="font-mono font-bold text-stone-800">{pdfFile.width_mm} × {pdfFile.height_mm} mm</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Bleed:</span>
                      <span className="font-mono text-stone-800">+{pdfFile.bleed_mm} mm</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {signedUrls[pdfFile.id] ? (
                    <a
                      href={signedUrls[pdfFile.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Print PDF</span>
                    </a>
                  ) : (
                    <span className="text-stone-400 text-xs block text-center">URL Expired. Refresh page.</span>
                  )}
                </div>
              </div>
            )}

            {/* 2. High-Res 300 DPI PNG Card */}
            {pngFile && (
              <div className="p-5 rounded-xl border border-stone-200 bg-[#FAF8F5] space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-blue-800 border border-blue-200">
                      Raster 300 DPI
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Ready
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-stone-900 text-sm truncate" title={pngFile.file_name}>
                      {pngFile.file_name}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {Math.round((pngFile.file_size_bytes || 0) / 1024)} KB  •  Sharp Lanczos3 Raster
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-600 space-y-1 p-2.5 bg-white rounded border border-stone-200">
                    <div className="flex justify-between">
                      <span className="text-stone-400">Resolution:</span>
                      <span className="font-mono font-bold text-stone-800">300 DPI</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Contour Cutline:</span>
                      <span className="font-mono text-purple-700 font-bold">Magenta 100%</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {signedUrls[pngFile.id] ? (
                    <a
                      href={signedUrls[pngFile.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download 300 DPI PNG</span>
                    </a>
                  ) : (
                    <span className="text-stone-400 text-xs block text-center">URL Expired. Refresh page.</span>
                  )}
                </div>
              </div>
            )}

            {/* 3. Variable-Data CSV Card (if present) */}
            {csvFile ? (
              <div className="p-5 rounded-xl border border-stone-200 bg-[#FAF8F5] space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Variable Data CSV
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Clean
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-stone-900 text-sm truncate" title={csvFile.file_name}>
                      {csvFile.file_name}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {variableDataJob?.valid_row_count || 0} valid competitor/ticket records
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-600 space-y-1 p-2.5 bg-white rounded border border-stone-200">
                    <div className="flex justify-between">
                      <span className="text-stone-400">Total Rows:</span>
                      <span className="font-mono font-bold text-stone-800">{variableDataJob?.total_records || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Invalid / Discarded:</span>
                      <span className="font-mono text-stone-500">{variableDataJob?.invalid_row_count || 0}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {signedUrls[csvFile.id] ? (
                    <a
                      href={signedUrls[csvFile.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Merged CSV</span>
                    </a>
                  ) : (
                    <span className="text-stone-400 text-xs block text-center">URL Expired.</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-dashed border-stone-200 bg-stone-50 flex flex-col justify-center items-center text-center text-stone-400 space-y-2">
                <FileText className="w-6 h-6 text-stone-300" />
                <div className="font-bold text-stone-700">Static Artwork Product</div>
                <p className="text-[11px]">
                  This line item has no variable-data CSV personalization requirements.
                </p>
              </div>
            )}
          </div>
        )}

        {/* HISTORICAL / SUPERSEDED GENERATION RUNS */}
        {supersededFiles.length > 0 && (
          <div className="pt-4 border-t border-stone-100 space-y-3">
            <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
              Previous Generation Versions (Superseded)
            </div>
            <div className="divide-y divide-stone-100 text-xs">
              {supersededFiles.map((sf) => (
                <div key={sf.id} className="py-2 flex items-center justify-between text-stone-500">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.2 rounded bg-stone-100 text-[10px] font-mono">
                      v{sf.generation_version}
                    </span>
                    <span className="font-mono text-stone-700">{sf.file_name}</span>
                    <span className="text-[10px] text-stone-400">({sf.file_type})</span>
                  </div>
                  <span className="text-[10px]">{formatDate(sf.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* JOB AUDIT EVENT TIMELINE */}
      {events && events.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Clock className="w-4 h-4 text-stone-700" />
            <h3 className="font-bold uppercase tracking-wider text-stone-900">
              Order & Production Event History
            </h3>
          </div>

          <div className="divide-y divide-stone-100">
            {events.map((evt) => (
              <div key={evt.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700">
                    {evt.new_status}
                  </span>
                  <span className="text-stone-800">{evt.message}</span>
                </div>
                <span className="text-stone-400 text-[11px] font-mono shrink-0">
                  {formatDate(evt.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
