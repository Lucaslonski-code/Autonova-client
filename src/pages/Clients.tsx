/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Client } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/Card';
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
import { clientSchema, ClientInput } from '../validators';
import { Search, UserPlus, FileEdit, Trash2, Phone, Mail } from 'lucide-react';

export const ClientsPage: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const { addToast } = useToast();

  const loadClients = async () => {
    setIsLoading(true);
    try {
      const data = await api.getClients();
      setClients(data);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao carregar lista de clientes.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
  });

  const handleOpenCreateModal = () => {
    setEditingClient(null);
    reset({
      name: '',
      email: '',
      phone: '',
      status: 'active'
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (client: Client) => {
    setEditingClient(client);
    setValue('name', client.name);
    setValue('email', client.email || '');
    setValue('phone', client.phone);
    setValue('status', client.status);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (data: ClientInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla)
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (editingClient) {
        await api.updateClient(editingClient.id, data);
        addToast('success', 'Cadastro atualizado', `Os dados de ${data.name} foram salvos.`);
      } else {
        await api.createClient(data);
        addToast('success', 'Cliente cadastrado', `${data.name} foi adicionado à base.`);
      }
      setIsModalOpen(false);
      await loadClients();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível salvar os dados do cliente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClient = async (id: string, name: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o cadastro de ${name}?`)) return;
    try {
      await api.deleteClient(id);
      addToast('success', 'Cadastro removido', `${name} foi deletado com sucesso.`);
      await loadClients();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível excluir o cadastro.');
    }
  };

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Clientes</h1>
          <p className="text-xs text-brand-text-muted mt-0.5">Gerencie os registros cadastrais de clientes (nome, telefone, e-mail e status).</p>
        </div>
        <Button variant="primary" size="sm" leftIcon={<UserPlus size={14} />} onClick={handleOpenCreateModal}>
          Adicionar Cliente
        </Button>
      </div>

      {/* Filter and search bar */}
      <Card className="py-3 px-4">
        <div className="flex items-center gap-3 w-full">
          <Search size={15} className="text-brand-text-muted shrink-0" />
          <input
            type="text"
            placeholder="Filtrar por nome, telefone ou e-mail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent border-none text-xs text-brand-primary outline-none placeholder:text-brand-text-weak w-full"
          />
        </div>
      </Card>

      {/* Client Records Table */}
      <Card>
        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredClients.length === 0 ? (
          <div className="text-center py-12 text-brand-text-muted text-xs">
            Nenhum cliente cadastrado correspondendo aos filtros.
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Cliente</TH>
                <TH>Contato</TH>
                <TH>Status</TH>
                <TH className="text-right">Ações</TH>
              </TR>
            </THead>
            <TBody>
              {filteredClients.map((c) => (
                <TR key={c.id}>
                  <TD>
                    <span className="font-bold text-brand-primary text-sm">{c.name}</span>
                  </TD>
                  <TD>
                    <div className="flex flex-col gap-0.5 text-xs text-brand-text-muted">
                      <span className="flex items-center gap-1"><Phone size={10} /> {c.phone}</span>
                      {c.email && <span className="flex items-center gap-1 truncate max-w-[150px]"><Mail size={10} /> {c.email}</span>}
                    </div>
                  </TD>
                  <TD>
                    <Badge variant={c.status === 'active' ? 'success' : 'secondary'}>
                      {c.status === 'active' ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleOpenEditModal(c)}>
                        <FileEdit size={14} className="text-brand-text-muted hover:text-brand-primary" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleDeleteClient(c.id, c.name)}>
                        <Trash2 size={14} className="text-red-400 hover:text-red-300" />
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      {/* Form Dialog Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingClient ? `Editar Cadastro: ${editingClient.name}` : 'Cadastrar Novo Cliente'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} disabled={isSubmitting} onClick={handleSubmit(handleFormSubmit)}>Gravar Registro</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4">
          <Input
            {...register('name')}
            label="Nome do cliente"
            placeholder="Nome completo ou razão social"
            error={errors.name?.message}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              {...register('phone')}
              label="Telefone de contato"
              placeholder="(11) 99999-9999"
              error={errors.phone?.message}
            />
            <Input
              {...register('email')}
              label="E-mail"
              placeholder="exemplo@empresa.com"
              type="email"
              error={errors.email?.message}
            />
          </div>

          <Select
            {...register('status')}
            label="Status do cadastro"
            options={[
              { value: 'active', label: 'Ativo' },
              { value: 'inactive', label: 'Inativo' }
            ]}
            error={errors.status?.message}
          />
          <p className="text-[10px] text-brand-text-muted -mt-2">
            Documento e anotações não estão disponíveis: o backend atual não persiste esses campos para clientes.
          </p>
        </form>
      </Modal>
    </div>
  );
};
