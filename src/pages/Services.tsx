/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Service } from '../types';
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
import { serviceSchema, ServiceInput } from '../validators';
import { Search, PlusCircle, FileEdit, Trash2, Clock, DollarSign } from 'lucide-react';

export const ServicesPage: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const { addToast } = useToast();

  const loadServices = async () => {
    setIsLoading(true);
    try {
      const data = await api.getServices();
      setServices(data);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao sincronizar catálogo de serviços.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ServiceInput>({
    resolver: zodResolver(serviceSchema),
  });

  const handleOpenCreateModal = () => {
    setEditingService(null);
    reset({
      name: '',
      description: '',
      durationMinutes: 30,
      price: 50.00,
      status: 'active'
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (srv: Service) => {
    setEditingService(srv);
    setValue('name', srv.name);
    setValue('description', srv.description);
    setValue('durationMinutes', srv.durationMinutes);
    setValue('price', srv.price);
    setValue('status', srv.status);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (data: ServiceInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla)
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (editingService) {
        await api.updateService(editingService.id, data);
        addToast('success', 'Serviço atualizado', `As alterações de ${data.name} foram salvas.`);
      } else {
        await api.createService(data);
        addToast('success', 'Serviço adicionado', `${data.name} foi gravado com sucesso.`);
      }
      setIsModalOpen(false);
      await loadServices();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível gravar o serviço.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteService = async (id: string, name: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o serviço ${name}?`)) return;
    try {
      await api.deleteService(id);
      addToast('success', 'Serviço excluído', `${name} foi removido com sucesso.`);
      await loadServices();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível excluir o serviço.');
    }
  };

  const filteredServices = services.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Catálogo de Serviços</h1>
          <p className="text-xs text-brand-text-muted mt-0.5">Organize seu catálogo de procedimentos, tempo de execução média e preços sugeridos.</p>
        </div>
        <Button variant="primary" size="sm" leftIcon={<PlusCircle size={14} />} onClick={handleOpenCreateModal}>
          Adicionar Serviço
        </Button>
      </div>

      {/* Filter and search bar */}
      <Card className="py-3 px-4">
        <div className="flex items-center gap-3 w-full">
          <Search size={15} className="text-brand-text-muted shrink-0" />
          <input
            type="text"
            placeholder="Filtrar por nome ou descrição do serviço..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent border-none text-xs text-brand-primary outline-none placeholder:text-brand-text-weak w-full"
          />
        </div>
      </Card>

      {/* Services Grid or Table */}
      <Card>
        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-12 text-brand-text-muted text-xs">
            Nenhum serviço correspondendo aos critérios de filtro.
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Serviço / Procedimento</TH>
                <TH>Duração Média</TH>
                <TH>Preço de Venda</TH>
                <TH>Status</TH>
                <TH className="text-right">Ações</TH>
              </TR>
            </THead>
            <TBody>
              {filteredServices.map((srv) => (
                <TR key={srv.id}>
                  <TD>
                    <div className="flex flex-col max-w-sm">
                      <span className="font-bold text-brand-primary text-sm">{srv.name}</span>
                      <span className="text-xs text-brand-text-muted leading-relaxed mt-0.5">{srv.description}</span>
                    </div>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-1.5 text-xs text-brand-text-muted font-mono font-medium">
                      <Clock size={12} />
                      <span>{srv.durationMinutes} minutos</span>
                    </div>
                  </TD>
                  <TD className="font-mono font-bold text-brand-primary">R$ {srv.price.toFixed(2)}</TD>
                  <TD>
                    <Badge variant={srv.status === 'active' ? 'success' : 'secondary'}>
                      {srv.status === 'active' ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleOpenEditModal(srv)}>
                        <FileEdit size={14} className="text-brand-text-muted hover:text-brand-primary" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleDeleteService(srv.id, srv.name)}>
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

      {/* Editor Modal overlay */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingService ? `Editar Serviço: ${editingService.name}` : 'Cadastrar Novo Serviço'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} disabled={isSubmitting} onClick={handleSubmit(handleFormSubmit)}>Salvar Procedimento</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4">
          <Input
            {...register('name')}
            label="Nome do serviço / procedimento"
            placeholder="ex: Combo Corte de Cabelo + Barba"
            error={errors.name?.message}
          />

          <Input
            {...register('description')}
            label="Descrição detalhada"
            placeholder="Descreva as etapas, diferenciais e produtos aplicados neste serviço..."
            error={errors.description?.message}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              {...register('durationMinutes')}
              label="Duração (em minutos)"
              placeholder="ex: 45"
              type="number"
              leftIcon={<Clock size={16} />}
              error={errors.durationMinutes?.message}
            />
            <Input
              {...register('price')}
              label="Preço cobrado (R$)"
              placeholder="ex: 80.00"
              type="number"
              step="0.01"
              leftIcon={<DollarSign size={16} />}
              error={errors.price?.message}
            />
          </div>

          <Select
            {...register('status')}
            label="Status no catálogo"
            options={[
              { value: 'active', label: 'Ativo' },
              { value: 'inactive', label: 'Inativo' }
            ]}
            error={errors.status?.message}
          />
          <p className="text-[10px] text-brand-text-muted -mt-2">
            Categoria não está disponível: o backend atual não persiste esse campo para serviços.
          </p>
        </form>
      </Modal>
    </div>
  );
};
