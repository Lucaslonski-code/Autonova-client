/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÕES APLICADAS NESTA TELA:
 * - C-01 (crítico): a alteração rápida de status agora funciona, pois
 *   `api.updateAppointment` (services/api.ts) sempre reenvia o objeto
 *   completo exigido pela validação Zod do backend.
 * - A-02 (alto): o formulário de criação agora consulta
 *   GET /profissional/:id/horarios-livres e só permite escolher um horário
 *   realmente livre, em vez de um campo de texto solto.
 * - M-04: durationMinutes/price não fazem mais parte do payload de escrita
 *   (são somente leitura, vindos do Servico já cadastrado).
 * - M-06: a data inicial da agenda usa a data atual real do dispositivo,
 *   não um valor fixo ("2026-07-14") deixado no código.
 * - Status usa diretamente o enum do backend (agendado/confirmado/
 *   cancelado/concluido), sem tradução.
 * - `users`/`User` (Profissional com e-mail/telefone fictícios) foi
 *   substituído por `professionals`/`Professional` (C-08).
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Appointment, Client, Service, Professional } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/Card';
import { Calendar } from '../components/Calendar';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Badge } from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';
import { Modal } from '../components/Modal';
import { useToast } from '../contexts/ToastContext';
import { TableSkeleton } from '../components/Skeleton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { appointmentSchema, AppointmentInput } from '../validators';
import {
  PlusCircle, CheckCircle2, XCircle, Play, CalendarClock
} from 'lucide-react';

function todayISODate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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

