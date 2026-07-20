/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { z } from 'zod';

// --- AUTH VALIDATORS ---

export const loginSchema = z.object({
  email: z.string().min(1, 'O e-mail é obrigatório').email('Insira um e-mail válido'),
  password: z.string().min(6, 'A senha deve conter no mínimo 6 caracteres'),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * CORREÇÃO (achados C-02 / M-02): o enum de segmento agora cobre
 * integralmente os 13 valores reais de `Empresa.segmento` (backend), sem
 * tradução para um subconjunto em inglês — elimina tanto a cobertura
 * incompleta do cadastro quanto a corrupção de segmentos não mapeados.
 */
export const COMPANY_SEGMENTS = [
  'barbearia', 'salao', 'clinica', 'petshop', 'restaurante', 'pizzaria',
  'hamburgueria', 'lanchonete', 'cafeteria', 'hotel', 'academia', 'oficina', 'outro'
] as const;

export const registerSchema = z.object({
  name: z.string().min(3, 'O nome deve conter no mínimo 3 caracteres'),
  email: z.string().min(1, 'O e-mail é obrigatório').email('Insira um e-mail válido'),
  password: z.string().min(6, 'A senha deve conter no mínimo 6 caracteres'),
  companyName: z.string().min(3, 'O nome da empresa deve conter no mínimo 3 caracteres'),
  segment: z.enum(COMPANY_SEGMENTS),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'O e-mail é obrigatório').email('Insira um e-mail válido'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// --- DATA VALIDATORS ---

/**
 * CORREÇÃO (achado C-06): removidos `document`/`notes` — o Model Cliente
 * do backend não tem esses campos e os descartava silenciosamente.
 */
export const clientSchema = z.object({
  name: z.string().min(2, 'O nome do cliente deve ter no mínimo 2 caracteres').max(40, 'O nome do cliente não pode exceder 40 caracteres'),
  email: z.string().email('E-mail inválido').or(z.literal('')),
  phone: z.string().min(10, 'O telefone deve conter no mínimo 10 dígitos (com DDD)').max(20, 'O telefone não pode exceder 20 caracteres'),
  status: z.enum(['active', 'inactive']).default('active'),
});

export type ClientInput = z.infer<typeof clientSchema>;

/**
 * CORREÇÃO (achado C-07): removido `category` — o Model Servico do
 * backend não tem esse campo e o descartava silenciosamente, apesar de a
 * UI exigi-lo.
 */
export const serviceSchema = z.object({
  name: z.string().min(3, 'O nome do serviço é obrigatório'),
  description: z.string().min(5, 'Forneça uma descrição detalhada'),
  durationMinutes: z.coerce.number().min(5, 'A duração mínima é de 5 minutos'),
  price: z.coerce.number().min(1, 'O preço deve ser maior que zero'),
  status: z.enum(['active', 'inactive']).default('active'),
});

export type ServiceInput = z.infer<typeof serviceSchema>;

/**
 * CORREÇÃO (achado C-01 / M-04): `status` agora usa exatamente o enum do
 * backend (Agendamento.status: agendado/confirmado/cancelado/concluido).
 */
export const appointmentSchema = z.object({
  clientId: z.string().min(1, 'Selecione um cliente'),
  serviceId: z.string().min(1, 'Selecione um serviço'),
  date: z.string().min(10, 'Selecione uma data válida (AAAA-MM-DD)'),
  time: z.string().min(5, 'Selecione um horário válido (HH:MM)'),
  professionalId: z.string().min(1, 'Selecione um profissional'),
  notes: z.string().optional(),
  status: z.enum(['agendado', 'confirmado', 'cancelado', 'concluido']).default('agendado'),
});

export type AppointmentInput = z.infer<typeof appointmentSchema>;

/**
 * CORREÇÃO (achado C-08): substitui o antigo `profileSchema`
 * (nome/e-mail/telefone) para a tela de Profissionais — o Model
 * Profissional só suporta `nome`. E-mail/telefone foram removidos por não
 * terem onde ser persistidos.
 */
export const professionalSchema = z.object({
  name: z.string().min(3, 'O nome é obrigatório'),
  status: z.enum(['active', 'inactive']).default('active'),
});

export type ProfessionalInput = z.infer<typeof professionalSchema>;

/**
 * NOVO (correção do achado A-07): criação de conta de acesso real
 * (Usuario), distinta de Profissional. Espelha exatamente o que
 * POST /usuario aceita (nome, email, senha — role é sempre "user" por
 * definição do backend, não é enviável pelo cliente).
 */
export const accessAccountSchema = z.object({
  name: z.string().min(3, 'O nome é obrigatório'),
  email: z.string().min(1, 'O e-mail é obrigatório').email('Insira um e-mail válido'),
  password: z.string().min(6, 'A senha deve conter no mínimo 6 caracteres'),
});

export type AccessAccountInput = z.infer<typeof accessAccountSchema>;

/**
 * CORREÇÃO (achado C-05): removidos `address`/`document` — o Model
 * Empresa do backend não tem esses campos e os descartava silenciosamente.
 */
export const companySchema = z.object({
  name: z.string().min(3, 'O nome é obrigatório'),
  phone: z.string().min(8, 'Telefone inválido'),
  email: z.string().email('E-mail inválido'),
});

export type CompanyInput = z.infer<typeof companySchema>;

// --- PRODUCT VALIDATOR (sem divergência encontrada na auditoria — mantido) ---
export const productSchema = z.object({
  name: z.string().min(3, 'O nome do produto é obrigatório'),
  description: z.string().optional().default(''),
  category: z.string().min(1, 'A categoria é obrigatória'),
  price: z.coerce.number().min(0.01, 'O preço deve ser maior que zero'),
  highlight: z.boolean().default(false),
  status: z.enum(['active', 'inactive']).default('active'),
  imageUrl: z.string().optional().default(''),
});

export type ProductInput = z.infer<typeof productSchema>;

// --- ORDER VALIDATOR (sem divergência de contrato — origin corrigido no serviço de API) ---
export const orderItemSchema = z.object({
  productId: z.string().min(1, 'Selecione um produto'),
  quantity: z.coerce.number().min(1, 'A quantidade mínima é 1'),
  priceUnit: z.coerce.number().min(0, 'Preço inválido'),
});

export const orderSchema = z.object({
  clientId: z.string().min(1, 'Selecione um cliente'),
  items: z.array(orderItemSchema).min(1, 'Adicione pelo menos um item'),
  deliveryEstimatedMinutes: z.coerce.number().min(0, 'Tempo estimado inválido'),
  status: z.enum(['received', 'preparing', 'delivered', 'canceled', 'shipped']).default('received'),
  notes: z.string().optional().default(''),
  origin: z.string().default('painel'),
});

export type OrderInput = z.infer<typeof orderSchema>;

// --- BLOCK VALIDATOR (correção do achado A-01: agora efetivamente usado) ---
export const blockSchema = z.object({
  professionalId: z.string().min(1, 'Selecione um profissional'),
  startDate: z.string().min(1, 'Data de início inválida'),
  endDate: z.string().min(1, 'Data de término inválida'),
  reason: z.string().optional().default(''),
});

export type BlockInput = z.infer<typeof blockSchema>;

// --- AVAILABILITY VALIDATOR (correção do achado A-01: agora efetivamente usado) ---
export const availabilitySchema = z.object({
  professionalId: z.string().min(1, 'Selecione um profissional'),
  dayOfWeek: z.coerce.number().min(0).max(6, 'Dia da semana inválido'),
  startTime: z.string().min(5, 'Horário de início inválido'),
  endTime: z.string().min(5, 'Horário de término inválido'),
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;
