/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Client, Service, Professional, Appointment } from '../types';
import { AdvisorRecommendation, AdvisorMetrics } from './types';

export function generateRecommendations(
  metrics: AdvisorMetrics,
  clients: Client[],
  services: Service[],
  professionals: Professional[],
  appointments: Appointment[]
): AdvisorRecommendation[] {
  const recommendations: AdvisorRecommendation[] = [];
  
  // 1. Ociosidade de profissionais (comparar duração dos agendamentos com disponibilidade real)
  const profissionaisOciosos = [...metrics.profissionaisOciosidade]
    .filter(po => po.minutosDisponiveis > 0 && po.ociosidadePorcentagem > 0)
    .sort((a, b) => b.ociosidadePorcentagem - a.ociosidadePorcentagem);

  if (profissionaisOciosos.length > 0) {
    const pMax = profissionaisOciosos[0];
    recommendations.push({
      id: 'rec-profissional-ocioso',
      title: `Otimização de escala: ${pMax.name}`,
      description: `O profissional ${pMax.name} possui ${pMax.ociosidadePorcentagem}% de ociosidade, tendo trabalhado apenas ${pMax.minutosTrabalhados} minutos dos ${pMax.minutosDisponiveis} minutos disponíveis de sua escala real. Ajuste sua disponibilidade para reduzir horas vagas.`,
      impact: 'high',
      category: 'operations'
    });
  }

  // 2. Serviços pouco utilizados (contar quantas vezes cada serviço aparece em Agendamentos)
  const servicosPoucoUtilizados = [...metrics.servicosStats]
    .sort((a, b) => a.count - b.count);

  if (servicosPoucoUtilizados.length > 0) {
    const sMin = servicosPoucoUtilizados[0];
    recommendations.push({
      id: 'rec-servico-pouco-usado',
      title: `Impulsionar serviço: ${sMin.name}`,
      description: `O serviço "${sMin.name}" representa apenas ${sMin.percentage}% dos agendamentos realizados (somente ${sMin.count} de um total de ${appointments.length} atendimentos). Promova este serviço para preencher horários livres.`,
      impact: 'medium',
      category: 'marketing'
    });
  }

  if (servicosPoucoUtilizados.length > 1) {
    const sMin2 = servicosPoucoUtilizados[1];
    recommendations.push({
      id: 'rec-servico-pouco-usado-2',
      title: `Divulgação de serviço: ${sMin2.name}`,
      description: `O serviço "${sMin2.name}" registrou somente ${sMin2.count} atendimentos de ${appointments.length} no total (${sMin2.percentage}% de participação). Considere criar um combo com serviços de alta procura.`,
      impact: 'medium',
      category: 'marketing'
    });
  }

  // 3. Retorno de clientes (baseado em datas reais dos agendamentos)
  const appointmentsByClient: Record<string, Appointment[]> = {};
  appointments.forEach(a => {
    if (!appointmentsByClient[a.clientId]) {
      appointmentsByClient[a.clientId] = [];
    }
    appointmentsByClient[a.clientId].push(a);
  });
  const totalClientsWithAppointments = Object.keys(appointmentsByClient).length;

  if (totalClientsWithAppointments > 0) {
    recommendations.push({
      id: 'rec-retorno-clientes',
      title: 'Retenção e Fidelização',
      description: `Dos ${totalClientsWithAppointments} clientes atendidos, apenas ${metrics.clientesRecorrentes} retornaram para agendamentos em datas reais distintas, gerando uma taxa de retorno de ${metrics.taxaRetornoClientes}%. Direcione campanhas de pós-atendimento para os outros ${totalClientsWithAppointments - metrics.clientesRecorrentes} clientes.`,
      impact: 'high',
      category: 'marketing'
    });
  }

  // 4. Cancelamentos ocorridos
  if (metrics.agendamentosCancelados > 0) {
    const taxaCancelamento = metrics.agendamentosTotal > 0
      ? Math.round((metrics.agendamentosCancelados / metrics.agendamentosTotal) * 100)
      : 0;
    recommendations.push({
      id: 'rec-politicas-cancelamento',
      title: 'Políticas de Confirmação',
      description: `Identificamos ${metrics.agendamentosCancelados} agendamentos cancelados, representando uma taxa de cancelamento de ${taxaCancelamento}% de um total de ${metrics.agendamentosTotal} agendamentos criados. Lembretes 24 horas antes reduzem esta taxa.`,
      impact: 'high',
      category: 'operations'
    });
  }

  // 5. Rentabilidade baseada em ticket médio real
  if (metrics.ticketMedio > 0) {
    recommendations.push({
      id: 'rec-ticket-financeiro',
      title: 'Incremento de Ticket Médio',
      description: `Com base em ${metrics.agendamentosRealizados} atendimentos concluídos que geraram R$ ${metrics.faturamento.toFixed(2)}, o ticket médio real é de R$ ${metrics.ticketMedio.toFixed(2)}. Faça venda casada utilizando os outros ${metrics.servicosCadastrados - 1} serviços do catálogo.`,
      impact: 'high',
      category: 'financial'
    });
  }

  return recommendations;
}
