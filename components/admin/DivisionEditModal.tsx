'use client';

import React, { useState } from 'react';
import { Edit, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { updateDivisionAction } from '@/lib/admin/product-actions';

interface DivisionEditModalProps {
  division: {
    id: string;
    name: string;
    slug: string;
    description: string;
    display_order: number;
    is_active: boolean;
  };
}

export function DivisionEditModal({ division }: DivisionEditModalProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(division.name);
  const [description, setDescription] = useState(division.description);
  const [displayOrder, setDisplayOrder] = useState(division.display_order.toString());
  const [isActive, setIsActive] = useState(division.is_active);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.set('divisionId', division.id);
      formData.set('name', name);
      formData.set('description', description);
      formData.set('displayOrder', displayOrder);
      formData.set('isActive', String(isActive));

      const res = await updateDivisionAction(formData);

      if (res.success) {
        setSuccess(res.message);
        setTimeout(() => setOpen(false), 800);
      } else {
        setError(res.message || 'Update failed.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error updating division');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        icon={<Edit className="w-3 h-3" />}
      >
        Edit Division
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-studio-border max-w-lg w-full p-6 shadow-editorial font-mono text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-studio-border">
              <h3 className="font-bold text-sm text-studio-black uppercase">
                Edit Division: {division.name}
              </h3>
              <span className="text-[10px] text-stone-400">Slug: {division.slug}</span>
            </div>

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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-bold text-studio-black mb-1 uppercase text-[10px]">
                  Division Title *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
                />
              </div>

              <div>
                <label className="block font-bold text-studio-black mb-1 uppercase text-[10px]">
                  Display Ordering Rank (1 = First)
                </label>
                <input
                  type="number"
                  required
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  disabled={loading}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
                />
              </div>

              <div>
                <label className="block font-bold text-studio-black mb-1 uppercase text-[10px]">
                  Division Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-studio-black uppercase">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    disabled={loading}
                    className="w-4 h-4 text-studio-orange rounded border-stone-300 focus:ring-studio-orange"
                  />
                  <span>Active in Storefront Navigation</span>
                </label>
              </div>

              <div className="pt-3 border-t border-studio-border flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={loading}
                  icon={loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
