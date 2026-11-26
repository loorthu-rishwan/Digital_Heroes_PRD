'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import { prepareReorderAction } from '@/lib/reorder/actions';
import { addItemToCart } from '@/lib/cart/storage';

export interface ReorderItemInput {
  id?: string;
  product_id?: string;
  design_id?: string | null;
  quantity?: number;
  unit_price?: number | string;
  line_total?: number | string;
  configuration?: Record<string, unknown>;
  [key: string]: unknown;
}

interface ReorderButtonProps {
  orderNumber: string;
  orderItems: ReorderItemInput[];
  variant?: 'primary' | 'outline' | 'compact';
}

export function ReorderButton({
  orderNumber,
  orderItems,
  variant = 'outline',
}: ReorderButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleReorder = async () => {
    setIsLoading(true);

    try {
      const result = await prepareReorderAction(orderItems);

      if (!result.success || result.eligibleItems.length === 0) {
        alert(result.error || 'No items in this order could be reordered with current specifications.');
        setIsLoading(false);
        return;
      }

      // Add eligible items to cart using Phase 6 storage helper
      for (const item of result.eligibleItems) {
        addItemToCart(item);
      }

      // If some items were skipped (e.g. retired material or changed spec limits)
      if (result.skippedItems.length > 0) {
        const skippedNames = result.skippedItems
          .map((s) => `• ${s.productName}: ${s.reason}`)
          .join('\n');
        alert(
          `Some items from order ${orderNumber} could not be automatically reordered:\n\n${skippedNames}\n\nEligible items have been added to your shopping cart.`
        );
      }

      // Route customer to cart to review current live pricing before checkout
      router.push('/cart');
    } catch (err) {
      console.error('Failed to reorder:', err);
      alert('Unable to process reorder at this time. Please try again.');
      setIsLoading(false);
    }
  };

  const buttonClasses =
    variant === 'primary'
      ? 'px-4 py-2 rounded bg-studio-orange text-white hover:bg-[#E04812] font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm'
      : variant === 'compact'
      ? 'p-1.5 rounded border border-studio-border hover:bg-stone-100 text-stone-700 font-mono text-xs inline-flex items-center gap-1 transition-colors'
      : 'px-3 py-1.5 rounded border border-studio-border bg-white hover:bg-stone-50 text-stone-700 hover:text-studio-black font-mono text-xs font-semibold inline-flex items-center gap-1.5 transition-colors';

  return (
    <button
      type="button"
      onClick={handleReorder}
      disabled={isLoading}
      className={`${buttonClasses} ${isLoading ? 'opacity-60 cursor-wait' : ''}`}
      title="Add items from this order to your shopping cart with current live pricing"
    >
      <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
      <span>{isLoading ? 'Checking specs...' : 'Reorder'}</span>
    </button>
  );
}
