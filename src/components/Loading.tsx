/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface LoadingProps {
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  message?: string;
}

export const Loading: React.FC<LoadingProps> = ({ fullScreen = false, size = 'md', message }) => {
  const sizes = {
    sm: 'h-5 w-5 border-2',
    md: 'h-8 w-8 border-2',
    lg: 'h-12 w-12 border-3'
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`
        animate-spin rounded-full border-brand-border border-t-brand-primary 
        ${sizes[size]}
      `} />
      {message && <p className="text-xs text-brand-text-muted font-mono uppercase tracking-wider">{message}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-bg/95 backdrop-blur-sm animate-fade-in">
        {spinner}
      </div>
    );
  }

  return <div className="flex items-center justify-center p-8 w-full">{spinner}</div>;
};
