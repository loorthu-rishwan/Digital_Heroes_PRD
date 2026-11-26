'use client';

import React, { useState } from 'react';
import { toggleProductActiveAction } from '@/lib/admin/product-actions';
import { Loader2 } from 'lucide-react';

interface ProductActiveToggleProps {
  productId: string;
  isActive: boolean;
  productName: string;
}

export function ProductActiveToggle({ productId, isActive, productName }: ProductActiveToggleProps) {
  const [active, setActive] = useState(isActive);
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    const nextState = !active;
    try {
      const res = await toggleProductActiveAction(productId, nextState);
      if (res.success) {
        setActive(nextState);
      } else {
        alert(`Error: ${res.message}`);
      }
    } catch {
      alert('Failed to toggle product status');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      title={active ? `Deactivate ${productName}` : `Activate ${productName}`}
      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors inline-flex items-center gap-1 ${
        active
          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
          : 'bg-stone-100 text-stone-500 border border-stone-200 hover:bg-stone-200'
      }`}
    >
      {loading && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
      <span>{active ? 'Active' : 'Archived'}</span>
    </button>
  );
}
