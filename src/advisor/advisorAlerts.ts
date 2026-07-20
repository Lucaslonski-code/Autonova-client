/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Client, Service, Professional, Appointment } from '../types';
import { AdvisorAlert, AdvisorMetrics } from './types';

export function detectAlerts(
  metrics: AdvisorMetrics,
  clients: Client[],
  services: Service[],
  professionals: Professional[],
  appointments: Appointment[]
): AdvisorAlert[] {
  const alerts: AdvisorAlert[] = [];
  
  // 1. Revenue drop (Faturamento real vs potencial de todos os agendamentos cadastrados)
  const potentialFaturamento = appointments.reduce((acc, a) => {
    const service = services.find(s => s.id === a.serviceId);
    return acc + (service ? service.price : 0);
  }, 0);

  if (metrics.faturamento === 0) {
    alerts.push({
      id: 'alert-faturamento-zero',
      type: 'danger',
      title: 'Faturamento real zerado',
      description: 'Nenhum faturamento foi registrado a partir de agendamentos concluídos no período de referência.'
    });
  } else if (metrics.faturamento < potentialFaturamento) {
    const perda = potentialFaturamento - metrics.faturamento;
    const perdaPercentage = potentialFaturamento > 0 ? Math.round((perda / potentialFaturamento) * 100) : 0;
    alerts.push({
      id: 'alert-perda-faturamento',
      type: 'warning',
      title: 'Frustração de receita potencial',
      description: `O faturamento concluído de R$ ${metrics.faturamento.toFixed(2)} é inferior ao potencial estimado de R$ ${potentialFaturamento.toFixed(2)}. Há uma diferença de R$ ${perda.toFixed(2)} (${perdaPercentage}% de diferença) retida em agendamentos cancelados, pendentes ou confirmados.`
    });
  }
  
  // 2. Empty Calendar
  if (metrics.agendamentosTotal === 0) {
    alerts.push({
      id: 'alert-agenda-vazia',
      type: 'danger',
      title: 'Agenda operacional vazia',
      description: 'Nenhum agendamento foi localizado no sistema para o período analisado.'
    });
  }
  
  // 3. Capacidade ociosa detectada (comparar tempo agendado com capacidade real disponível na escala)
  if (metrics.tempoAgendado < metrics.capacidadeReal && metrics.capacidadeReal > 0) {
    const ociosidadeMinutos = metrics.capacidadeReal - metrics.tempoAgendado;
    alerts.push({
      id: 'alert-capacidade-ociosa',
      type: 'warning',
      title: 'Capacidade ociosa na escala de profissionais',
      description: `A equipe registrou ${ociosidadeMinutos} minutos ociosos de um total de ${metrics.capacidadeReal} minutos disponíveis nas escalas configuradas, resultando em uma taxa de ocupação de ${metrics.taxaOcupacao}%.`
    });
  }
  
  // 4. Cancelamentos ocorridos
  if (metrics.agendamentosCancelados > 0) {
    const cancelRate = metrics.agendamentosTotal > 0
      ? Math.round((metrics.agendamentosCancelados / metrics.agendamentosTotal) * 100)
      : 0;
    alerts.push({
      id: 'alert-cancelamentos-existentes',
      type: 'danger',
      title: 'Cancelamentos de agenda identificados',
      description: `Foram identificados ${metrics.agendamentosCancelados} cancelamentos de um total de ${metrics.agendamentosTotal} agendamentos registrados (${cancelRate}% de perda de agenda).`
    });
  }
  
  // 5. Inactive client base
  if (metrics.clientesInativos > 0) {
    const totalClients = metrics.clientesTotal;
    const inactiveRate = totalClients > 0 ? Math.round((metrics.clientesInativos / totalClients) * 100) : 0;
    alerts.push({
      id: 'alert-clientes-inativos',
      type: 'warning',
      title: 'Clientes inativos na base cadastrada',
      description: `Constam ${metrics.clientesInativos} clientes marcados como inativos de uma base total de ${totalClients} clientes cadastrados (${inactiveRate}% de inatividade).`
    });
  }
  
  // 6. Idle Services (Serviços cadastrados sem nenhum agendamento correspondente)
  const soldServiceIds = new Set(appointments.map(a => a.serviceId));
  const unsoldServices = services.filter(s => !soldServiceIds.has(s.id));
  if (unsoldServices.length > 0) {
    alerts.push({
      id: 'alert-servicos-nao-vendidos',
      type: 'info',
      title: 'Serviços não agendados',
      description: `Existem ${unsoldServices.length} serviços cadastrados que não registraram nenhum agendamento (Exemplo: "${unsoldServices[0].name}").`
    });
  }

  // 7. Idle professionals with no appointments
  const proAppointmentCounts = appointments.reduce((acc, a) => {
    acc[a.professionalId] = (acc[a.professionalId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const idleProfessionals = professionals.filter(p => p.status === 'active' && !proAppointmentCounts[p.id]);
  if (idleProfessionals.length > 0) {
    alerts.push({
      id: 'alert-profissional-ocioso',
      type: 'warning',
      title: 'Profissionais sem atendimentos registrados',
      description: `Há ${idleProfessionals.length} profissional(is) ativo(s) sem nenhum agendamento associado no sistema: ${idleProfessionals.map(p => p.name).join(', ')}.`
    });
  }

  return alerts;
}
