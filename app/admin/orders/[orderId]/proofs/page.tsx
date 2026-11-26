import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import {
  ArrowLeft,
  AlertTriangle,
  Clock,
  Download,
  Eye,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/server';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { AdminProofUploadForm } from '@/components/admin/AdminProofUploadForm';
import { getProofVersionHistory, prepareAdminProofView, isOrderProofApproved } from '@/lib/proofs/server';
import { formatDimension, formatDate } from '@/lib/utils/format';
import { AdminProofView } from '@/types/proofs';

interface AdminOrderProofsPageProps {
  params: Promise<{ orderId: string }>;
}

export async function generateMetadata({ params }: AdminOrderProofsPageProps): Promise<Metadata> {
  const { orderId } = await params;
  return {
    title: `Proof Management (${orderId.slice(0, 8)}) | Digital Heroes Admin`,
    description: 'Manage versioned artwork proofs, review pre-press separations, and verify customer approvals.',
  };
}

export const dynamic = 'force-dynamic';

export default async function AdminOrderProofsPage({ params }: AdminOrderProofsPageProps) {
  const { orderId } = await params;
  await requireAdmin(`/admin/orders/${orderId}/proofs`);

  const admin = createAdminClient();

  // 1. Fetch Order and Line Items
  const { data: rawOrder, error } = await admin
    .from('orders')
    .select(`
      id,
      order_number,
      user_id,
      status,
      payment_status,
      total,
      subtotal,
      tax,
      created_at,
      customer_notes,
      shipping_address,
      profiles:user_id(full_name, email, company_name),
      order_items (
        id,
        product_id,
        design_id,
        quantity,
        unit_price,
        line_total,
        configuration,
        created_at,
        designs:design_id(name, preview_url)
      )
    `)
    .eq('id', orderId)
    .maybeSingle();

  if (error || !rawOrder) {
    notFound();
  }

  const order = rawOrder as unknown as {
    id: string;
    order_number: string;
    user_id: string;
    status: string;
    payment_status: string;
    total: number | string;
    subtotal: number | string;
    tax: number | string;
    created_at: string;
    customer_notes?: string | null;
    shipping_address?: Record<string, unknown> | null;
    profiles?: { full_name?: string; email?: string; company_name?: string } | null;
    order_items?: Array<{
      id: string;
      product_id: string;
      design_id: string | null;
      quantity: number;
      unit_price: number | string;
      line_total: number | string;
      configuration: Record<string, unknown>;
      created_at: string;
      designs: { name: string; preview_url: string | null } | null;
    }>;
  };

  const customerProfile = order.profiles || null;
  const orderItems = order.order_items || [];

  // 2. Fetch proof version histories for each item
  const itemProofHistories: Record<string, AdminProofView[]> = {};
  const uploadFormItems: Array<{ id: string; productName: string; latestVersion?: number; status?: string }> = [];

  for (const item of orderItems) {
    const rawHistory = await getProofVersionHistory(item.id);
    const enrichedHistory: AdminProofView[] = [];

    for (const proof of rawHistory) {
      const view = await prepareAdminProofView(proof);
      enrichedHistory.push(view);
    }

    itemProofHistories[item.id] = enrichedHistory;

    const cfg = item.configuration || {};
    const productName = (cfg.productName as string) || 'Print Item';
    const latest = enrichedHistory[0];

    uploadFormItems.push({
      id: item.id,
      productName,
      latestVersion: latest?.version_number,
      status: latest?.status,
    });
  }

  // 3. Evaluate Production Gate
  const productionGate = await isOrderProofApproved(orderId);

  return (
    <div className="py-10 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-studio-gray hover:text-studio-black uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Master Orders</span>
          </Link>

          <span className="font-mono text-xs text-stone-500">
            Internal Order ID: <code className="text-studio-black font-bold">{orderId}</code>
          </span>
        </div>

        {/* Section Heading */}
        <SectionHeading
          eyebrow="PRE-PRESS // PROOF MANAGEMENT"
          title={`Artwork Proofing: ${order.order_number}`}
          description={`Customer: ${customerProfile?.full_name || 'Customer'} (${customerProfile?.email || 'N/A'}) &bull; Created ${formatDate(order.created_at)}`}
          align="split"
          action={
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded font-mono text-xs font-bold uppercase tracking-wider border ${
                  order.payment_status === 'paid'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                Payment: {order.payment_status}
              </span>
              <span className="px-3 py-1 rounded font-mono text-xs font-bold uppercase tracking-wider bg-stone-900 text-white">
                Stage: {order.status}
              </span>
            </div>
          }
        />

        {/* Production Readiness Gate Banner */}
        <div
          className={`mb-8 p-5 rounded-lg border font-mono text-xs ${
            productionGate.canProceedToProduction
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-stone-50 border-stone-300 text-stone-800'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {productionGate.canProceedToProduction ? (
                <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="font-bold text-sm uppercase">
                  Production Approval Gate:{' '}
                  {productionGate.canProceedToProduction ? 'RELEASED TO PRESS' : 'HELD IN PRE-PRESS'}
                </h3>
                <p className="mt-1 text-stone-600">
                  {productionGate.canProceedToProduction
                    ? 'All required print items have current customer approval AND payment is confirmed. Eligible for automated RIP separation.'
                    : `Approval progress: ${productionGate.approvedItems}/${productionGate.totalItems} items approved. ${
                        productionGate.unpaid ? 'Order payment is currently UNPAID. ' : ''
                      }Cannot advance to production queue until all conditions are satisfied.`}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-bold text-sm">
                Approved: {productionGate.approvedItems} / {productionGate.totalItems} Items
              </div>
              <div className="text-[11px] text-stone-500">
                {productionGate.unpaid ? 'Requires Payment Confirmation' : 'Payment Verified'}
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Grid: Upload Form & Line Items Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-8">
          {/* LEFT: Upload Form */}
          <div className="lg:col-span-5">
            <AdminProofUploadForm orderId={orderId} orderItems={uploadFormItems} />
          </div>

          {/* RIGHT: Ordered Print Items & Configuration */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
              <h2 className="text-base font-bold text-studio-black pb-3 border-b border-studio-border mb-4 flex items-center gap-2">
                <Printer className="w-5 h-5 text-studio-orange" />
                <span>Print Items to Proof ({orderItems.length})</span>
              </h2>

              <div className="divide-y divide-stone-100">
                {orderItems.map((item) => {
                  const cfg = item.configuration || {};
                  const productName = (cfg.productName as string) || 'Custom Print Job';
                  const widthMm = Number(cfg.widthMm) || 0;
                  const heightMm = Number(cfg.heightMm) || 0;
                  const designPreviewUrl = (cfg.designPreviewUrl as string) || item.designs?.preview_url;
                  const designName = (cfg.designName as string) || item.designs?.name;
                  const history = itemProofHistories[item.id] || [];
                  const latestProof = history[0];

                  return (
                    <div key={item.id} className="py-4 space-y-3 font-mono text-xs">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="w-14 h-14 rounded bg-[#FAF8F5] border border-studio-border shrink-0 flex items-center justify-center overflow-hidden">
                            {designPreviewUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={designPreviewUrl}
                                alt={productName}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <Printer className="w-6 h-6 text-stone-300" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-bold text-sm text-studio-black">{productName}</h3>
                            <div className="text-stone-500 mt-0.5 space-y-0.5 text-[11px]">
                              <div>
                                Format: {formatDimension(widthMm, heightMm)} &bull; Quantity: {item.quantity.toLocaleString()} pcs
                              </div>
                              {designName && (
                                <div className="text-studio-orange font-bold">
                                  Customer Artwork: {designName}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          {latestProof ? (
                            <span
                              className={`inline-block px-2.5 py-1 rounded font-bold uppercase text-[10px] border ${
                                latestProof.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : latestProof.status === 'changes_requested'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              Proof v{latestProof.version_number}: {latestProof.status.replace('_', ' ')}
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-stone-100 text-stone-500 text-[10px] uppercase font-bold">
                              No Proof Uploaded
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Full Version Audit History by Line Item */}
        <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
          <h2 className="text-base font-bold text-studio-black pb-3 border-b border-studio-border mb-6 flex items-center gap-2">
            <Clock className="w-5 h-5 text-studio-orange" />
            <span>Artwork Proof Version History & Audit Trail</span>
          </h2>

          <div className="space-y-8 font-mono text-xs">
            {orderItems.map((item) => {
              const cfg = item.configuration || {};
              const productName = (cfg.productName as string) || 'Print Job';
              const history = itemProofHistories[item.id] || [];

              return (
                <div key={item.id} className="border border-stone-200 rounded-lg p-5 bg-[#FAF8F5]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200 mb-4">
                    <div className="font-bold text-sm text-studio-black flex items-center gap-2">
                      <FileText className="w-4 h-4 text-studio-orange" />
                      <span>{productName}</span>
                    </div>
                    <span className="text-stone-500 text-[11px]">
                      {history.length} {history.length === 1 ? 'version' : 'versions'} archived
                    </span>
                  </div>

                  {history.length === 0 ? (
                    <div className="text-stone-400 py-4 text-center italic">
                      No proofs uploaded yet for this item. Use the upload panel above to publish Version 1.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {history.map((proof, idx) => {
                        const isLatest = idx === 0;

                        return (
                          <div
                            key={proof.id}
                            className={`p-4 rounded-md border ${
                              isLatest
                                ? 'bg-white border-studio-border shadow-xs'
                                : 'bg-stone-50 border-stone-200 opacity-90'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
                              <div className="flex items-center gap-3">
                                <span className="px-2.5 py-1 rounded bg-stone-900 text-white font-bold text-xs">
                                  v{proof.version_number}
                                </span>
                                {isLatest && (
                                  <span className="px-2 py-0.5 rounded bg-studio-orange/10 text-studio-orange font-bold text-[10px] uppercase">
                                    Current Active Version
                                  </span>
                                )}
                                <span
                                  className={`px-2.5 py-0.5 rounded font-bold uppercase text-[10px] border ${
                                    proof.status === 'approved'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : proof.status === 'changes_requested'
                                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                                      : proof.status === 'superseded'
                                      ? 'bg-stone-100 text-stone-500 border-stone-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {proof.status.replace('_', ' ')}
                                </span>
                              </div>

                              <div className="text-stone-400 text-[11px]">
                                Uploaded {formatDate(proof.created_at)}
                              </div>
                            </div>

                            {/* Details Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 text-stone-600">
                              {/* Customer Feedback if Changes Requested */}
                              {proof.customer_feedback && (
                                <div className="p-3 rounded bg-rose-50 border border-rose-200 text-rose-900 col-span-full">
                                  <span className="font-bold block mb-1 uppercase text-[11px] flex items-center gap-1.5 text-rose-700">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    <span>Customer Correction Feedback</span>
                                  </span>
                                  <p>{proof.customer_feedback}</p>
                                </div>
                              )}

                              {/* Customer Instructions */}
                              {proof.admin_instructions && (
                                <div className="p-2.5 rounded bg-sky-50/70 border border-sky-200 text-sky-950">
                                  <span className="font-bold block mb-1 uppercase text-[10px] text-sky-800">
                                    Customer-Facing Instructions:
                                  </span>
                                  <p>{proof.admin_instructions}</p>
                                </div>
                              )}

                              {/* Internal Studio Notes (Isolated to Admin) */}
                              {proof.internal_notes && (
                                <div className="p-2.5 rounded bg-stone-100 border border-stone-300 text-stone-800">
                                  <span className="font-bold mb-1 uppercase text-[10px] text-stone-600 flex items-center gap-1">
                                    <Lock className="w-3 h-3" />
                                    <span>Internal Prepress Notes (Staff Only):</span>
                                  </span>
                                  <p>{proof.internal_notes}</p>
                                </div>
                              )}
                            </div>

                            {/* Actions Row */}
                            <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px]">
                              <span className="text-stone-400">
                                Storage path: <code className="text-stone-600">{proof.file_path}</code>
                              </span>

                              {proof.signed_url && (
                                <div className="flex items-center gap-3">
                                  <a
                                    href={proof.signed_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-studio-orange font-bold hover:underline"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Inspect Proof Document</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                  <a
                                    href={proof.signed_url}
                                    download
                                    className="inline-flex items-center gap-1 text-stone-700 font-bold hover:underline"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download</span>
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </div>
  );
}
