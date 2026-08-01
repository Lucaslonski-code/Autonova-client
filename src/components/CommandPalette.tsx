/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Search, Command, Users, Scissors, Calendar, Cpu, Settings, Layers, LogOut, ArrowRight, Package, ShoppingCart, Clock8, KeyRound, Building } from 'lucide-react';
import { useNavigation, PageName } from '../contexts/NavigationContext';
import { useAuth } from '../contexts/AuthContext';

export const CommandPalette: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { navigateTo } = useNavigation();
  const { logout } = useAuth();

  // Listen to CMD+K or CTRL+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const items: { label: string; icon: React.ReactNode; shortcut?: string; action: () => void; category: string }[] = [
    { label: 'Ir para Dashboard', icon: <Layers size={14} />, shortcut: 'G D', category: 'Navegação', action: () => navigateTo('dashboard') },
    { label: 'Ir para Clientes', icon: <Users size={14} />, shortcut: 'G C', category: 'Navegação', action: () => navigateTo('clients') },
    { label: 'Ir para Serviços', icon: <Scissors size={14} />, shortcut: 'G S', category: 'Navegação', action: () => navigateTo('services') },
    { label: 'Ir para Agendamentos', icon: <Calendar size={14} />, shortcut: 'G A', category: 'Navegação', action: () => navigateTo('appointments') },
    { label: 'Ir para Disponibilidade', icon: <Clock8 size={14} />, category: 'Navegação', action: () => navigateTo('availability') },
    { label: 'Ir para Profissionais', icon: <Building size={14} />, category: 'Navegação', action: () => navigateTo('users') },
    { label: 'Ir para Contas de Acesso', icon: <KeyRound size={14} />, category: 'Navegação', action: () => navigateTo('accounts') },
    { label: 'Ir para Produtos', icon: <Package size={14} />, category: 'Navegação', action: () => navigateTo('products') },
    { label: 'Ir para Pedidos', icon: <ShoppingCart size={14} />, category: 'Navegação', action: () => navigateTo('orders') },
    { label: 'Consultar Inteligência Artificial', icon: <Cpu size={14} />, shortcut: 'G I', category: 'Navegação', action: () => navigateTo('ai') },
    { label: 'Ir para Configurações', icon: <Settings size={14} />, shortcut: 'G P', category: 'Navegação', action: () => navigateTo('settings') },
    { label: 'Ir para Integrações', icon: <Settings size={14} />, category: 'Navegação', action: () => navigateTo('integrations') },

    { label: 'Terminar Sessão (Logout)', icon: <LogOut size={14} />, category: 'Ações Rápidas', action: () => logout() },
  ];

  const filteredItems = items.filter(item => 
    item.label.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[999] flex items-start justify-center p-4 pt-[15vh]">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity duration-300 animate-fade-in"
        onClick={() => setIsOpen(false)}
      />

      {/* Palette Card */}
      <div className="relative w-full max-w-xl bg-brand-surface border border-brand-border rounded-xl shadow-2xl flex flex-col overflow-hidden z-10 animate-fade-in max-h-[50vh]">
        {/* Search input bar */}
        <div className="flex items-center gap-3 px-4 border-b border-brand-border h-12 shrink-0 bg-brand-surface">
          <Search size={16} className="text-brand-text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text"
            placeholder="Digite um comando ou navegação..."
            className="flex-1 bg-transparent border-none text-sm text-brand-primary outline-none placeholder:text-brand-text-weak"
          />
          <div className="flex items-center gap-1 bg-brand-border/40 px-1.5 py-0.5 rounded text-[10px] font-bold text-brand-text-muted font-mono select-none">
            ESC
          </div>
        </div>

        {/* Action items list */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-brand-text-muted">
              Nenhum comando encontrado para "{query}"
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {/* Grouping by categories */}
              {Array.from(new Set(filteredItems.map(i => i.category))).map(category => (
                <div key={category} className="mb-2">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-text-muted/50 font-mono">
                    {category}
                  </div>
                  {filteredItems.filter(i => i.category === category).map((item, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        item.action();
                        setIsOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs rounded-md text-brand-text-muted hover:text-brand-primary hover:bg-brand-surface-hover transition-all duration-100 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="opacity-80">{item.icon}</span>
                        <span>{item.label}</span>
                      </div>
                      {item.shortcut ? (
                        <span className="text-[10px] text-brand-text-muted/50 font-mono font-semibold tracking-wider bg-brand-border/20 px-1 rounded">
                          {item.shortcut}
                        </span>
                      ) : (
                        <ArrowRight size={12} className="opacity-0 group-hover:opacity-100 text-brand-text-muted/60 transition-opacity" />
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-brand-border bg-brand-bg px-4 py-2.5 flex items-center justify-between text-[10px] text-brand-text-muted/60 select-none font-mono">
          <div className="flex items-center gap-1.5">
            <Command size={10} />
            <span>+ K para fechar</span>
          </div>
          <div>Use setas para navegar, Enter para escolher</div>
        </div>
      </div>
    </div>
  );
};
