'use client';

import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { updateOrderStatusAction, ALLOWED_STATUS_TRANSITIONS } from '@/lib/admin/order-actions';
import { OrderStatus } from '@/types/database';

interface OrderStatusUpdaterProps {
  orderId: string;
  currentStatus: OrderStatus;
  paymentStatus: string;
}

export function OrderStatusUpdater({ orderId, currentStatus, paymentStatus }: OrderStatusUpdaterProps) {
  const allowedTransitions = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | ''>('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  async function handleExecuteTransition() {
    if (!selectedStatus) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await updateOrderStatusAction(orderId, selectedStatus, notes);
      if (res.success) {
        setSuccess(res.message);
        setSelectedStatus('');
        setNotes('');
        setConfirmModalOpen(false);
      } else {
        setError(res.message || 'Status transition failed.');
        setConfirmModalOpen(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
      setConfirmModalOpen(false);
    } finally {
      setLoading(false);
    }
  }

  if (allowedTransitions.length === 0) {
    return (
      <div className="bg-stone-50 border border-stone-200 rounded p-4 font-mono text-xs text-stone-500">
        Order is in terminal status: <strong className="text-studio-black uppercase">{currentStatus}</strong>. No further transitions allowed.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm font-mono text-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-studio-border">
        <h3 className="font-bold text-sm text-studio-black flex items-center gap-2 uppercase">
          <RefreshCw className="w-4 h-4 text-studio-orange" />
          <span>Order Lifecycle Management</span>
        </h3>
        <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-bold uppercase text-[10px]">
          Current: {currentStatus}
        </span>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block font-bold text-studio-black mb-1 uppercase">
            Target Allowed Transition
          </label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
            disabled={loading}
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          >
            <option value="">-- Select valid target state --</option>
            {allowedTransitions.map((status) => (
              <option key={status} value={status}>
                Advance to: {status.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-studio-black mb-1 uppercase">
            Audit Log Notes (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={loading}
            placeholder="e.g. Prepress check cleared, files authorized for Press 02"
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange placeholder:text-stone-400"
          />
        </div>

        <div className="pt-1 flex justify-end">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setConfirmModalOpen(true)}
            disabled={!selectedStatus || loading}
            icon={loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
          >
            {loading ? 'Processing...' : 'Apply Status Change'}
          </Button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModalOpen && selectedStatus && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-studio-border max-w-md w-full p-6 shadow-editorial space-y-4">
            <h4 className="font-bold text-base text-studio-black">
              Confirm Status Transition
            </h4>
            <p className="text-stone-600">
              Are you sure you want to transition this order from{' '}
              <strong className="text-studio-black uppercase">{currentStatus}</strong> to{' '}
              <strong className="text-studio-orange uppercase">{selectedStatus}</strong>?
            </p>

            {selectedStatus === 'production' && paymentStatus !== 'paid' && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded text-[11px]">
                <strong>Warning:</strong> Order payment is currently <em>{paymentStatus}</em>. Unpaid orders cannot advance to production.
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmModalOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteTransition}
                disabled={loading}
                icon={loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {loading ? 'Updating...' : 'Confirm Transition'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
