/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÃO DO ACHADO A-05: WhatsApp Business, Stripe e Mercado Pago foram
 * removidos — não existe nenhum Model/rota correspondente no backend
 * (apenas Google Calendar é uma integração real, via googleRoutes.js).
 * Os cartões estáticos "desconectado" que davam a entender que essas
 * integrações existiam e só precisavam ser ativadas foram removidos.
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Integration } from '../types';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Alert } from '../components/Alert';
import { useToast } from '../contexts/ToastContext';
import { Skeleton } from '../components/Skeleton';
import { Calendar } from 'lucide-react';

export const IntegrationsPage: React.FC = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { addToast } = useToast();

  const loadIntegrations = async () => {
    setIsLoading(true);
    try {
      const data = await api.getIntegrations();
      setIntegrations(data);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao sincronizar integrações.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadIntegrations();
  }, []);

  const handleToggle = async (id: string, name: string) => {
    try {
      await api.toggleIntegration(id);
      // Em caso de conexão, o navegador é redirecionado ao OAuth do Google
      // (window.location.href) antes de chegar aqui. Só recarregamos a
      // lista quando a chamada retorna sem redirecionar (ex.: desconexão).
      await loadIntegrations();
    } catch (err: any) {
      addToast('error', 'Não foi possível concluir', err.message || `Falha ao alternar o status de ${name}.`);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Integrações</h1>
        <p className="text-xs text-brand-text-muted mt-0.5">Sincronize agendamentos com o Google Agenda dos profissionais.</p>
      </div>

      <Alert
        variant="info"
        title="Integrações disponíveis nesta versão"
        description="Atualmente, apenas a sincronização com o Google Calendar tem suporte real no backend. WhatsApp, Stripe e Mercado Pago ainda não foram implementados."
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 1 }).map((_, i) => (
            <Card key={i} className="flex gap-4">
              <Skeleton className="w-10 h-10 rounded-lg bg-brand-border" />
              <div className="flex-1 flex flex-col gap-2">
                <Skeleton className="h-4 w-32 bg-brand-border" />
                <Skeleton className="h-3 w-48 bg-brand-border/40" />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map((item) => (
            <Card key={item.id} hoverable className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border bg-blue-950/20 border-blue-900/30 text-blue-400">
                      <Calendar size={18} />
                    </div>
                    <div className="flex flex-col">
                      <h4 className="font-bold text-brand-primary text-sm font-display tracking-wide">{item.name}</h4>
                      <span className="text-[9px] text-brand-text-muted uppercase tracking-wider font-bold font-mono mt-0.5">{item.type}</span>
                    </div>
                  </div>

                  <Badge variant={item.status === 'connected' ? 'success' : 'secondary'}>
                    {item.status === 'connected' ? 'Conectado' : 'Desligado'}
                  </Badge>
                </div>

                <p className="text-xs text-brand-text-muted mt-4 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-brand-border/40 pt-4 mt-5">
                <span className="text-[10px] text-brand-text-muted font-mono">
                  {item.status === 'connected' ? 'Ativo e sincronizando...' : 'Requer login/credenciais'}
                </span>
                <Button
                  variant={item.status === 'connected' ? 'outline' : 'primary'}
                  size="sm"
                  className="h-8 text-[11px] uppercase tracking-wider font-mono font-bold"
                  onClick={() => handleToggle(item.id, item.name)}
                >
                  {item.status === 'connected' ? 'Desconectar' : 'Conectar'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
