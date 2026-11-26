'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Loader2 } from 'lucide-react';
import { createProductionJobAction } from '@/lib/production/eligibility';

interface CreateJobButtonProps {
  orderId: string;
  orderItemId: string;
  orderNumber?: string;
  className?: string;
  label?: string;
}

export function CreateJobButton({
  orderId,
  orderItemId,
  className = '',
  label = 'Initialize Job',
}: CreateJobButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateJob() {
    setLoading(true);
    setError(null);

    try {
      const res = await createProductionJobAction(orderId, orderItemId);
      if (res.success && res.jobId) {
        router.push(`/admin/production/jobs/${res.jobId}`);
      } else {
        setError(res.message || 'Failed to initialize production job.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col gap-1 font-mono text-xs">
      <button
        onClick={handleCreateJob}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold uppercase tracking-wider bg-studio-orange text-white hover:bg-studio-orange/90 transition-colors disabled:opacity-50 shadow-xs ${className}`}
      >
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
        <span>{loading ? 'Queueing...' : label}</span>
      </button>

      {error && (
        <span className="text-[10px] text-red-600 max-w-xs leading-tight">
          {error}
        </span>
      )}
    </div>
  );
}
