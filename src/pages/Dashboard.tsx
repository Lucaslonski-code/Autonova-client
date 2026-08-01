/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÕES: removida a dependência de `getTransactions` (módulo
 * Financeiro removido, achado A-03); `handleUpdateStatus` agora se
 * beneficia da correção do achado C-01 em `api.updateAppointment`; status
 * usa o enum real do backend; data "hoje" usa a data atual do dispositivo
 * em vez de um valor fixo (achado M-06); nome de profissional fabricado
 * ("Bruno Barber") substituído pela busca real na lista de profissionais.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '../contexts/NavigationContext';
import { api } from '../services/api';
import { Appointment, Client, Service, Professional } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/Card';
import { Badge } from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';
import { Button } from '../components/Button';
import { Skeleton, TableSkeleton } from '../components/Skeleton';
import { useToast } from '../contexts/ToastContext';
import {
  TrendingUp, Calendar, Users, Cpu, CheckCircle2,
  XCircle, Clock, Play, Sparkles, PlusCircle, ArrowRight
} from 'lucide-react';

const STATUS_LABELS: Record<Appointment['status'], string> = {
  concluido: 'Finalizado',
  confirmado: 'Confirmado',
  agendado: 'Pendente',
  cancelado: 'Cancelado',
};

const STATUS_COLORS: Record<Appointment['status'], 'success' | 'warning' | 'danger' | 'info'> = {
  concluido: 'success',
  confirmado: 'info',
  agendado: 'warning',
  cancelado: 'danger',
};

