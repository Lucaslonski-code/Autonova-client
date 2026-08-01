/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÕES:
 * - Removido o sino de notificações (estado, import de AppNotification e
 *   `api.getNotifications`/`markAllNotificationsAsRead`) — código morto
 *   que nunca era renderizado e dependia do módulo removido (achado A-04).
 * - O seletor "Alternar Empresa" foi removido: `api.getCompanies()` sempre
 *   devolve um array de 1 elemento (o backend não tem multi-filial), então
 *   um dropdown de troca de empresa era enganoso — achado adicional
 *   descoberto durante a implementação, na mesma linha do A-06. Substituído
 *   por um indicador simples e não interativo da empresa ativa.
 * - `currentUser.avatarUrl` removido (o tipo `Account` não tem esse campo
 *   — nunca existiu suporte de backend para avatar).
 * - Itens de navegação de Agenda/Pedidos agora são ocultados quando o
 *   módulo correspondente está desabilitado para a empresa (achado A-09).
 * - Novos itens de navegação: "Disponibilidade" (achado A-01) e "Contas de
 *   Acesso" (achado A-07, visível apenas para admin/superadmin).
 */

import React, { useState } from 'react';
import {
  Layers, Users, Scissors, Calendar, Cpu, Settings,
  LogOut, Search, Menu, X, Building, Globe, UserCircle,
  Package, ShoppingCart, Clock8, KeyRound
} from 'lucide-react';
import { useNavigation, PageName } from '../contexts/NavigationContext';
import { useAuth } from '../contexts/AuthContext';
import { CommandPalette } from '../components/CommandPalette';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  user: 'Usuário',
  admin: 'Administrador',
  superadmin: 'Super Administrador',
};

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);

  const { currentPage, navigateTo } = useNavigation();
  const { currentUser, activeCompany, logout } = useAuth();

  const isAdminOrAbove = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Layers size={20} /> },
    ...(activeCompany?.modulos.agenda ? [
      { id: 'appointments', label: 'Agendamentos', icon: <Calendar size={20} /> },
      { id: 'availability', label: 'Disponibilidade', icon: <Clock8 size={20} /> },
    ] : []),
    { id: 'clients', label: 'Clientes', icon: <Users size={20} /> },
    { id: 'services', label: 'Serviços', icon: <Scissors size={20} /> },
    ...(activeCompany?.modulos.pedidos ? [
      { id: 'products', label: 'Produtos', icon: <Package size={20} /> },
      { id: 'orders', label: 'Pedidos', icon: <ShoppingCart size={20} /> },
    ] : []),
    { id: 'ai', label: 'AutoNova AI', icon: <Cpu size={20} />, highlight: true },
    { id: 'integrations', label: 'Integrações', icon: <Globe size={20} /> },
    { id: 'users', label: 'Profissionais', icon: <Building size={20} /> },
    ...(isAdminOrAbove ? [{ id: 'accounts', label: 'Contas de Acesso', icon: <KeyRound size={20} /> }] : []),
    { id: 'settings', label: 'Configurações', icon: <Settings size={20} /> },
  ];

  return (
    <div className="min-h-screen bg-brand-bg flex text-brand-primary font-sans relative overflow-x-hidden animate-fade-in">
      <CommandPalette />

      {/* --- SIDEBAR (Desktop) --- */}
      <aside className="hidden lg:flex w-64 border-r border-brand-border bg-brand-chrome rounded-r-[24px] flex-col justify-between shrink-0 select-none">
        <div className="flex flex-col flex-1 py-5">
          {/* Brand Logo Header */}
          <div className="px-6 pb-5 flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-md flex items-center justify-center shrink-0">
              <div className="w-4 h-4 border-2 border-black rotate-45"></div>
            </div>
            <span className="font-semibold text-lg tracking-tight text-white font-display">AutoNova</span>
          </div>

          {/* Active company indicator (não interativo — o backend não suporta múltiplas empresas por conta) */}
          <div className="px-4 mb-6">
            <div className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-brand-surface border border-brand-border min-w-0">
              <div className="w-6 h-6 rounded bg-brand-accent flex items-center justify-center text-brand-bg font-extrabold text-xs font-display shrink-0">
                {activeCompany?.name.charAt(0) || 'A'}
              </div>
              <div className="flex flex-col min-w-0 leading-tight">
                <span className="text-xs font-semibold text-white truncate">{activeCompany?.name || 'Carregando...'}</span>
                <span className="text-[10px] text-brand-text-muted capitalize font-mono truncate">{activeCompany?.segment || ''}</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 space-y-0.5">
            {navItems.map(item => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id as PageName)}
                  className={`
                    w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-xs font-medium transition-all duration-150 text-left group
                    ${isActive
                      ? 'bg-brand-surface text-white font-semibold border border-brand-border'
                      : 'text-brand-text-muted hover:text-brand-primary hover:bg-brand-surface/50'}
                  `}
                >
                  <div className="flex items-center gap-3">
                    <span className={`${isActive ? 'text-white' : 'text-brand-text-muted group-hover:text-brand-primary'} transition-colors`}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.highlight && (
                    <span className="bg-white/10 text-white text-[9px] font-bold uppercase tracking-wider font-mono px-1.5 py-0.5 rounded border border-white/20">
                      AI
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User profile footer section */}
        <div className="p-4 border-t border-brand-border bg-brand-chrome relative">
          <button
            onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
            className="w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-brand-surface-hover/40 transition-all text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-brand-border border border-brand-border/40 overflow-hidden shrink-0 flex items-center justify-center">
                <UserCircle size={20} className="text-brand-text-muted" />
              </div>
              <div className="flex flex-col min-w-0 leading-tight">
                <span className="text-xs font-semibold text-brand-primary truncate">{currentUser?.name || 'Usuário'}</span>
                <span className="text-[10px] text-brand-text-muted truncate font-mono">{ROLE_LABELS[currentUser?.role || 'user']}</span>
              </div>
            </div>
            <ChevronUpDownIcon className="w-3.5 h-3.5 text-brand-text-muted shrink-0" />
          </button>

          {/* User Options Dropdown */}
          {isUserDropdownOpen && (
            <div className="absolute bottom-full left-4 right-4 mb-2 z-40 bg-brand-surface border border-brand-border rounded-lg shadow-2xl py-1 animate-fade-in">
              <button
                onClick={() => { navigateTo('profile'); setIsUserDropdownOpen(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-brand-text-muted hover:text-brand-primary hover:bg-brand-surface-hover/40 transition-all text-left"
              >
                <UserCircle size={14} />
                <span>Meu Perfil</span>
              </button>
              <button
                onClick={() => { navigateTo('settings'); setIsUserDropdownOpen(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-brand-text-muted hover:text-brand-primary hover:bg-brand-surface-hover/40 transition-all text-left"
              >
                <Settings size={14} />
                <span>Configurações</span>
              </button>
              <div className="border-t border-brand-border/40 my-1" />
              <button
                onClick={() => { logout(); setIsUserDropdownOpen(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/20 transition-all text-left"
              >
                <LogOut size={14} />
                <span>Terminar Sessão</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* --- MOBILE SIDEBAR --- */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />
          <aside className="relative w-72 h-full bg-brand-chrome rounded-r-[24px] border-r border-brand-border flex flex-col justify-between py-6 px-4 animate-fade-in">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-white rounded flex items-center justify-center shrink-0">
                    <div className="w-3.5 h-3.5 border-2 border-black rotate-45"></div>
                  </div>
                  <span className="text-xs font-bold tracking-wider font-display uppercase text-white">AutoNova</span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="text-brand-text-muted hover:text-brand-primary">
                  <X size={18} />
                </button>
              </div>

              {/* Active Company info on Mobile */}
              <div className="p-3 bg-brand-surface border border-brand-border rounded-lg">
                <div className="text-[10px] text-brand-text-muted/60 uppercase font-mono font-bold">Empresa Ativa</div>
                <div className="text-xs font-bold text-brand-primary mt-1">{activeCompany?.name}</div>
              </div>

              {/* Navigation Items */}
              <nav className="space-y-1">
                {navItems.map(item => {
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => { navigateTo(item.id as PageName); setIsSidebarOpen(false); }}
                      className={`
                        w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-xs font-medium transition-all text-left
                        ${isActive ? 'bg-brand-surface text-white font-bold border border-brand-border' : 'text-brand-text-muted hover:text-white hover:bg-brand-surface/50'}
                      `}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Mobile Footer logout */}
            <button
              onClick={() => { logout(); setIsSidebarOpen(false); }}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-md text-xs font-medium text-red-400 hover:bg-red-950/20 text-left mt-auto border border-red-900/10"
            >
              <LogOut size={16} />
              <span>Sair da Conta</span>
            </button>
          </aside>
        </div>
      )}

      {/* --- MAIN PAGE WRAPPER --- */}
      <div className="flex-1 flex flex-col min-w-0 max-h-screen overflow-y-auto">

        {/* --- TOPBAR --- */}
        <header className="h-[72px] border-b border-brand-border bg-brand-bg flex items-center justify-between px-4 lg:px-6 shrink-0 sticky top-0 z-30 select-none">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-brand-border text-brand-text-muted hover:text-brand-primary hover:bg-brand-surface transition-all"
            >
              <Menu size={16} />
            </button>

            {/* Quick Command search block (Stripe/Raycast Style) */}
            <div
              onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { metaKey: true, key: 'k' }))}
              className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-brand-surface border border-brand-border hover:border-brand-border-focus text-brand-text-muted hover:text-brand-primary transition-all cursor-pointer text-xs w-60 select-none"
            >
              <Search size={13} className="shrink-0" />
              <span className="flex-1 text-[11px] text-brand-text-muted">Procurar comando...</span>
              <div className="flex items-center gap-0.5 bg-brand-surface-hover px-1.5 py-0.5 rounded text-[9px] font-bold font-mono text-brand-text-muted">
                <span>⌘</span><span>K</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            {/* Small Quick-User circle for responsive header bar */}
            <div
              onClick={() => navigateTo('profile')}
              className="w-7 h-7 rounded-full bg-brand-border border border-brand-border/40 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer select-none lg:hidden"
            >
              <UserCircle size={18} className="text-brand-text-muted" />
            </div>
          </div>
        </header>

        {/* --- PAGE MAIN BODY --- */}
        <main className="flex-1 p-4 lg:p-6 pb-12 w-full max-w-[1440px] mx-auto flex flex-col gap-6">
          {children}
        </main>
      </div>
    </div>
  );
};

// Chevron Selector custom helper svg icon to avoid extra packages
const ChevronUpDownIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
  </svg>
);
