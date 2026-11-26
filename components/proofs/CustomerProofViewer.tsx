'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Info,
  Clock,
  FileText,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { approveProofAction, requestProofChangesAction } from '@/lib/proofs/actions';
import { CustomerProofView } from '@/types/proofs';
import { formatDate } from '@/lib/utils/format';

interface CustomerProofViewerProps {
  orderNumber: string;
  productName: string;
  orderItemId?: string;
  currentProof: CustomerProofView | null;
  versionHistory: CustomerProofView[];
}

export function CustomerProofViewer({
  orderNumber,
  productName,
  currentProof,
  versionHistory,
}: CustomerProofViewerProps) {
  const [selectedProof, setSelectedProof] = useState<CustomerProofView | null>(currentProof);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showChangesModal, setShowChangesModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  const activeProof = selectedProof || currentProof;
  const isLatestVersion = activeProof?.version_number === currentProof?.version_number;
  const isPdf = activeProof?.file_path?.toLowerCase().endsWith('.pdf');

  function handleZoom(delta: number) {
    setZoomLevel((prev) => Math.min(Math.max(0.5, prev + delta), 3.0));
  }

  function handleResetZoom() {
    setZoomLevel(1);
  }

  async function handleConfirmApproval() {
    if (!activeProof) return;
    setIsSubmitting(true);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);

    try {
      const res = await approveProofAction(activeProof.id, orderNumber);
      if (res.success) {
        setActionSuccessMessage(res.message);
        setShowApproveModal(false);
      } else {
        setActionErrorMessage(res.message || 'Failed to record approval.');
      }
    } catch (err: unknown) {
      setActionErrorMessage(err instanceof Error ? err.message : 'Error approving proof');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmitChanges(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProof) return;

    if (!feedbackText.trim() || feedbackText.trim().length < 5) {
      setFeedbackError('Please enter a descriptive correction request (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    setFeedbackError(null);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);

    try {
      const res = await requestProofChangesAction(activeProof.id, orderNumber, feedbackText);
      if (res.success) {
        setActionSuccessMessage(res.message);
        setShowChangesModal(false);
        setFeedbackText('');
      } else {
        setFeedbackError(res.message || 'Failed to submit feedback.');
      }
    } catch (err: unknown) {
      setFeedbackError(err instanceof Error ? err.message : 'Error requesting changes');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!activeProof) {
    return (
      <div className="bg-white rounded-lg border border-studio-border p-12 text-center font-mono">
        <FileText className="w-12 h-12 text-stone-300 mx-auto mb-3" />
        <h3 className="text-base font-bold text-studio-black">Artwork Proof In Preparation</h3>
        <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
          Our prepress studio is currently preparing your digital proof for <span className="font-bold text-studio-black">{productName}</span>.
          You will receive an alert once Version 1 is ready for your review.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Notification Toasts */}
      {actionSuccessMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-mono text-xs flex items-start gap-3 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold block uppercase">Approval Status Updated</span>
            <span>{actionSuccessMessage}</span>
          </div>
        </div>
      )}

      {actionErrorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg font-mono text-xs flex items-start gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold block uppercase">Action Failed</span>
            <span>{actionErrorMessage}</span>
          </div>
        </div>
      )}

      {/* Proof Header Banner */}
      <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm font-mono text-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded bg-stone-900 text-white font-bold">
              Version {activeProof.version_number}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded font-bold uppercase border ${
                activeProof.status === 'approved'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : activeProof.status === 'changes_requested'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : activeProof.status === 'superseded'
                  ? 'bg-stone-100 text-stone-500 border-stone-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {activeProof.status.replace('_', ' ')}
            </span>
            {!isLatestVersion && (
              <span className="text-stone-400 text-[11px]">
                (Viewing historical archive &bull; v{currentProof?.version_number} is latest)
              </span>
            )}
          </div>
          <p className="text-stone-500">
            Uploaded {formatDate(activeProof.created_at)} for <span className="font-bold text-studio-black">{productName}</span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          {activeProof.signed_url && (
            <a
              href={activeProof.signed_url}
              download
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-stone-100 border border-stone-200 text-studio-black hover:bg-stone-200 font-bold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download File</span>
            </a>
          )}

          {isLatestVersion && activeProof.status !== 'approved' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowChangesModal(true)}
                icon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
              >
                Request Changes
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowApproveModal(true)}
                icon={<CheckCircle2 className="w-4 h-4" />}
              >
                Approve Proof
              </Button>
            </>
          )}

          {activeProof.status === 'approved' && (
            <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Approved for Press</span>
            </div>
          )}
        </div>
      </div>

      {/* Customer Instructions if provided by Admin */}
      {activeProof.admin_instructions && (
        <div className="p-4 bg-sky-50 border border-sky-200 rounded-lg font-mono text-xs text-sky-950 flex items-start gap-3">
          <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block uppercase text-sky-800 mb-0.5">
              Prepress Studio Instructions
            </span>
            <p>{activeProof.admin_instructions}</p>
          </div>
        </div>
      )}

      {/* Interactive Preview Canvas / Container */}
      <div className="bg-white rounded-lg border border-studio-border overflow-hidden shadow-sm">
        {/* Preview Control Bar */}
        <div className="bg-[#FAF8F5] border-b border-studio-border px-4 py-2.5 flex items-center justify-between font-mono text-xs">
          <span className="text-stone-500 font-bold">
            Document View: {isPdf ? 'PDF Prepress Sheet' : 'Hi-Res Color Proof'}
          </span>

          {!isPdf && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleZoom(-0.25)}
                className="p-1.5 rounded hover:bg-stone-200 text-stone-700"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-bold text-[11px] text-stone-600">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoom(0.25)}
                className="p-1.5 rounded hover:bg-stone-200 text-stone-700"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="p-1.5 rounded hover:bg-stone-200 text-stone-700 ml-1"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Viewport */}
        <div className="p-4 min-h-[500px] flex items-center justify-center bg-[#F0EEE6] overflow-auto">
          {activeProof.signed_url ? (
            isPdf ? (
              <div className="w-full h-[650px] bg-white rounded border border-stone-300 overflow-hidden">
                <iframe
                  src={`${activeProof.signed_url}#toolbar=1&navpanes=0`}
                  title={`Proof Version ${activeProof.version_number}`}
                  className="w-full h-full border-none"
                />
              </div>
            ) : (
              <div
                style={{
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.15s ease-out',
                }}
                className="max-w-full"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeProof.signed_url}
                  alt={`Proof Version ${activeProof.version_number}`}
                  className="max-h-[600px] object-contain mx-auto shadow-md rounded bg-white"
                />
              </div>
            )
          ) : (
            <div className="text-center font-mono text-xs text-stone-400">
              Generating secure preview token...
            </div>
          )}
        </div>
      </div>

      {/* Version Revision History Switcher */}
      {versionHistory.length > 1 && (
        <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs">
          <h3 className="font-bold text-sm text-studio-black pb-3 border-b border-studio-border mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-studio-orange" />
            <span>Version Comparison & Revisions ({versionHistory.length})</span>
          </h3>

          <div className="space-y-3">
            {versionHistory.map((v) => {
              const isSelected = v.id === activeProof.id;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedProof(v)}
                  className={`p-3.5 rounded border cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#FAF8F5] border-studio-orange ring-1 ring-studio-orange'
                      : 'hover:bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-studio-black">Version {v.version_number}</span>
                    <span
                      className={`px-2 py-0.5 rounded uppercase font-bold text-[10px] border ${
                        v.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : v.status === 'changes_requested'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {v.status.replace('_', ' ')}
                    </span>
                    <span className="text-stone-400 text-[11px]">{formatDate(v.created_at)}</span>
                  </div>

                  {v.customer_feedback && (
                    <div className="text-stone-500 text-[11px] truncate max-w-sm">
                      Feedback: &ldquo;{v.customer_feedback}&rdquo;
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* APPROVE PROOF CONFIRMATION MODAL */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-studio-border max-w-lg w-full p-6 shadow-editorial font-mono text-xs space-y-4">
            <div className="flex items-start gap-3 text-studio-black">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-base">Approve Artwork for Press Production</h3>
                <p className="text-stone-500 mt-1">
                  You are approving <span className="font-bold text-studio-black">Version {activeProof.version_number}</span> for <span className="font-bold text-studio-black">{productName}</span>.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-stone-50 border border-stone-200 rounded text-stone-700 space-y-1.5 leading-relaxed">
              <p className="font-bold text-studio-black">Pre-Press Agreement:</p>
              <p>&bull; I have thoroughly reviewed spelling, typography, phone numbers, and addresses.</p>
              <p>&bull; I have inspected cut line margins, bleed areas, and color separations.</p>
              <p>&bull; I understand that once approved, the order advances directly to automated imposition and manufacturing.</p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowApproveModal(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmApproval}
                disabled={isSubmitting}
                icon={isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              >
                {isSubmitting ? 'Recording Approval...' : 'Confirm & Authorize Production'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* REQUEST CHANGES MODAL */}
      {showChangesModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-studio-border max-w-lg w-full p-6 shadow-editorial font-mono text-xs space-y-4">
            <div className="flex items-start gap-3 text-studio-black">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-base">Request Artwork Corrections</h3>
                <p className="text-stone-500 mt-1">
                  Please describe what modifications our prepress studio should make to <span className="font-bold text-studio-black">Version {activeProof.version_number}</span>.
                </p>
              </div>
            </div>

            {feedbackError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded">
                {feedbackError}
              </div>
            )}

            <form onSubmit={handleSubmitChanges} className="space-y-4">
              <div>
                <label className="block font-bold text-studio-black mb-1.5 uppercase">
                  Correction Instructions (Required)
                </label>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="e.g. Correct telephone typo in footer, shift hero logo 3mm to the left, adjust background saturation..."
                  rows={4}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange placeholder:text-stone-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setShowChangesModal(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  disabled={isSubmitting}
                  icon={isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                >
                  {isSubmitting ? 'Submitting Request...' : 'Send Correction Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
