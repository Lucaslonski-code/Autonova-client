/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AdvisorMetrics {
  faturamento: number;
  ticketMedio: number;
  clientesAtivos: number;
  clientesInativos: number;
  clientesTotal: number;
  servicosCadastrados: number;
  profissionaisAtivos: number;
  agendamentosTotal: number;
  agendamentosRealizados: number;
  agendamentosCancelados: number;
  agendamentosPendentes: number;
  taxaOcupacao: number; // percentage
  duracaoMedia: number; // minutes
  tempoAgendado: number; // minutes
  capacidadeReal: number; // minutes
  taxaRetornoClientes: number; // percentage
  clientesRecorrentes: number;
  servicosStats: { id: string; name: string; count: number; percentage: number }[];
  profissionaisOciosidade: { id: string; name: string; minutosTrabalhados: number; minutosDisponiveis: number; ociosidadePorcentagem: number }[];
  produtosVendidos: number;
  pedidosTotal: number;
}

export interface AdvisorAlert {
  id: string;
  type: 'danger' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
}

export interface AdvisorRecommendation {
  id: string;
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  category: 'financial' | 'operations' | 'marketing';
}

export interface AdvisorReport {
  generatedAt: string;
  metrics: AdvisorMetrics;
  alerts: AdvisorAlert[];
  recommendations: AdvisorRecommendation[];
  executiveMemo: string;
}
