import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface SectionHeadingProps {
  eyebrow?: string; // e.g. "01 // OUR DIVISIONS"
  title: string;
  description?: string;
  align?: 'left' | 'center' | 'split';
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  action,
  className,
}: SectionHeadingProps) {
  if (align === 'split') {
    return (
      <div
        className={cn(
          'flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-studio-border mb-10',
          className
        )}
      >
        <div className="max-w-2xl">
          {eyebrow && (
            <div className="font-mono text-xs uppercase tracking-widest text-studio-orange font-semibold mb-2">
              [{eyebrow}]
            </div>
          )}
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-studio-black">
            {title}
          </h2>
          {description && (
            <p className="mt-3 text-base sm:text-lg text-studio-gray leading-relaxed">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    );
  }

  const alignmentClasses = {
    left: 'text-left',
    center: 'text-center mx-auto items-center',
  };

  return (
    <div
      className={cn(
        'flex flex-col max-w-3xl mb-12',
        alignmentClasses[align],
        className
      )}
    >
      {eyebrow && (
        <span className="font-mono text-xs uppercase tracking-widest text-studio-orange font-semibold mb-2.5">
          [{eyebrow}]
        </span>
      )}
      <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-studio-black">
        {title}
      </h2>
      {description && (
        <p className="mt-3.5 text-base sm:text-lg text-studio-gray leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