export const AppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);

  const [selectedDate, setSelectedDate] = useState(todayISODate());
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingStatusIds, setPendingStatusIds] = useState<Set<string>>(new Set());
  const [freeHours, setFreeHours] = useState<string[]>([]);
  const [isLoadingFreeHours, setIsLoadingFreeHours] = useState(false);

  const { addToast } = useToast();

  const loadData = async () => {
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
      addToast('error', 'Erro', err.message || 'Falha ao carregar dados da agenda.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AppointmentInput>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      date: todayISODate(),
      status: 'agendado'
    }
  });

  const watchedProfessionalId = watch('professionalId');
  const watchedServiceId = watch('serviceId');
  const watchedDate = watch('date');

  // CORREÇÃO A-02: consulta horários realmente livres (GET
  // /profissional/:id/horarios-livres) sempre que profissional, serviço e
  // data estiverem selecionados, em vez de deixar o horário como texto
  // livre sem qualquer validação preventiva.
  useEffect(() => {
    if (!isModalOpen) return;
    // CORREÇÃO (achado adicional encontrado nesta auditoria): o valor de
    // `time` já selecionado podia continuar no formulário mesmo depois de
    // o profissional/serviço/data mudarem, mesmo que esse horário não
    // esteja mais entre os horários livres do novo contexto. Zeramos o
    // campo sempre que qualquer uma dessas três dependências muda, para
    // que o usuário só possa submeter um horário que corresponda ao
    // resultado atual de `getFreeHours`.
    setValue('time', '');
    if (!watchedProfessionalId || !watchedServiceId || !watchedDate) {
      setFreeHours([]);
      return;
    }
    let cancelled = false;
    setIsLoadingFreeHours(true);
    api.getFreeHours(watchedProfessionalId, watchedDate, watchedServiceId)
      .then(hours => { if (!cancelled) setFreeHours(hours); })
      .catch(() => { if (!cancelled) setFreeHours([]); })
      .finally(() => { if (!cancelled) setIsLoadingFreeHours(false); });
    return () => { cancelled = true; };
  }, [isModalOpen, watchedProfessionalId, watchedServiceId, watchedDate]);

  const handleOpenCreateModal = () => {
    reset({
      clientId: '',
      serviceId: '',
      date: selectedDate,
      time: '',
      professionalId: '',
      notes: '',
      status: 'agendado'
    });
    setFreeHours([]);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (data: AppointmentInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla): impede que um
    // duplo clique (ou Enter repetido) no botão "Reservar Horário" dispare
    // duas requisições de criação para o mesmo agendamento.
    if (isSubmitting) return;
    // Salvaguarda adicional: nunca permitir submeter um horário que não
    // esteja entre os horários livres retornados pelo backend para o
    // profissional/serviço/data atualmente selecionados (reforça a
    // correção do achado A-02; a validação definitiva continua sendo
    // sempre a do backend).
    if (freeHours.length > 0 && !freeHours.includes(data.time)) {
      addToast('error', 'Horário indisponível', 'Selecione um horário da lista de horários livres.');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.createAppointment(data);
      addToast('success', 'Agendamento reservado', 'O horário foi inserido com sucesso.');
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível reservar o agendamento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: Appointment['status']) => {
    // CORREÇÃO (auditoria adversarial — clique duplicado em ação de
    // status): ignora cliques repetidos no mesmo agendamento enquanto a
    // requisição anterior ainda está em andamento, evitando duas
    // requisições PUT concorrentes para o mesmo id.
    if (pendingStatusIds.has(id)) return;
    setPendingStatusIds(prev => new Set(prev).add(id));
    try {
      await api.updateAppointment(id, { status });
      addToast('success', 'Agenda atualizada', `O status foi alterado para ${STATUS_LABELS[status]}.`);
      await loadData();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível alterar status.');
    } finally {
      setPendingStatusIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Filter list by selected date and status filters
  const dateFiltered = appointments.filter(a => a.date === selectedDate);
  const finalFiltered = statusFilter === 'all'
    ? dateFiltered
    : dateFiltered.filter(a => a.status === statusFilter);

  // List of highlighted dates for calendar (any date that has appointments)
  const highlightedDates = Array.from(new Set(appointments.map(a => a.date)));

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Agenda & Reservas</h1>
          <p className="text-xs text-brand-text-muted mt-0.5">Veja seus horários reservados, administre atendimentos ativos e configure o status das sessões.</p>
        </div>
        <Button variant="primary" size="sm" leftIcon={<PlusCircle size={14} />} onClick={handleOpenCreateModal}>
          Reservar Horário
        </Button>
      </div>

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left Side: Calendar control & status quick filters */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <Calendar
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
            highlightedDates={highlightedDates}
          />

          <Card>
            <CardHeader className="border-b-0 pb-0 mb-3">
              <CardTitle className="text-xs uppercase font-mono tracking-wider font-bold text-brand-text-muted">Filtrar por Status</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1.5">
              {[
                { id: 'all', label: 'Todos os agendamentos' },
                { id: 'agendado', label: 'Pendentes de aprovação' },
                { id: 'confirmado', label: 'Confirmados para o dia' },
                { id: 'concluido', label: 'Finalizados (Faturados)' },
                { id: 'cancelado', label: 'Cancelados / Desmarcados' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`
                    w-full text-left px-3 py-2 text-xs font-semibold rounded-md transition-all
                    ${statusFilter === opt.id
                      ? 'bg-brand-border/40 text-brand-primary font-bold'
                      : 'text-brand-text-muted hover:text-brand-primary hover:bg-brand-surface/50'}
                  `}
                >
                  {opt.label}
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Appointment listings for the date */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <Card>
            <CardHeader className="mb-0">
              <div>
                <CardTitle>
                  Atendimentos para {selectedDate.split('-').reverse().join('/')}
                </CardTitle>
                <CardDescription>
                  Listando {finalFiltered.length} reservas correspondendo aos filtros nesta data.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="mt-4">
              {isLoading ? (
                <TableSkeleton rows={4} cols={5} />
              ) : finalFiltered.length === 0 ? (
                <div className="text-center py-14 text-brand-text-muted text-xs flex flex-col items-center gap-3">
                  <CalendarClock size={24} className="text-brand-text-muted/40" />
                  <span>Sem agendamentos registrados para esta seleção.</span>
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
                    {finalFiltered.map((apt) => {
                      const client = clients.find(c => c.id === apt.clientId);
                      const service = services.find(s => s.id === apt.serviceId);
                      const staff = professionals.find(p => p.id === apt.professionalId);

                      return (
                        <TR key={apt.id}>
                          <TD className="font-mono font-bold text-brand-primary">{apt.time}</TD>
                          <TD>
                            <div className="flex flex-col">
                              <span className="font-bold text-brand-primary">{client?.name || 'Cliente deletado'}</span>
                              <span className="text-[10px] text-brand-text-muted mt-0.5">{client?.phone}</span>
                            </div>
                          </TD>
                          <TD>
                            <div className="flex flex-col">
                              <span className="font-semibold text-brand-primary text-xs">{service?.name || 'Serviço deletado'}</span>
                              {apt.durationMinutes !== undefined && (
                                <span className="text-[10px] text-brand-text-muted mt-0.5 font-mono">{apt.durationMinutes} min</span>
                              )}
                            </div>
                          </TD>
                          <TD className="font-mono font-semibold text-brand-primary">
                            {apt.price !== undefined ? `R$ ${apt.price.toFixed(2)}` : '—'}
                          </TD>
                          <TD className="text-xs font-semibold text-brand-text-muted">{staff?.name || 'Não atribuído'}</TD>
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

      </div>

      {/* Reservation Dialog Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Reservar Atendimento"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} disabled={isSubmitting} onClick={handleSubmit(handleFormSubmit)}>Reservar Horário</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4">
          <Select
            {...register('clientId')}
            label="Selecione o Cliente"
            options={[
              { value: '', label: 'Escolha um cliente da base...' },
              ...clients.map(c => ({ value: c.id, label: `${c.name} (${c.phone})` }))
            ]}
            error={errors.clientId?.message}
          />

          <Select
            {...register('serviceId')}
            label="Selecione o Serviço / Procedimento"
            options={[
              { value: '', label: 'Escolha um serviço do catálogo...' },
              ...services.map(s => ({ value: s.id, label: `${s.name} (R$ ${s.price.toFixed(2)})` }))
            ]}
            error={errors.serviceId?.message}
          />

          <Select
            {...register('professionalId')}
            label="Profissional Atendente"
            options={[
              { value: '', label: 'Selecione o profissional...' },
              ...professionals.map(p => ({ value: p.id, label: p.name }))
            ]}
            error={errors.professionalId?.message}
          />

          <Input
            {...register('date')}
            label="Data da sessão"
            type="date"
            error={errors.date?.message}
          />

          {/* CORREÇÃO A-02: horário só pode ser escolhido dentre os
              horários realmente livres retornados pelo backend, uma vez
              que profissional/serviço/data estejam selecionados. */}
          {watchedProfessionalId && watchedServiceId && watchedDate ? (
            <Select
              {...register('time')}
              label={isLoadingFreeHours ? 'Consultando horários livres...' : 'Horário disponível'}
              options={[
                { value: '', label: isLoadingFreeHours ? 'Carregando...' : (freeHours.length ? 'Selecione um horário livre...' : 'Nenhum horário livre nesta data') },
                ...freeHours.map(h => ({ value: h, label: h }))
              ]}
              disabled={isLoadingFreeHours || freeHours.length === 0}
              error={errors.time?.message}
            />
          ) : (
            <Select
              label="Horário"
              options={[{ value: '', label: 'Selecione cliente, serviço e profissional antes de escolher o horário' }]}
              disabled
            />
          )}

          <Input
            {...register('notes')}
            label="Recomendações / Notas adicionais"
            placeholder="Alergias, solicitações extras de toalhas quentes, café, etc."
            error={errors.notes?.message}
          />
        </form>
      </Modal>
    </div>
  );
};
