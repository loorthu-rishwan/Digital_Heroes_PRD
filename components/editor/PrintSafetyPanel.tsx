'use client';

import React from 'react';
import { X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { PrintSafetyReport } from '@/types/designs';

interface PrintSafetyPanelProps {
  isOpen: boolean;
  onClose: () => void;
  report: PrintSafetyReport;
}

export function PrintSafetyPanel({ isOpen, onClose, report }: PrintSafetyPanelProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-lg shadow-2xl border border-studio-border overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-studio-border bg-[#FAF8F5]">
          <div>
            <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
              [ AUTOMATED PREFLIGHT AUDIT ]
            </span>
            <h2 className="text-base font-bold text-studio-black">Print Safety & Quality Report</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-stone-400 hover:text-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 font-mono text-xs">
          {/* Overall Score */}
          <div className="flex items-center justify-between p-4 bg-stone-50 rounded border border-stone-200">
            <div>
              <span className="text-stone-400 uppercase text-[10px] block">PREFLIGHT SCORE</span>
              <span className="text-2xl font-black text-studio-black">{report.score}/100</span>
            </div>
            <div className="text-right">
              {report.valid ? (
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Print
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5" /> Review Advised
                </span>
              )}
            </div>
          </div>

          {/* Issue List */}
          {report.issues.length === 0 ? (
            <div className="p-6 text-center text-stone-500 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <div className="font-bold text-stone-800 text-sm">All Safety Checks Passed</div>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                All elements stay within safe margins and have sufficient resolution for commercial press production.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="font-bold text-stone-700 text-[11px] uppercase tracking-wider">
                Inspection Findings ({report.issues.length})
              </div>

              {report.issues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-3 rounded border flex items-start gap-2.5 ${
                    issue.severity === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      issue.severity === 'error' ? 'text-rose-600' : 'text-amber-600'
                    }`}
                  />
                  <div>
                    <div className="font-bold text-xs">{issue.title}</div>
                    <div className="text-[11px] mt-0.5 opacity-90 leading-snug">
                      {issue.message}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-studio-border bg-stone-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-studio-black text-white text-xs font-mono font-bold hover:bg-stone-800 transition-colors"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
