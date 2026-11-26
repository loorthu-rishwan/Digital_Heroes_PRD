'use client';

import React from 'react';
import Link from 'next/link';
import {
  Trash2,
  Sliders,
  Palette,
  Minus,
  Plus,
  Clock,
  FileImage,
} from 'lucide-react';
import { CartItem } from '@/types/orders';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatDimension } from '@/lib/utils/format';

interface CartItemCardProps {
  item: CartItem;
  onUpdateQuantity: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
}

export function CartItemCard({ item, onUpdateQuantity, onRemove }: CartItemCardProps) {
  // Construct URLs for editing configuration or design
  const configParams = new URLSearchParams({
    width: item.widthMm.toString(),
    height: item.heightMm.toString(),
    qty: item.quantity.toString(),
    options: JSON.stringify(item.selectedChoices || {}),
    addons: (item.selectedAddOns || []).join(','),
  });

  const designParams = new URLSearchParams({
    width: item.widthMm.toString(),
    height: item.heightMm.toString(),
    qty: item.quantity.toString(),
    options: JSON.stringify(item.selectedChoices || {}),
    addons: (item.selectedAddOns || []).join(','),
    designId: item.designId || '',
    name: item.designName || '',
  });

  const handleQtyChange = (delta: number) => {
    const newQty = Math.max(1, item.quantity + delta);
    onUpdateQuantity(item.id, newQty);
  };

  return (
    <div className="bg-white rounded-md border border-studio-border p-5 sm:p-6 shadow-sm hover:border-stone-400 transition-all">
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        {/* Item Thumbnail / Design Preview */}
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded border border-studio-border bg-[#F5F3ED] flex items-center justify-center shrink-0 overflow-hidden relative">
          {item.designPreviewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.designPreviewUrl}
              alt={item.productName}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <div className="text-center p-2">
              <FileImage className="w-7 h-7 text-studio-orange mx-auto mb-1" />
              <span className="font-mono text-[9px] uppercase font-bold text-stone-500 block leading-tight">
                {formatDimension(item.widthMm, item.heightMm)}
              </span>
            </div>
          )}
        </div>

        {/* Item Details */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="default" size="sm">
                {item.divisionName || item.divisionSlug}
              </Badge>
              {item.designName && (
                <span className="font-mono text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Artwork: {item.designName}
                </span>
              )}
            </div>

            {/* Remove Button */}
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="text-stone-400 hover:text-rose-600 transition-colors p-1"
              title="Remove item from cart"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-studio-black truncate">
            {item.productName}
          </h3>

          <div className="font-mono text-xs text-studio-gray mt-1 flex flex-wrap gap-x-3 gap-y-1">
            <span>
              SPEC: <strong className="text-stone-800">{formatDimension(item.widthMm, item.heightMm)}</strong>
            </span>
            {item.leadTimeDays && (
              <span className="flex items-center gap-1 text-stone-500">
                <Clock className="w-3 h-3 text-studio-orange" />
                {item.leadTimeDays} Days Dispatch
              </span>
            )}
          </div>

          {/* Option Choices List */}
          {item.selectedChoices && Object.keys(item.selectedChoices).length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[11px]">
              {Object.entries(item.selectedChoices).map(([k, v]) => (
                <span
                  key={k}
                  className="bg-stone-50 border border-stone-200 px-2 py-0.5 rounded text-stone-700"
                >
                  {v}
                </span>
              ))}
              {item.selectedAddOns?.map((addon) => (
                <span
                  key={addon}
                  className="bg-orange-50 border border-orange-200 text-studio-orange px-2 py-0.5 rounded font-bold"
                >
                  +{addon}
                </span>
              ))}
            </div>
          )}

          {/* Bottom Bar: Quantity Controls & Financials */}
          <div className="mt-5 pt-4 border-t border-studio-border flex flex-wrap items-center justify-between gap-4">
            {/* Quantity Stepper */}
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-stone-500">QUANTITY:</span>
              <div className="flex items-center border border-stone-200 rounded bg-stone-50">
                <button
                  type="button"
                  onClick={() => handleQtyChange(-25)}
                  disabled={item.quantity <= 1}
                  className="p-1.5 text-stone-600 hover:text-studio-black disabled:text-stone-300"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => onUpdateQuantity(item.id, Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-16 text-center font-mono text-xs font-bold bg-transparent text-studio-black focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleQtyChange(25)}
                  className="p-1.5 text-stone-600 hover:text-studio-black"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="text-right font-mono">
              <div className="flex items-baseline justify-end gap-2">
                {item.volumeDiscountPercentage > 0 && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                    -{item.volumeDiscountPercentage}%
                  </span>
                )}
                <span className="text-lg font-black text-studio-black">
                  {formatCurrency(item.totalWithVat)}
                </span>
              </div>
              <div className="text-[11px] text-stone-400">
                {formatCurrency(item.unitPrice)}/unit • inc. 20% VAT
              </div>
            </div>
          </div>

          {/* Edit Links */}
          <div className="mt-3 pt-2 flex items-center gap-4 text-xs font-mono text-stone-500">
            <Link
              href={`/products/${item.productSlug}/configure?${configParams.toString()}`}
              className="hover:text-studio-black flex items-center gap-1 transition-colors"
            >
              <Sliders className="w-3 h-3 text-studio-orange" />
              Edit Specs
            </Link>
            <Link
              href={`/design/${item.productSlug}?${designParams.toString()}`}
              className="hover:text-studio-black flex items-center gap-1 transition-colors"
            >
              <Palette className="w-3 h-3 text-blue-600" />
              Edit Artwork
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
