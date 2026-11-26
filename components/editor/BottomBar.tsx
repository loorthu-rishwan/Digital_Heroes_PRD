'use client';

import React from 'react';
import { ShieldCheck, AlertTriangle, Ruler } from 'lucide-react';
import { PrintSafetyReport } from '@/types/designs';

interface BottomBarProps {
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeZoneMm: number;
  targetDpi: number;
  safetyReport: PrintSafetyReport;
  onOpenSafetyPanel: () => void;
  elementsCount: number;
}

export function BottomBar({
  widthMm,
  heightMm,
  bleedMm,
  safeZoneMm,
  targetDpi,
  safetyReport,
  onOpenSafetyPanel,
  elementsCount,
}: BottomBarProps) {
  const hasErrors = safetyReport.issues.some((i) => i.severity === 'error');
  const hasWarnings = safetyReport.issues.some((i) => i.severity === 'warning');

  return (
    <footer className="h-9 bg-white border-t border-studio-border px-4 flex items-center justify-between text-[11px] font-mono text-stone-600 shrink-0 select-none z-20">
      {/* Physical Dimensions & Margins */}
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1 font-bold text-studio-black">
          <Ruler className="w-3 h-3 text-studio-orange" />
          {widthMm} × {heightMm} mm
        </span>
        <span className="hidden sm:inline text-stone-300">•</span>
        <span className="hidden sm:inline text-stone-500">
          Bleed: <strong className="text-stone-700">+{bleedMm}mm</strong>
        </span>
        <span className="hidden sm:inline text-stone-300">•</span>
        <span className="hidden sm:inline text-stone-500">
          Safe Zone: <strong className="text-stone-700">{safeZoneMm}mm</strong>
        </span>
        <span className="hidden md:inline text-stone-300">•</span>
        <span className="hidden md:inline text-stone-500">
          Target: <strong className="text-studio-orange">{targetDpi} DPI</strong>
        </span>
      </div>

      {/* Elements Count & Safety Check Pill */}
      <div className="flex items-center gap-3">
        <span className="hidden sm:inline text-stone-400">
          {elementsCount} {elementsCount === 1 ? 'object' : 'objects'}
        </span>

        {/* Safety Button */}
        <button
          type="button"
          onClick={onOpenSafetyPanel}
          className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 text-[10px] transition-colors ${
            hasErrors
              ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
              : hasWarnings
              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
              : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
          }`}
        >
          {hasErrors ? (
            <>
              <AlertTriangle className="w-3 h-3 text-rose-600" />
              <span>{safetyReport.issues.length} Print Issues</span>
            </>
          ) : hasWarnings ? (
            <>
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              <span>{safetyReport.issues.length} Warnings</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>Pre-Press Verified</span>
            </>
          )}
        </button>
      </div>
    </footer>
  );
}
