'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  Printer,
} from 'lucide-react';
import { ProductionJobStatus } from '@/types/production';
import { executeProductionJob, updateProductionJobStatusAction } from '@/lib/production/jobs';

interface ProductionJobActionsProps {
  jobId: string;
  jobNumber?: string;
  currentStatus: ProductionJobStatus;
  hasFiles: boolean;
}

export function ProductionJobActions({
  jobId,
  currentStatus,
  hasFiles,
}: ProductionJobActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setActionMessage(null);
    try {
      const res = await executeProductionJob(jobId);
      if (res.success) {
        setActionMessage({
          type: 'success',
          text: `Print files successfully generated (v${res.version}). Ready for press.`,
        });
        router.refresh();
      } else {
        setActionMessage({
          type: 'error',
          text: res.message || 'File generation failed.',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setActionMessage({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(newStatus: ProductionJobStatus) {
    if (newStatus === 'cancelled' && !confirm('Are you sure you want to cancel this production job?')) {
      return;
    }

    setLoading(true);
    setActionMessage(null);
    try {
      const res = await updateProductionJobStatusAction(jobId, newStatus);
      if (res.success) {
        setActionMessage({
          type: 'success',
          text: `Job status updated to ${newStatus}.`,
        });
        router.refresh();
      } else {
        setActionMessage({
          type: 'error',
          text: res.message || 'Failed to update job status.',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setActionMessage({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 font-mono text-xs">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* 1. File Generation / Re-run Button */}
        <button
          onClick={handleGenerate}
          disabled={loading || currentStatus === 'completed' || currentStatus === 'cancelled'}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold uppercase tracking-wider transition-colors ${
            hasFiles
              ? 'bg-stone-800 text-stone-200 hover:bg-stone-700'
              : 'bg-studio-orange text-white hover:bg-studio-orange/90 shadow-xs'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : hasFiles ? (
            <RotateCcw className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          <span>{hasFiles ? 'Re-Generate Print Files' : 'Generate Production Files'}</span>
        </button>

        {/* 2. Mark In Production (only when Ready) */}
        {currentStatus === 'ready' && (
          <button
            onClick={() => handleStatusChange('in_production')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold uppercase tracking-wider bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Send to Press / In Production</span>
          </button>
        )}

        {/* 3. Mark Completed (only when In Production) */}
        {currentStatus === 'in_production' && (
          <button
            onClick={() => handleStatusChange('completed')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Mark Press Completed</span>
          </button>
        )}

        {/* 4. Cancel Job (pre-terminal) */}
        {currentStatus !== 'completed' && currentStatus !== 'cancelled' && (
          <button
            onClick={() => handleStatusChange('cancelled')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-bold uppercase tracking-wider bg-stone-100 text-stone-600 hover:bg-red-50 hover:text-red-700 border border-stone-200 transition-colors disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {actionMessage && (
        <div
          className={`p-2.5 rounded border text-[11px] flex items-start gap-2 ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {actionMessage.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{actionMessage.text}</span>
        </div>
      )}
    </div>
  );
}
