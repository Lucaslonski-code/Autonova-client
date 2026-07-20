/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children, position = 'top' }) => {
  const [isVisible, setIsVisible] = useState(false);

  const placements = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2'
  };

  return (
    <div 
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div className={`
          absolute z-50 px-2 py-1 text-[11px] font-medium tracking-wide text-brand-bg bg-brand-primary 
          rounded shadow-lg whitespace-nowrap pointer-events-none select-none font-mono uppercase
          animate-fade-in
          ${placements[position]}
        `}>
          {content}
          {/* Arrow */}
          <div className={`
            absolute border-4 border-transparent
            ${position === 'top' ? 'border-t-brand-primary top-full left-1/2 -translate-x-1/2' : ''}
            ${position === 'bottom' ? 'border-b-brand-primary bottom-full left-1/2 -translate-x-1/2' : ''}
            ${position === 'left' ? 'border-l-brand-primary left-full top-1/2 -translate-y-1/2' : ''}
            ${position === 'right' ? 'border-r-brand-primary right-full top-1/2 -translate-y-1/2' : ''}
          `} />
        </div>
      )}
    </div>
  );
};
