/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'secondary', className = '' }) => {
  const styles = {
    primary: 'bg-white/10 text-white border border-white/20',
    secondary: 'bg-brand-border/40 text-brand-text-muted border border-brand-border',
    success: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    danger: 'bg-red-500/10 text-red-400 border border-red-500/20',
    info: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  };

  return (
    <span className={`inline-flex items-center px-[10px] py-[4px] h-[28px] rounded-[10px] text-[10px] font-bold border uppercase tracking-wider font-mono ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
};
