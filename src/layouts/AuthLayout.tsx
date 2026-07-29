/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Cpu, Zap } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen w-full bg-[#09090b] flex flex-col md:flex-row font-sans animate-fade-in">
      {/* Left Column - Product benefits (Visible on Desktop) */}
      <div className="hidden md:flex md:w-[45%] lg:w-[40%] border-r border-brand-border bg-[#09090b] flex-col justify-between p-12 select-none relative overflow-hidden">
        {/* Ambient grid or light blur */}
        <div className="absolute top-10 right-10 w-44 h-44 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        
        {/* Top brand */}
        <a href="https://autonovasoftware.com" className="flex items-center gap-3 w-fit">
          <div className="w-8 h-8 bg-white rounded-md flex items-center justify-center shrink-0">
            <div className="w-4 h-4 border-2 border-black rotate-45"></div>
          </div>
          <span className="font-semibold text-lg tracking-tight text-white font-display">
            AutoNova
          </span>
        </a>

        {/* Dynamic highlights */}
        <div className="flex flex-col gap-8 max-w-sm">
          <h1 className="text-3xl font-bold font-display leading-snug text-white">
            Sua empresa em piloto automático.
          </h1>
          <p className="text-xs text-brand-text-muted leading-relaxed">
            Gestão de agendamentos, finanças corporativas e automatizações inteligentes integradas em um único painel de alta performance.
          </p>

          <div className="flex flex-col gap-5 mt-4">
            <div className="flex gap-3">
              <div className="p-1.5 rounded bg-brand-border/40 h-fit text-brand-primary">
                <Zap size={14} />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-brand-primary">Velocidade Extrema</h4>
                <p className="text-[11px] text-brand-text-muted mt-0.5">Interface sem atrito para agilizar seus atendimentos diários.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="p-1.5 rounded bg-brand-border/40 h-fit text-brand-primary">
                <Cpu size={14} />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-brand-primary">Inteligência Preditiva</h4>
                <p className="text-[11px] text-brand-text-muted mt-0.5">AutoNova AI analisa seu fluxo para otimizar preços e faturamento.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="p-1.5 rounded bg-brand-border/40 h-fit text-brand-primary">
                <ShieldCheck size={14} />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-brand-primary">Segurança de Dados</h4>
                <p className="text-[11px] text-brand-text-muted mt-0.5">Criptografia de ponta a ponta para seus relatórios e clientes.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-[10px] text-brand-text-muted/50 font-mono">
          © 2026 AutoNova Inc. Todos os direitos reservados.
        </div>
      </div>

      {/* Right Column - Form container */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 md:px-12 bg-[#09090b] relative">
        <div className="w-full max-w-sm flex flex-col gap-6">
          {/* Logo on Mobile */}
          <a href="https://autonovasoftware.com" className="flex md:hidden items-center justify-center gap-3 mb-2">
            <div className="w-8 h-8 bg-white rounded-md flex items-center justify-center shrink-0">
              <div className="w-4 h-4 border-2 border-black rotate-45"></div>
            </div>
            <span className="font-semibold text-lg tracking-tight text-white font-display">
              AutoNova
            </span>
          </a>

          {children}
        </div>
      </div>
    </div>
  );
};
