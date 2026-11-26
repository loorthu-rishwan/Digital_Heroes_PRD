'use client';

import React, { useTransition } from 'react';
import { LogOut } from 'lucide-react';
import { signOutAction } from '@/lib/auth/actions';
import { cn } from '@/lib/utils/cn';

export interface SignOutButtonProps {
  className?: string;
  variant?: 'outline' | 'ghost' | 'text';
  showIcon?: boolean;
}

export function SignOutButton({
  className,
  variant = 'outline',
  showIcon = true,
}: SignOutButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      await signOutAction();
    });
  };

  const variantStyles = {
    outline:
      'px-3 py-1.5 rounded text-xs font-mono border border-studio-border bg-white text-stone-700 hover:text-studio-black hover:border-studio-orange transition-colors inline-flex items-center gap-1.5',
    ghost:
      'px-2 py-1 text-xs font-mono text-studio-gray hover:text-studio-black transition-colors inline-flex items-center gap-1.5',
    text:
      'text-xs font-mono text-stone-500 hover:text-studio-orange transition-colors inline-flex items-center gap-1',
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      className={cn(variantStyles[variant], 'disabled:opacity-50', className)}
      title="Sign out of current session"
    >
      {showIcon && <LogOut className="w-3.5 h-3.5" />}
      <span>{isPending ? 'Signing out...' : 'Sign Out'}</span>
    </button>
  );
}
