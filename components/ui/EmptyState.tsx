import React from 'react';
import { LucideIcon, PackageOpen } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/utils/cn';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon = PackageOpen,
  actionLabel,
  actionHref,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-12 sm:p-16 text-center rounded-md border border-dashed border-studio-border bg-white',
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-studio-subtle/70 flex items-center justify-center text-studio-gray mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-studio-black">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-studio-gray leading-relaxed">
        {description}
      </p>
      {actionLabel && (actionHref || onAction) && (
        <div className="mt-6">
          <Button
            href={actionHref}
            onClick={onAction}
            variant="outline"
            size="sm"
          >
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
