/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÃO DO ACHADO C-05: removidos os campos `address`, `document` e
 * `subdomain` — o Model Empresa do backend não tem esses campos; eram
 * exibidos com valores fixos fabricados e qualquer edição era descartada
 * silenciosamente antes mesmo de sair do formulário.
 * CORREÇÃO DO ACHADO A-09: os módulos contratados (Agenda/Pedidos) agora
 * são exibidos, lidos diretamente de Empresa.modulos.
 */

import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { companySchema, CompanyInput } from '../validators';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useToast } from '../contexts/ToastContext';
import { Building, Tag, Layers, CheckCircle, XCircle } from 'lucide-react';

const SEGMENT_LABELS: Record<string, string> = {
  barbearia: 'Barbearia', salao: 'Salão de Beleza', clinica: 'Clínica Médica / Estética',
  petshop: 'Petshop', restaurante: 'Restaurante', pizzaria: 'Pizzaria',
  hamburgueria: 'Hamburgueria', lanchonete: 'Lanchonete', cafeteria: 'Cafeteria',
  hotel: 'Hotel / Pousada', academia: 'Academia', oficina: 'Oficina Mecânica / Estética Automotiva',
  outro: 'Outro Segmento',
};

export const SettingsPage: React.FC = () => {
  const [isPending, setIsPending] = useState(false);
  const { activeCompany, updateCompany } = useAuth();
  const { addToast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CompanyInput>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: activeCompany?.name || '',
      phone: activeCompany?.phone || '',
      email: activeCompany?.email || '',
    }
  });

  const onSubmit = async (data: CompanyInput) => {
    setIsPending(true);
    try {
      await updateCompany(data);
    } catch {
      // Erro já tratado no AuthContext (toast)
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Configurações Gerais</h1>
        <p className="text-xs text-brand-text-muted mt-0.5">Gerencie os dados cadastrais da empresa.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* Left column info */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="border-b-0 pb-0 mb-3">
              <div className="flex items-center gap-2 text-brand-primary">
                <Tag size={15} />
                <CardTitle>Segmento</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-xs text-brand-text-muted leading-relaxed">
              <p>Definido no cadastro inicial da empresa.</p>
              <Badge variant="secondary">{SEGMENT_LABELS[activeCompany?.segment || 'outro']}</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b-0 pb-0 mb-3">
              <div className="flex items-center gap-2 text-brand-primary">
                <Layers size={15} />
                <CardTitle>Módulos Contratados</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-xs text-brand-text-muted leading-relaxed">
              <div className="flex items-center justify-between">
                <span>Agenda</span>
                {activeCompany?.modulos.agenda
                  ? <span className="flex items-center gap-1 text-emerald-400 font-semibold"><CheckCircle size={12} /> Ativo</span>
                  : <span className="flex items-center gap-1 text-red-400 font-semibold"><XCircle size={12} /> Desabilitado</span>}
              </div>
              <div className="flex items-center justify-between">
                <span>Pedidos</span>
                {activeCompany?.modulos.pedidos
                  ? <span className="flex items-center gap-1 text-emerald-400 font-semibold"><CheckCircle size={12} /> Ativo</span>
                  : <span className="flex items-center gap-1 text-red-400 font-semibold"><XCircle size={12} /> Desabilitado</span>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Cadastro da Empresa</CardTitle>
                <CardDescription>Nome, telefone e e-mail de contato da empresa.</CardDescription>
              </div>
            </CardHeader>

            <CardContent className="mt-4">
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <Input
                  {...register('name')}
                  label="Nome da empresa"
                  placeholder="ex: AutoNova Barber & Spa"
                  leftIcon={<Building size={16} />}
                  error={errors.name?.message}
                  disabled={isPending}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    {...register('phone')}
                    label="Telefone comercial"
                    placeholder="(11) 99999-9999"
                    error={errors.phone?.message}
                    disabled={isPending}
                  />
                  <Input
                    {...register('email')}
                    label="E-mail de suporte comercial"
                    placeholder="suporte@empresa.com"
                    type="email"
                    error={errors.email?.message}
                    disabled={isPending}
                  />
                </div>

                <p className="text-[10px] text-brand-text-muted">
                  Endereço, CNPJ e subdomínio não estão disponíveis: o backend atual não persiste esses campos para a empresa.
                </p>

                <div className="flex justify-end border-t border-brand-border pt-4 mt-2">
                  <Button type="submit" isLoading={isPending} size="sm">
                    Gravar Configurações
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
};