function todayISODate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DashboardPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingStatusIds, setPendingStatusIds] = useState<Set<string>>(new Set());

  const { activeCompany, currentUser } = useAuth();
  const { navigateTo } = useNavigation();
  const { addToast } = useToast();

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [apts, clis, srvs, profs] = await Promise.all([
        api.getAppointments(),
        api.getClients(),
        api.getServices(),
        api.getProfessionals()
      ]);
      setAppointments(apts);
      setClients(clis);
      setServices(srvs);
      setProfessionals(profs);
    } catch (err: any) {
      addToast('error', 'Falha na sincronização', err.message || 'Não foi possível carregar os dados operacionais.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [activeCompany]);

  const handleUpdateStatus = async (id: string, status: Appointment['status']) => {
    // CORREÇÃO (auditoria adversarial — clique duplicado): mesmo padrão de
    // proteção aplicado em Appointments.tsx, replicado aqui pois este
    // componente tem sua própria cópia da ação de alterar status.
    if (pendingStatusIds.has(id)) return;
    setPendingStatusIds(prev => new Set(prev).add(id));
    try {
      await api.updateAppointment(id, { status });
      addToast('success', 'Agendamento atualizado', `O status foi alterado para ${STATUS_LABELS[status]}.`);
      await loadDashboardData();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível atualizar o agendamento.');
    } finally {
      setPendingStatusIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Compute metrics
  const totalBilling = appointments
    .filter(a => a.status === 'concluido')
    .reduce((acc, a) => acc + (a.price || 0), 0);

  const pendingAppointments = appointments.filter(a => a.status === 'agendado').length;
  const activeClients = clients.filter(c => c.status === 'active').length;

  const todayStr = todayISODate();
  const todayAppointments = appointments
    .filter(a => a.date === todayStr)
    .sort((a, b) => a.time.localeCompare(b.time));

  // Visual SVG chart calculation (last 6 days faturamento)
  const chartDates: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    chartDates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }
  const chartDays = chartDates.map(d => d.split('-').slice(1).reverse().join('/'));
  const chartValues = chartDates.map(date => {
    return appointments
      .filter(a => a.status === 'concluido' && a.date === date)
      .reduce((sum, a) => sum + (a.price || 0), 0);
  });

  // Calculate SVG Points for clean vector path (Vercel Metrics Style)
  const svgWidth = 500;
  const svgHeight = 120;
  const maxVal = Math.max(...chartValues, 100);
  const paddingY = 20;

  const points = chartValues.map((val, idx) => {
    const x = (idx / (chartValues.length - 1)) * (svgWidth - 40) + 20;
    const y = svgHeight - paddingY - (val / maxVal) * (svgHeight - paddingY * 2);
    return { x, y, val };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${pathD} L ${points[points.length - 1].x} ${svgHeight - paddingY} L ${points[0].x} ${svgHeight - paddingY} Z`;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 animate-fade-in w-full">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-48 bg-brand-border" />
          <Skeleton className="h-4 w-96 bg-brand-border/40" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-28 bg-brand-border/60 mb-3" />
              <Skeleton className="h-8 w-24 bg-brand-border" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <Skeleton className="h-40 w-full bg-brand-border/20" />
            </Card>
          </div>
          <div>
            <Card>
              <Skeleton className="h-40 w-full bg-brand-border/20" />
            </Card>
          </div>
        </div>
        <Card>
          <TableSkeleton rows={4} cols={5} />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in w-full">
      {/* --- DASHBOARD HEADER --- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight flex items-center gap-2">
            Olá, {currentUser?.name.split(' ')[0]} <Sparkles size={16} className="text-brand-text-muted animate-pulse" />
          </h1>
          <p className="text-xs text-brand-text-muted mt-0.5">
            Aqui está o panorama operacional de <span className="font-semibold text-brand-primary">{activeCompany?.name}</span> para hoje.
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<PlusCircle size={14} />}
            onClick={() => navigateTo('appointments')}
          >
            Novo Agendamento
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Cpu size={14} />}
            onClick={() => navigateTo('ai')}
          >
            AutoNova AI
          </Button>
        </div>
      </div>

      {/* --- METRIC BENTO CARDS --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable>
          <CardHeader className="border-b-0 pb-0 mb-1">
            <span className="text-xs font-medium text-brand-text-muted font-mono uppercase tracking-wider">Faturamento (Concluídos)</span>
            <TrendingUp size={14} className="text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight text-brand-primary">
              R$ {totalBilling.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </CardContent>
        </Card>

        <Card hoverable>
          <CardHeader className="border-b-0 pb-0 mb-1">
            <span className="text-xs font-medium text-brand-text-muted font-mono uppercase tracking-wider">Agendamentos Pendentes</span>
            <Calendar size={14} className="text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight text-brand-primary">
              {pendingAppointments}
            </div>
            <p className="text-[10px] text-brand-text-muted mt-1">
              {appointments.filter(a => a.status === 'confirmado').length} agendamentos confirmados
            </p>
          </CardContent>
        </Card>

        <Card hoverable>
          <CardHeader className="border-b-0 pb-0 mb-1">
            <span className="text-xs font-medium text-brand-text-muted font-mono uppercase tracking-wider">Clientes Ativos</span>
            <Users size={14} className="text-brand-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight text-brand-primary">
              {activeClients}
            </div>
          </CardContent>
        </Card>

        <Card hoverable>
          <CardHeader className="border-b-0 pb-0 mb-1">
            <span className="text-xs font-medium text-brand-text-muted font-mono uppercase tracking-wider">Profissionais Ativos</span>
            <Clock size={14} className="text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight text-brand-primary">
              {professionals.filter(p => p.status === 'active').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* --- CHARTS AND ACTIONS BLOCK --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col justify-between">
            <CardHeader>
              <div>
                <CardTitle>Histórico de Receita Diária</CardTitle>
                <CardDescription>Fluxo de caixa de serviços finalizados nos últimos 6 dias.</CardDescription>
              </div>
              <Badge variant="success">Faturamento Ativo</Badge>
            </CardHeader>

            <div className="flex-1 flex flex-col justify-end mt-4">
              <div className="relative w-full h-[120px] select-none">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-brand-accent)" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="var(--color-brand-accent)" stopOpacity="0.00" />
                    </linearGradient>
                  </defs>

                  <line x1="20" y1={paddingY} x2={svgWidth - 20} y2={paddingY} stroke="var(--color-brand-border)" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="20" y1={svgHeight / 2} x2={svgWidth - 20} y2={svgHeight / 2} stroke="var(--color-brand-border)" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="20" y1={svgHeight - paddingY} x2={svgWidth - 20} y2={svgHeight - paddingY} stroke="var(--color-brand-border)" strokeWidth="0.5" />

                  <path d={areaD} fill="url(#chartGradient)" />
                  <path d={pathD} fill="none" stroke="var(--color-brand-accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

                  {points.map((p, idx) => (
                    <g key={idx} className="group">
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={3}
                        fill="var(--color-brand-surface)"
                        stroke="var(--color-brand-accent)"
                        strokeWidth={1.5}
                      />
                      <text
                        x={p.x}
                        y={p.y - 8}
                        fill="var(--color-brand-text-muted)"
                        fontSize={8}
                        fontWeight="bold"
                        textAnchor="middle"
                        fontFamily="JetBrains Mono"
                      >
                        {p.val > 0 ? `R$${p.val}` : ''}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <div className="flex justify-between px-5 mt-2 text-[9px] text-brand-text-weak font-semibold font-mono select-none">
                {chartDays.map((day, i) => (
                  <span key={i}>{day}</span>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="h-full">
          <Card className="h-full bg-gradient-to-b from-brand-surface to-brand-bg border-blue-500/10 hover:border-blue-500/30 flex flex-col justify-between transition-all duration-300">
            <div>
              <CardHeader className="border-b-0 pb-0">
                <div className="flex items-center gap-2 text-white">
                  <div className="p-1.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400">
                    <Cpu size={14} className="animate-pulse" />
                  </div>
                  <CardTitle className="text-white">AutoNova AI <span className="text-[10px] uppercase font-mono font-bold text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded ml-1 bg-blue-500/5">Advisor</span></CardTitle>
                </div>
              </CardHeader>
              <CardContent className="mt-3.5">
                <p className="text-xs text-brand-text-muted leading-relaxed">
                  Analise seus clientes, serviços e agendamentos reais com o Advisor executivo, que roda localmente sobre os dados já sincronizados.
                </p>
              </CardContent>
            </div>

            <div className="p-5 pt-0">
              <Button
                variant="outline"
                size="sm"
                className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-wider font-mono border-blue-500/20 hover:border-blue-500/40 text-blue-400 hover:bg-blue-500/5 h-[36px]"
                rightIcon={<ArrowRight size={13} />}
                onClick={() => navigateTo('ai')}
              >
                Abrir Advisor Executivo
              </Button>
            </div>
          </Card>
        </div>

      </div>

      {/* --- TODAY'S APPOINTMENTS HIGH-DENSITY TABLE --- */}
      <Card>
        <CardHeader className="mb-0">
          <div>
            <CardTitle>Agenda de Hoje</CardTitle>
            <CardDescription>Lista completa de agendamentos para o dia {todayStr.split('-').reverse().join('/')}.</CardDescription>
          </div>
          <Badge variant="primary">{todayAppointments.length} Serviços</Badge>
        </CardHeader>

        <CardContent className="mt-4">
          {todayAppointments.length === 0 ? (
            <div className="text-center py-10 text-brand-text-muted text-xs">
              Nenhum agendamento marcado para hoje.
            </div>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Horário</TH>
                  <TH>Cliente</TH>
                  <TH>Serviço</TH>
                  <TH>Preço</TH>
                  <TH>Profissional</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Ações</TH>
                </TR>
              </THead>
              <TBody>
                {todayAppointments.map((apt) => {
                  const client = clients.find(c => c.id === apt.clientId);
                  const service = services.find(s => s.id === apt.serviceId);
                  const professional = professionals.find(p => p.id === apt.professionalId);

                  return (
                    <TR key={apt.id}>
                      <TD className="font-mono font-bold text-brand-primary">{apt.time}</TD>
                      <TD>
                        <div className="flex flex-col">
                          <span className="font-semibold text-brand-primary">{client?.name || 'Cliente deletado'}</span>
                          <span className="text-[10px] text-brand-text-muted mt-0.5">{client?.phone}</span>
                        </div>
                      </TD>
                      <TD className="font-semibold text-brand-primary">{service?.name || 'Serviço deletado'}</TD>
                      <TD className="font-mono font-medium">{apt.price !== undefined ? `R$ ${apt.price.toFixed(2)}` : '—'}</TD>
                      <TD className="text-xs font-medium text-brand-text-muted">{professional?.name || 'Não atribuído'}</TD>
                      <TD>
                        <Badge variant={STATUS_COLORS[apt.status]}>
                          {STATUS_LABELS[apt.status]}
                        </Badge>
                      </TD>
                      <TD className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {apt.status === 'agendado' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={pendingStatusIds.has(apt.id)}
                              onClick={() => handleUpdateStatus(apt.id, 'confirmado')}
                            >
                              <CheckCircle2 size={14} className="text-blue-400" />
                            </Button>
                          )}
                          {apt.status === 'confirmado' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={pendingStatusIds.has(apt.id)}
                              onClick={() => handleUpdateStatus(apt.id, 'concluido')}
                            >
                              <Play size={13} className="text-emerald-400" />
                            </Button>
                          )}
                          {apt.status !== 'concluido' && apt.status !== 'cancelado' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={pendingStatusIds.has(apt.id)}
                              onClick={() => handleUpdateStatus(apt.id, 'cancelado')}
                            >
                              <XCircle size={14} className="text-red-400" />
                            </Button>
                          )}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
