import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface LoadingStateProps {
  label?: string;
  sublabel?: string;
  className?: string;
}

export function LoadingState({
  label = 'Loading print specifications...',
  sublabel = 'CALCULATING PARAMETERS // 300 DPI PREFLIGHT',
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-12 text-center rounded-md border border-studio-border bg-white',
        className
      )}
    >
      <div className="relative w-10 h-10 mb-4">
        <div className="absolute inset-0 rounded-full border-2 border-studio-subtle" />
        <div className="absolute inset-0 rounded-full border-2 border-studio-orange border-t-transparent animate-spin" />
      </div>
      <p className="font-medium text-studio-black text-sm">{label}</p>
      {sublabel && (
        <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-studio-gray">
          {sublabel}
        </p>
      )}
    </div>
  );
}
