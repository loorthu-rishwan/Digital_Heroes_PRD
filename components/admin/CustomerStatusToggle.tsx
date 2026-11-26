'use client';

import React, { useState } from 'react';
import { UserCheck, UserX, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { toggleCustomerActiveStatusAction } from '@/lib/admin/customer-actions';

interface CustomerStatusToggleProps {
  customerId: string;
  isActive: boolean;
  customerName: string;
}

export function CustomerStatusToggle({ customerId, isActive, customerName }: CustomerStatusToggleProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleToggle() {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await toggleCustomerActiveStatusAction(customerId, !isActive, reason);
      if (res.success) {
        setSuccess(res.message);
        setModalOpen(false);
        setReason('');
      } else {
        setError(res.message || 'Action failed.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error toggling account status');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 font-mono text-xs">
      {error && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-start gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <Button
        variant={isActive ? 'outline' : 'primary'}
        size="sm"
        onClick={() => setModalOpen(true)}
        disabled={loading}
        icon={isActive ? <UserX className="w-3.5 h-3.5 text-rose-600" /> : <UserCheck className="w-3.5 h-3.5" />}
      >
        {isActive ? 'Deactivate Customer Account' : 'Reactivate Customer Account'}
      </Button>

      {/* Confirmation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-studio-border max-w-md w-full p-6 shadow-editorial space-y-4">
            <h3 className="font-bold text-base text-studio-black">
              {isActive ? 'Deactivate Customer Account' : 'Reactivate Customer Account'}
            </h3>
            <p className="text-stone-600 text-xs">
              {isActive
                ? `Are you sure you want to suspend "${customerName}"? Suspended accounts cannot place new orders or configure products.`
                : `Reinstate "${customerName}" to allow active ordering and account access?`}
            </p>

            {isActive && (
              <div>
                <label className="block font-bold text-studio-black mb-1 uppercase text-[10px]">
                  Reason for Deactivation (Optional)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Requested by customer, suspected fraudulent checkout..."
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleToggle}
                disabled={loading}
                icon={loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
              >
                {loading ? 'Updating...' : isActive ? 'Confirm Deactivation' : 'Confirm Reactivation'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
