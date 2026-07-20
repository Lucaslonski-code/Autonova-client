/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface AccordionItem {
  title: string;
  children: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
}

export const Accordion: React.FC<AccordionProps> = ({ items }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="w-full divide-y divide-brand-border border border-brand-border rounded-lg bg-brand-surface overflow-hidden shadow-premium">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={index} className="flex flex-col">
            <button
              onClick={() => toggle(index)}
              className="w-full flex items-center justify-between px-5 py-4 text-left text-sm font-semibold text-brand-primary hover:bg-brand-surface-hover/30 transition-all"
            >
              <span className="font-display">{item.title}</span>
              <ChevronDown 
                size={16} 
                className={`text-brand-text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-5 pt-1 text-xs text-brand-text-muted leading-relaxed border-t border-brand-border/20 bg-brand-bg/10 animate-fade-in">
                {item.children}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
