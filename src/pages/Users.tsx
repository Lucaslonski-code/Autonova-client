/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÃO DO ACHADO C-08: esta tela gerencia exclusivamente a entidade
 * `Profissional` do backend (prestador de serviço agendável — empresaId,
 * nome, ativo). Ela NÃO é uma tela de contas de acesso/login: e-mail,
 * telefone e papel de acesso foram removidos porque o Model Profissional
 * não suporta esses campos (eram descartados silenciosamente pelo modo
 * strict do Mongoose, e o e-mail/telefone exibidos eram fabricados no
 * cliente). Para gestão de contas de acesso reais (Usuario, com papel de
 * admin/superadmin), veja a tela "Contas de Acesso" (/accounts).
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Professional } from '../types';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Badge } from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';
import { Modal } from '../components/Modal';
import { Alert } from '../components/Alert';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { TableSkeleton } from '../components/Skeleton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { professionalSchema, ProfessionalInput } from '../validators';
import { Search, UserPlus, FileEdit, Trash2 } from 'lucide-react';

export const UsersPage: React.FC = () => {
  // Correção de autorização (verificação Fase 3.6): POST/PUT/DELETE de
  // Profissional exigem `adminOnly` no backend (profissionalRoutes.js).
  // Ações de escrita são ocultadas para quem não é admin/superadmin.
  const { currentUser } = useAuth();
  const canManage = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState<Professional | null>(null);

  const { addToast } = useToast();

  const loadProfessionals = async () => {
    setIsLoading(true);
    try {
      const data = await api.getProfessionals();
      setProfessionals(data);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao sincronizar profissionais.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfessionals();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ProfessionalInput>({
    resolver: zodResolver(professionalSchema),
  });

  const handleOpenCreateModal = () => {
    setEditingProfessional(null);
    reset({ name: '', status: 'active' });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: Professional) => {
    setEditingProfessional(p);
    setValue('name', p.name);
    setValue('status', p.status);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (data: ProfessionalInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla)
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (editingProfessional) {
        await api.updateProfessional(editingProfessional.id, data);
        addToast('success', 'Profissional atualizado', `As alterações de ${data.name} foram salvas.`);
      } else {
        await api.createProfessional(data);
        addToast('success', 'Profissional adicionado', `${data.name} foi integrado à equipe.`);
      }
      setIsModalOpen(false);
      await loadProfessionals();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível gravar o profissional.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProfessional = async (id: string, name: string) => {
    if (!window.confirm(`Deseja remover ${name} da equipe?`)) return;
    try {
      await api.deleteProfessional(id);
      addToast('success', 'Profissional removido', `${name} foi descadastrado da unidade.`);
      await loadProfessionals();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível remover o profissional.');
    }
  };

  const filteredProfessionals = professionals.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Profissionais</h1>
          <p className="text-xs text-brand-text-muted mt-0.5">Gerencie os prestadores de serviço agendáveis. Para contas de acesso ao sistema, use "Contas de Acesso".</p>
        </div>
        <Button variant="primary" size="sm" leftIcon={<UserPlus size={14} />} onClick={handleOpenCreateModal} disabled={!canManage}>
          Novo Profissional
        </Button>
      </div>

      <Alert
        variant="info"
        title="Sobre esta tela"
        description={canManage
          ? 'O backend só armazena nome e status ativo/inativo para cada profissional. E-mail, telefone e nível de acesso não são suportados por este cadastro — utilize "Contas de Acesso" para gerenciar quem pode entrar no painel.'
          : 'Apenas administradores podem criar, editar ou remover profissionais. Você pode visualizar a lista normalmente.'}
      />

      {/* Filter and search bar */}
      <Card className="py-3 px-4">
        <div className="flex items-center gap-3 w-full">
          <Search size={15} className="text-brand-text-muted shrink-0" />
          <input
            type="text"
            placeholder="Filtrar por nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent border-none text-xs text-brand-primary outline-none placeholder:text-brand-text-weak w-full"
          />
        </div>
      </Card>

      {/* Team table */}
      <Card>
        {isLoading ? (
          <TableSkeleton rows={4} cols={3} />
        ) : filteredProfessionals.length === 0 ? (
          <div className="text-center py-12 text-brand-text-muted text-xs">
            Nenhum profissional correspondente aos filtros.
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Profissional</TH>
                <TH>Status</TH>
                <TH className="text-right">Ações</TH>
              </TR>
            </THead>
            <TBody>
              {filteredProfessionals.map((p) => (
                <TR key={p.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-border flex items-center justify-center font-bold text-xs text-brand-primary font-mono shrink-0">
                        {p.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </div>
                      <span className="font-bold text-brand-primary text-sm">{p.name}</span>
                    </div>
                  </TD>
                  <TD>
                    <Badge variant={p.status === 'active' ? 'success' : 'secondary'}>
                      {p.status === 'active' ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    {canManage && (
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleOpenEditModal(p)}>
                          <FileEdit size={14} className="text-brand-text-muted hover:text-brand-primary" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleDeleteProfessional(p.id, p.name)}>
                          <Trash2 size={14} className="text-red-400 hover:text-red-300" />
                        </Button>
                      </div>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      {/* Editor Modal overlay */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProfessional ? `Editar Profissional: ${editingProfessional.name}` : 'Registrar Novo Profissional'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} disabled={isSubmitting} onClick={handleSubmit(handleFormSubmit)}>Salvar Cadastro</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4">
          <Input
            {...register('name')}
            label="Nome completo do profissional"
            placeholder="ex: Bruno Martins de Oliveira"
            error={errors.name?.message}
          />
          <Select
            {...register('status')}
            label="Status"
            options={[
              { value: 'active', label: 'Ativo' },
              { value: 'inactive', label: 'Inativo' }
            ]}
            error={errors.status?.message}
          />
        </form>
      </Modal>
    </div>
  );
};
