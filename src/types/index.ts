/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Valores EXATOS do enum `Empresa.segmento` do backend (AllProject/src/models/Empresa.js).
 * Mantido idêntico ao backend (sem tradução/mapeamento) para eliminar perda ou
 * colapso de valores (correção do achado C-02 / M-02 do laudo de auditoria).
 */
export type CompanySegment =
  | 'barbearia'
  | 'salao'
  | 'clinica'
  | 'petshop'
  | 'restaurante'
  | 'pizzaria'
  | 'hamburgueria'
  | 'lanchonete'
  | 'cafeteria'
  | 'hotel'
  | 'academia'
  | 'oficina'
  | 'outro';

/**
 * Espelha exatamente Empresa.modulos do backend. Usado para condicionar a UI
 * de Agenda/Pedidos (correção do achado A-09).
 */
export interface CompanyModules {
  agenda: boolean;
  pedidos: boolean;
}

/**
 * Espelha o Model `Empresa`. Removidos os campos sem suporte de backend
 * (address, subdomain, document, logoUrl — achado C-05).
 */
export interface Company {
  id: string;
  name: string;
  segment: CompanySegment;
  phone: string;
  email: string;
  status: 'active' | 'inactive'; // mapeado de Empresa.ativa (boolean) — sem perda semântica
  createdAt: string;
  googleConnected?: boolean;
  modulos: CompanyModules;
}

/**
 * Espelha o Model `Cliente`. Removidos document/notes/totalSpent/totalAppointments/
 * lastAppointmentDate — nenhum tem suporte no backend nem é computado a partir de
 * dados reais; mantê-los induzia perda silenciosa de dado (achado C-06).
 */
export interface Client {
  id: string;
  name: string;
  email?: string;
  phone: string;
  status: 'active' | 'inactive'; // mapeado de Cliente.ativo (boolean)
  createdAt: string;
}

/**
 * Espelha o Model `Servico`. Removido `category` — sem suporte no backend
 * (achado C-07).
 */
export interface Service {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  status: 'active' | 'inactive';
  createdAt: string;
}

/**
 * Espelha o Model `Profissional` (empresaId, nome, ativo). Removidos email/phone/role,
 * que nunca existiram nesse Model e eram descartados silenciosamente pelo backend
 * (achado C-08). Este tipo representa um PRESTADOR DE SERVIÇO agendável — não uma
 * conta de acesso ao sistema (ver `Account`/`AccessUser` para isso).
 */
export interface Professional {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

/**
 * Espelha o Model `Usuario` (conta de acesso/login), distinto de `Professional`.
 * Usado tanto para a sessão autenticada quanto para a tela de gestão de contas
 * (achado A-07). `role` é o valor real e integral do backend, não um subconjunto.
 */
export type AccountRole = 'user' | 'admin' | 'superadmin';

export interface Account {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  empresaId: string;
}

export interface Appointment {
  id: string;
  clientId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD (derivado de Agendamento.dataHora)
  time: string; // HH:MM (derivado de Agendamento.dataHora)
  // durationMinutes/price são somente leitura (populados via Servico) — nunca fazem
  // parte do payload de escrita, pois Agendamento não os armazena (achado M-04).
  durationMinutes?: number;
  price?: number;
  status: 'agendado' | 'confirmado' | 'cancelado' | 'concluido'; // idêntico ao enum do backend
  notes?: string;
  professionalId: string;
  createdAt: string;
}

export interface Integration {
  id: string;
  name: string;
  provider: 'google_calendar';
  type: 'calendar';
  description: string;
  status: 'connected' | 'disconnected';
  logoType: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
  duration?: number;
}

/** Espelha o Model `BloqueioProfissional`. */
export interface Block {
  id: string;
  professionalId: string;
  startDate: string;
  endDate: string;
  reason?: string;
  createdAt?: string;
}

/** Espelha o Model `Disponibilidade`. */
export interface Availability {
  id: string;
  professionalId: string;
  dayOfWeek: number; // 0-6, idêntico a Disponibilidade.diaSemana
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  imageUrl?: string;
  description: string;
  category: string;
  price: number;
  highlight: boolean;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  priceUnit: number;
  productName?: string;
}

export interface Order {
  id: string;
  clientId: string;
  clientName?: string;
  clientPhone?: string;
  items: OrderItem[];
  totalValue: number;
  deliveryEstimatedMinutes: number;
  status: 'received' | 'preparing' | 'shipped' | 'delivered' | 'canceled';
  notes?: string;
  origin: string;
  createdAt: string;
}

/** Horário livre calculado pelo backend (GET /profissional/:id/horarios-livres). */
export type FreeHour = string; // "HH:MM"
