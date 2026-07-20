/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { registerSchema, RegisterInput } from '../validators';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Button } from '../components/Button';
import { useNavigation } from '../contexts/NavigationContext';
import { User, Mail, Lock, Building2 } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const [isPending, setIsPending] = useState(false);
  
  const { register: signup } = useAuth();
  const { navigateTo } = useNavigation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterInput) => {
    setIsPending(true);
    try {
      await signup(data.name, data.email, data.companyName, data.segment, data.password);
    } catch {
      // Error handles in context toast
    } finally {
      setIsPending(false);
    }
  };

  // CORREÇÃO (achados C-02 / M-02): lista integral dos 13 valores reais do
  // enum Empresa.segmento (backend), sem tradução para um subconjunto em
  // inglês. Antes, segmentos como petshop/hotel/academia não podiam sequer
  // ser selecionados no cadastro e eram corrompidos para "outro" a cada
  // salvamento de Configurações.
  const segmentOptions = [
    { value: '', label: 'Selecione o segmento...' },
    { value: 'barbearia', label: 'Barbearia' },
    { value: 'salao', label: 'Salão de Beleza' },
    { value: 'clinica', label: 'Clínica Médica / Estética' },
    { value: 'petshop', label: 'Petshop' },
    { value: 'restaurante', label: 'Restaurante' },
    { value: 'pizzaria', label: 'Pizzaria' },
    { value: 'hamburgueria', label: 'Hamburgueria' },
    { value: 'lanchonete', label: 'Lanchonete' },
    { value: 'cafeteria', label: 'Cafeteria' },
    { value: 'hotel', label: 'Hotel / Pousada' },
    { value: 'academia', label: 'Academia' },
    { value: 'oficina', label: 'Oficina Mecânica / Estética Automotiva' },
    { value: 'outro', label: 'Outro Segmento' },
  ];

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-bold font-display tracking-wide text-brand-primary">
          Crie sua conta corporativa
        </h2>
        <p className="text-xs text-brand-text-muted">
          Cadastre sua empresa no ecossistema SaaS AutoNova.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          {...register('name')}
          label="Seu nome completo"
          placeholder="ex: João Silva"
          leftIcon={<User size={16} />}
          error={errors.name?.message}
          disabled={isPending}
        />

        <Input
          {...register('email')}
          label="E-mail comercial"
          placeholder="exemplo@empresa.com"
          type="email"
          leftIcon={<Mail size={16} />}
          error={errors.email?.message}
          disabled={isPending}
        />

        <Input
          {...register('companyName')}
          label="Nome da empresa"
          placeholder="ex: AutoNova Barber & Spa"
          leftIcon={<Building2 size={16} />}
          error={errors.companyName?.message}
          disabled={isPending}
        />

        <Select
          {...register('segment')}
          label="Segmento de atuação"
          options={segmentOptions}
          error={errors.segment?.message}
          disabled={isPending}
        />

        <Input
          {...register('password')}
          label="Senha de acesso"
          placeholder="Mínimo de 6 caracteres"
          type="password"
          leftIcon={<Lock size={16} />}
          error={errors.password?.message}
          disabled={isPending}
        />

        <Button type="submit" isLoading={isPending} size="md" className="mt-2 w-full">
          Registrar e Começar
        </Button>
      </form>

      <div className="border-t border-brand-border/60 pt-4 flex flex-col items-center gap-1">
        <span className="text-[11px] text-brand-text-muted">Já possui conta?</span>
        <button
          onClick={() => navigateTo('login')}
          className="text-xs font-bold text-brand-primary hover:underline hover:text-brand-primary-hover font-display mt-0.5"
        >
          Acessar Painel Existente
        </button>
      </div>
    </div>
  );
};
