import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'technical';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      href,
      icon,
      iconPosition = 'right',
      isLoading,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-orange/40 disabled:pointer-events-none disabled:opacity-50 select-none';

    const variants = {
      primary:
        'bg-studio-orange text-white hover:bg-[#E54E17] active:bg-[#CC4412] shadow-sm shadow-studio-orange/20 border border-transparent font-medium',
      secondary:
        'bg-studio-black text-white hover:bg-studio-charcoal active:bg-black shadow-sm border border-studio-black',
      outline:
        'bg-white text-studio-black border border-studio-border hover:bg-studio-subtle/50 hover:border-stone-400 active:bg-studio-subtle',
      ghost:
        'bg-transparent text-studio-black hover:bg-black/5 active:bg-black/10 border border-transparent',
      technical:
        'bg-studio-black text-white font-mono text-xs uppercase tracking-wider border border-studio-black hover:border-studio-orange hover:text-studio-orange active:bg-studio-charcoal',
    };

    const sizes = {
      sm: 'text-xs px-3 py-1.5 rounded-sm gap-1.5',
      md: 'text-sm px-4 py-2.5 rounded gap-2',
      lg: 'text-base px-6 py-3 rounded-md gap-2.5 font-semibold',
    };

    const content = (
      <>
        {isLoading ? (
          <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>
        )}
        <span>{children}</span>
        {!isLoading && icon && iconPosition === 'right' && (
          <span className="shrink-0 transition-transform group-hover:translate-x-0.5">
            {icon}
          </span>
        )}
      </>
    );

    if (href) {
      return (
        <Link
          href={href}
          className={cn(baseStyles, variants[variant], sizes[size], 'group', className)}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], 'group', className)}
        {...props}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';
