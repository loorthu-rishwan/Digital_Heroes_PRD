'use client';

import React from 'react';
import { X, ShieldCheck, ArrowRight, ShoppingCart } from 'lucide-react';
import { ConfigurableProduct } from '@/types/products';
import { formatDimension } from '@/lib/utils/format';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewDataUrl: string | null;
  product: ConfigurableProduct;
  widthMm: number;
  heightMm: number;
  quantity: number;
  selectedChoices?: Record<string, string>;
  onProceed: () => void;
}

export function PreviewModal({
  isOpen,
  onClose,
  previewDataUrl,
  product,
  widthMm,
  heightMm,
  quantity,
  onProceed,
}: PreviewModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-lg shadow-2xl border border-studio-border overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-studio-border bg-[#FAF8F5]">
          <div>
            <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
              [ ARTWORK INSPECTION ]
            </span>
            <h2 className="text-lg font-bold text-studio-black">
              Design Preview & Product Verification
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-stone-400 hover:text-stone-800"
            aria-label="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: Clean Canvas Render (Without edit handles) */}
          <div className="md:col-span-7 bg-[#F5F3ED] p-8 rounded-md border border-studio-border flex items-center justify-center min-h-[320px]">
            {previewDataUrl ? (
              <div className="relative max-w-full max-h-[420px] shadow-lg rounded border border-stone-200 bg-white overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewDataUrl}
                  alt="Design Preview"
                  className="max-h-[380px] w-auto object-contain mx-auto"
                />
              </div>
            ) : (
              <div className="text-center font-mono text-xs text-stone-400">
                Generating high-resolution preview...
              </div>
            )}
          </div>

          {/* Right: Specifications & Pre-Press Confirmation */}
          <div className="md:col-span-5 space-y-6">
            <div>
              <span className="font-mono text-xs text-studio-orange font-bold block mb-1">
                PRODUCT SPECIFICATION
              </span>
              <h3 className="text-xl font-bold text-studio-black">{product.name}</h3>
              <p className="text-xs text-stone-500 font-mono mt-0.5">
                {formatDimension(widthMm, heightMm)} &bull; {quantity.toLocaleString()} units
              </p>
            </div>

            {/* Spec Details */}
            <div className="bg-stone-50 p-4 rounded border border-stone-200 font-mono text-xs space-y-2 text-stone-700">
              <div className="flex justify-between">
                <span className="text-stone-400">TRIM DIMENSION:</span>
                <span className="font-bold text-studio-black">
                  {widthMm} × {heightMm} mm
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">BLEED TOLERANCE:</span>
                <span className="font-bold text-studio-black">+{product.bleedMm || 2} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">SAFE MARGIN:</span>
                <span className="font-bold text-studio-black">{product.safeZoneMm || 3} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">PRINT PROCESS:</span>
                <span className="font-bold text-studio-orange">Direct UV / Eco-Solvent</span>
              </div>
            </div>

            {/* Pre-press note */}
            <div className="bg-emerald-50/70 border border-emerald-200 p-3.5 rounded text-xs font-mono text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Preflight Proof Guarantee
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-700">
                This preview confirms layout positioning. Upon checkout, our production RIP performs automated bleed trapping and ICC profile calibration.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-studio-border bg-stone-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded text-xs font-mono font-medium border border-studio-border bg-white text-stone-700 hover:text-studio-black transition-colors"
          >
            Back to Editor
          </button>

          <button
            type="button"
            onClick={onProceed}
            className="px-5 py-2.5 rounded text-xs font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] inline-flex items-center gap-2 transition-colors shadow-sm"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Save Artwork & Add to Cart</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
