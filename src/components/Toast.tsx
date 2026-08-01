/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useToast } from '../contexts/ToastContext';
import { X, CheckCircle, AlertTriangle, Info, AlertCircle } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  const icons = {
    success: <CheckCircle size={16} className="text-emerald-400" />,
    error: <AlertCircle size={16} className="text-red-400" />,
    warning: <AlertTriangle size={16} className="text-amber-400" />,
    info: <Info size={16} className="text-blue-400" />,
  };

  const borders = {
    success: 'border-emerald-500/20 bg-emerald-950/20',
    error: 'border-red-500/20 bg-red-950/20',
    warning: 'border-amber-500/20 bg-amber-950/20',
    info: 'border-blue-500/20 bg-blue-950/20',
  };

  return (
    <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 max-w-[360px] w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            pointer-events-auto flex items-start gap-3.5 p-4 rounded-[16px] border bg-brand-surface shadow-2xl 
            transition-all duration-200 ease-in-out
            ${borders[toast.type]}
          `}
        >
          <div className="mt-0.5 shrink-0">{icons[toast.type]}</div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-semibold text-brand-primary">{toast.title}</h4>
            {toast.description && (
              <p className="text-[11px] text-brand-text-muted mt-1 leading-relaxed">
                {toast.description}
              </p>
            )}
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-brand-text-muted hover:text-brand-primary p-0.5 rounded transition-colors shrink-0"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};
