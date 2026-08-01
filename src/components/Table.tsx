/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export const Table: React.FC<TableProps> = ({ children, className = '' }) => {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-brand-border bg-brand-surface shadow-premium">
      <table className={`w-full text-left border-collapse ${className}`}>
        {children}
      </table>
    </div>
  );
};

export const THead: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <thead className="bg-brand-surface border-b border-brand-border text-xs text-brand-text-muted font-medium select-none font-mono uppercase tracking-wider">
      {children}
    </thead>
  );
};

export const TBody: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <tbody className="divide-y divide-brand-border/40">{children}</tbody>;
};

export const TH: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  return <th className={`px-4 py-3 font-medium ${className}`}>{children}</th>;
};

export const TD: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  return <td className={`px-4 py-3.5 text-sm text-brand-primary ${className}`}>{children}</td>;
};

export const TR: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  return <tr className={`hover:bg-brand-surface-hover/50 transition-colors duration-100 ${className}`}>{children}</tr>;
};
