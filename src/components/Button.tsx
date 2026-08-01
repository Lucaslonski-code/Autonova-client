/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', isLoading, leftIcon, rightIcon, children, disabled, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-button font-semibold rounded-[12px] transition-all duration-200 ease-in-out focus:outline-none focus:ring-1 focus:ring-brand-accent disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';
    
    const variants = {
      primary: 'bg-brand-accent text-brand-bg hover:bg-brand-accent-hover active:bg-brand-accent-hover/90 shadow-sm border border-brand-accent focus:ring-brand-accent/30',
      secondary: 'bg-brand-surface text-white hover:bg-brand-surface-hover hover:border-brand-border-focus border border-brand-border active:border-brand-border-focus focus:ring-white/20',
      outline: 'bg-transparent text-white border border-brand-border hover:bg-brand-surface hover:border-brand-border-focus focus:ring-white/20',
      ghost: 'bg-transparent text-brand-text-muted hover:text-white hover:bg-brand-surface-hover focus:ring-white/10',
      danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-[#DC2626] hover:border-[#B91C1C] active:bg-[#991B1B] focus:ring-[#DC2626]/30'
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs h-[36px] gap-1.5',
      md: 'px-4 py-2 text-sm h-[44px] gap-2',
      lg: 'px-5 py-2.5 text-base h-[52px] gap-2.5'
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        ) : (
          <>
            {leftIcon && <span className="flex items-center justify-center">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex items-center justify-center">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
