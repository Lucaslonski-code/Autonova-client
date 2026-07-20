/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, CheckCircle, Info, XCircle } from 'lucide-react';

interface AlertProps {
  title: string;
  description?: string;
  variant?: 'info' | 'success' | 'warning' | 'danger';
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({ 
  title, 
  description, 
  variant = 'info', 
  className = '' 
}) => {
  const styles = {
    info: 'bg-blue-500/5 border-blue-500/20 text-blue-400',
    success: 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400',
    warning: 'bg-amber-500/5 border-amber-500/20 text-amber-400',
    danger: 'bg-red-500/5 border-red-500/20 text-red-400',
  };

  const icons = {
    info: <Info size={16} className="text-blue-400" />,
    success: <CheckCircle size={16} className="text-emerald-400" />,
    warning: <AlertTriangle size={16} className="text-amber-400" />,
    danger: <XCircle size={16} className="text-red-400" />,
  };

  return (
    <div className={`p-4 rounded-lg border flex gap-3 animate-fade-in ${styles[variant]} ${className}`}>
      <div className="shrink-0 mt-0.5">{icons[variant]}</div>
      <div className="flex-1">
        <h5 className="text-xs font-semibold uppercase tracking-wider font-mono select-none">{title}</h5>
        {description && <p className="text-xs opacity-90 mt-1 leading-relaxed">{description}</p>}
      </div>
    </div>
  );
};
