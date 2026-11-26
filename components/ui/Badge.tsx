import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'orange' | 'dark' | 'outline' | 'success';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export function Badge({
  className,
  variant = 'default',
  size = 'sm',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const variants = {
    default: 'bg-studio-subtle text-studio-black border-studio-border',
    orange: 'bg-studio-orange/10 text-studio-orange border-studio-orange/30',
    dark: 'bg-studio-black text-white border-studio-black',
    outline: 'bg-transparent text-studio-black border-studio-border',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 tracking-wider',
    md: 'text-xs px-2.5 py-1 tracking-wider',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono font-medium uppercase border rounded-sm select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            variant === 'orange' ? 'bg-studio-orange' : 'bg-current'
          )}
        />
      )}
      {children}
    </span>
  );
}
