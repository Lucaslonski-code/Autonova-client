/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * NOVA TELA (correção do achado A-01): os métodos de CRUD para
 * `Disponibilidade` (horário de trabalho semanal) e `BloqueioProfissional`
 * (férias/folgas) já existiam, corretos, em services/api.ts, mas nenhuma
 * tela os consumia. Esta página implementa as duas telas de gestão que
 * faltavam, reutilizando esses métodos sem alterá-los.
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Professional, Availability as AvailabilityType, Block } from '../types';
import { Card, CardContent } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';
import { Tabs } from '../components/Tabs';
import { Modal } from '../components/Modal';
import { Alert } from '../components/Alert';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { TableSkeleton } from '../components/Skeleton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { availabilitySchema, AvailabilityInput, blockSchema, BlockInput } from '../validators';
import { PlusCircle, Trash2, Clock8, CalendarOff } from 'lucide-react';

const WEEKDAY_LABELS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

export const AvailabilityPage: React.FC = () => {
  // Correção de autorização (verificação Fase 3.6): POST/PUT/DELETE de
  // Disponibilidade e BloqueioProfissional exigem `adminOnly` no backend
  // (disponibilidadeRoutes.js / bloqueioProfissionalRoutes.js). A tela
  // agora oculta as ações de escrita para quem não é admin/superadmin, em
  // vez de deixar o usuário comum tentar e receber "Não encontrado" (404,
  // resposta padrão de adminOnly.js para não autorizados).
  const { currentUser } = useAuth();
  const canManage = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [selectedProfessionalId, setSelectedProfessionalId] = useState('');
  const [activeTab, setActiveTab] = useState<'availability' | 'blocks'>('availability');

  const [availabilities, setAvailabilities] = useState<AvailabilityType[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAvailModalOpen, setIsAvailModalOpen] = useState(false);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [isSubmittingAvail, setIsSubmittingAvail] = useState(false);
  const [isSubmittingBlock, setIsSubmittingBlock] = useState(false);

  const { addToast } = useToast();

  const loadProfessionals = async () => {
    try {
      const data = await api.getProfessionals();
      setProfessionals(data);
      if (data.length > 0 && !selectedProfessionalId) {
        setSelectedProfessionalId(data[0].id);
      }
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao carregar profissionais.');
    }
  };

  const loadScheduleData = async (professionalId: string, isCurrent: () => boolean) => {
    if (!professionalId) return;
    setIsLoading(true);
    try {
      const [avail, blks] = await Promise.all([
        api.getAvailabilities(professionalId),
        api.getBlocks(professionalId)
      ]);
      // CORREÇÃO (auditoria adversarial — resposta fora de ordem): se o
      // profissional selecionado já mudou novamente enquanto esta
      // requisição estava em andamento, descarta o resultado em vez de
      // sobrescrever o estado com dados de um profissional que não é mais
      // o exibido na tela.
      if (!isCurrent()) return;
      setAvailabilities(avail);
      setBlocks(blks);
    } catch (err: any) {
      if (!isCurrent()) return;
      addToast('error', 'Erro', err.message || 'Falha ao carregar a agenda do profissional.');
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  };

  useEffect(() => { loadProfessionals(); }, []);
  useEffect(() => {
    if (!selectedProfessionalId) return;
    let cancelled = false;
    loadScheduleData(selectedProfessionalId, () => !cancelled);
    return () => { cancelled = true; };
  }, [selectedProfessionalId]);

  // --- Disponibilidade (horário semanal) ---
  const availForm = useForm<AvailabilityInput>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: { professionalId: '', dayOfWeek: 1, startTime: '09:00', endTime: '18:00' }
  });

  const handleOpenAvailModal = () => {
    availForm.reset({ professionalId: selectedProfessionalId, dayOfWeek: 1, startTime: '09:00', endTime: '18:00' });
    setIsAvailModalOpen(true);
  };

  const handleCreateAvailability = async (data: AvailabilityInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla)
    if (isSubmittingAvail) return;
    setIsSubmittingAvail(true);
    try {
      await api.createAvailability(data);
      addToast('success', 'Disponibilidade adicionada', 'O horário de trabalho foi registrado.');
      setIsAvailModalOpen(false);
      await loadScheduleData(selectedProfessionalId, () => true);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível registrar a disponibilidade.');
    } finally {
      setIsSubmittingAvail(false);
    }
  };

  const handleDeleteAvailability = async (id: string) => {
    if (!window.confirm('Remover este horário de disponibilidade?')) return;
    try {
      await api.deleteAvailability(id);
      addToast('success', 'Disponibilidade removida', 'O horário foi removido.');
      await loadScheduleData(selectedProfessionalId, () => true);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível remover a disponibilidade.');
    }
  };

  // --- Bloqueios (férias/folgas) ---
  const blockForm = useForm<BlockInput>({
    resolver: zodResolver(blockSchema),
    defaultValues: { professionalId: '', startDate: '', endDate: '', reason: '' }
  });

  const handleOpenBlockModal = () => {
    blockForm.reset({ professionalId: selectedProfessionalId, startDate: '', endDate: '', reason: '' });
    setIsBlockModalOpen(true);
  };

  const handleCreateBlock = async (data: BlockInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla)
    if (isSubmittingBlock) return;
    setIsSubmittingBlock(true);
    try {
      await api.createBlock(data);
      addToast('success', 'Bloqueio adicionado', 'O período de indisponibilidade foi registrado.');
      setIsBlockModalOpen(false);
      await loadScheduleData(selectedProfessionalId, () => true);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível registrar o bloqueio.');
    } finally {
      setIsSubmittingBlock(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    if (!window.confirm('Remover este bloqueio?')) return;
    try {
      await api.deleteBlock(id);
      addToast('success', 'Bloqueio removido', 'O período foi removido.');
      await loadScheduleData(selectedProfessionalId, () => true);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível remover o bloqueio.');
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Disponibilidade</h1>
        <p className="text-xs text-brand-text-muted mt-0.5">Configure o horário de trabalho semanal e registre férias/folgas de cada profissional.</p>
      </div>

      {professionals.length === 0 ? (
        <Alert variant="warning" title="Nenhum profissional cadastrado" description='Cadastre ao menos um profissional em "Profissionais" antes de configurar a disponibilidade.' />
      ) : (
        <>
          <Card className="py-3 px-4">
            <Select
              label="Profissional"
              value={selectedProfessionalId}
              onChange={(e) => setSelectedProfessionalId(e.target.value)}
              options={professionals.map(p => ({ value: p.id, label: p.name }))}
            />
          </Card>

          <Tabs
            tabs={[
              { id: 'availability', label: 'Horário Semanal', icon: <Clock8 size={14} /> },
              { id: 'blocks', label: 'Férias e Folgas', icon: <CalendarOff size={14} /> },
            ]}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id as 'availability' | 'blocks')}
          />

          {activeTab === 'availability' ? (
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-brand-primary">Horários de trabalho</h3>
                {canManage && (
                  <Button variant="primary" size="sm" leftIcon={<PlusCircle size={14} />} onClick={handleOpenAvailModal}>
                    Adicionar Horário
                  </Button>
                )}
              </div>
              {isLoading ? (
                <TableSkeleton rows={3} cols={4} />
              ) : availabilities.length === 0 ? (
                <div className="text-center py-10 text-brand-text-muted text-xs">Nenhum horário configurado para este profissional.</div>
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Dia da Semana</TH>
                      <TH>Início</TH>
                      <TH>Fim</TH>
                      <TH className="text-right">Ações</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {availabilities.map(a => (
                      <TR key={a.id}>
                        <TD className="font-semibold text-brand-primary">{WEEKDAY_LABELS[a.dayOfWeek]}</TD>
                        <TD className="font-mono">{a.startTime}</TD>
                        <TD className="font-mono">{a.endTime}</TD>
                        <TD className="text-right">
                          {canManage && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleDeleteAvailability(a.id)}>
                              <Trash2 size={14} className="text-red-400 hover:text-red-300" />
                            </Button>
                          )}
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </Card>
          ) : (
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-brand-primary">Férias e folgas</h3>
                {canManage && (
                  <Button variant="primary" size="sm" leftIcon={<PlusCircle size={14} />} onClick={handleOpenBlockModal}>
                    Adicionar Bloqueio
                  </Button>
                )}
              </div>
              {isLoading ? (
                <TableSkeleton rows={3} cols={4} />
              ) : blocks.length === 0 ? (
                <div className="text-center py-10 text-brand-text-muted text-xs">Nenhum bloqueio registrado para este profissional.</div>
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Início</TH>
                      <TH>Fim</TH>
                      <TH>Motivo</TH>
                      <TH className="text-right">Ações</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {blocks.map(b => (
                      <TR key={b.id}>
                        <TD className="font-mono">{b.startDate}</TD>
                        <TD className="font-mono">{b.endDate}</TD>
                        <TD className="text-xs text-brand-text-muted">{b.reason || '—'}</TD>
                        <TD className="text-right">
                          {canManage && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleDeleteBlock(b.id)}>
                              <Trash2 size={14} className="text-red-400 hover:text-red-300" />
                            </Button>
                          )}
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </Card>
          )}
        </>
      )}

      {/* Modal: nova disponibilidade */}
      <Modal
        isOpen={isAvailModalOpen}
        onClose={() => setIsAvailModalOpen(false)}
        title="Novo Horário de Trabalho"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsAvailModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" isLoading={isSubmittingAvail} disabled={isSubmittingAvail} onClick={availForm.handleSubmit(handleCreateAvailability)}>Salvar</Button>
          </>
        }
      >
        <form onSubmit={availForm.handleSubmit(handleCreateAvailability)} className="flex flex-col gap-4">
          <Select
            {...availForm.register('dayOfWeek', { valueAsNumber: true })}
            label="Dia da semana"
            options={WEEKDAY_LABELS.map((label, idx) => ({ value: String(idx), label }))}
            error={availForm.formState.errors.dayOfWeek?.message}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              {...availForm.register('startTime')}
              label="Horário de início"
              type="time"
              error={availForm.formState.errors.startTime?.message}
            />
            <Input
              {...availForm.register('endTime')}
              label="Horário de término"
              type="time"
              error={availForm.formState.errors.endTime?.message}
            />
          </div>
        </form>
      </Modal>

      {/* Modal: novo bloqueio */}
      <Modal
        isOpen={isBlockModalOpen}
        onClose={() => setIsBlockModalOpen(false)}
        title="Novo Bloqueio (Férias/Folga)"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsBlockModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" isLoading={isSubmittingBlock} disabled={isSubmittingBlock} onClick={blockForm.handleSubmit(handleCreateBlock)}>Salvar</Button>
          </>
        }
      >
        <form onSubmit={blockForm.handleSubmit(handleCreateBlock)} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              {...blockForm.register('startDate')}
              label="Data de início"
              type="date"
              error={blockForm.formState.errors.startDate?.message}
            />
            <Input
              {...blockForm.register('endDate')}
              label="Data de término"
              type="date"
              error={blockForm.formState.errors.endDate?.message}
            />
          </div>
          <Input
            {...blockForm.register('reason')}
            label="Motivo (opcional)"
            placeholder="ex: Férias, consulta médica, etc."
            error={blockForm.formState.errors.reason?.message}
          />
        </form>
      </Modal>
    </div>
  );
};
