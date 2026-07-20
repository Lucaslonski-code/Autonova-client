/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Client, Service, Professional, Appointment, Product, Order } from '../types';
import { AdvisorMetrics } from './types';

export function calculateMetrics(
  clients: Client[],
  services: Service[],
  professionals: Professional[],
  appointments: Appointment[],
  products: Product[] = [],
  orders: Order[] = []
): AdvisorMetrics {
  // 1. Faturamento (Agendamento -> servicoId -> Serviço -> preco -> somatório)
  const completedAppointments = appointments.filter(a => a.status === 'concluido');
  const faturamento = completedAppointments.reduce((acc, a) => {
    const service = services.find(s => s.id === a.serviceId);
    const preco = service ? service.price : 0;
    return acc + preco;
  }, 0);

  // 2. Ticket Médio
  const ticketMedio = completedAppointments.length > 0 ? faturamento / completedAppointments.length : 0;

  // 3. Clientes
  const clientesAtivos = clients.filter(c => c.status === 'active').length;
  const clientesInativos = clients.filter(c => c.status === 'inactive').length;
  const clientesTotal = clients.length;

  // 4. Serviços Cadastrados
  const servicosCadastrados = services.length;

  // 5. Profissionais Ativos
  const profissionaisAtivos = professionals.filter(p => p.status === 'active').length;

  // 6. Agendamentos
  const agendamentosTotal = appointments.length;
  const agendamentosRealizados = completedAppointments.length;
  const agendamentosCancelados = appointments.filter(a => a.status === 'cancelado').length;
  const agendamentosPendentes = appointments.filter(a => a.status === 'agendado').length;

  // 7. Duração Média dos Atendimentos Concluídos
  const totalDuration = completedAppointments.reduce((acc, a) => acc + (a.durationMinutes || 0), 0);
  const duracaoMedia = completedAppointments.length > 0 ? Math.round(totalDuration / completedAppointments.length) : 0;

  // 8. Capacidade Real (Profissional -> Disponibilidade -> dias -> horários -> capacidade real)
  // Average service duration in catalog
  const duracoesDeServicos = services.map(s => s.durationMinutes || 0).filter(d => d > 0);
  const duracaoMediaServicos = duracoesDeServicos.length > 0
    ? duracoesDeServicos.reduce((acc, d) => acc + d, 0) / duracoesDeServicos.length
    : 0;

  const activeProfessionals = professionals.filter(p => p.status === 'active');
  let capacidadeReal = 0;
  const profissionaisOciosidade: AdvisorMetrics['profissionaisOciosidade'] = [];

  activeProfessionals.forEach(p => {
    const disp = (p as any).disponibilidade || (p as any).availability;
    let minutosDisponiveis = 0;
    if (disp) {
      const dias = Array.isArray(disp) ? disp : (disp.dias || disp.days || []);
      let slotsCount = 0;
      dias.forEach((d: any) => {
        const slots = d.horarios || d.horários || d.slots || d.hours || [];
        slotsCount += slots.length;
      });
      minutosDisponiveis = slotsCount * duracaoMediaServicos;
    }

    // Pro appointments (completed + confirmed)
    const proApts = appointments.filter(a => a.professionalId === p.id && (a.status === 'concluido' || a.status === 'confirmado'));
    const minutosTrabalhados = proApts.reduce((sum, a) => sum + (a.durationMinutes || 0), 0);

    capacidadeReal += minutosDisponiveis;

    const ociosidadePorcentagem = minutosDisponiveis > 0
      ? Math.max(0, Math.round(((minutosDisponiveis - minutosTrabalhados) / minutosDisponiveis) * 100))
      : 0;

    profissionaisOciosidade.push({
      id: p.id,
      name: p.name,
      minutosTrabalhados,
      minutosDisponiveis,
      ociosidadePorcentagem
    });
  });

  // 9. Tempo Agendado & Ocupação
  const activeAppointments = appointments.filter(a => a.status === 'concluido' || a.status === 'confirmado');
  const tempoAgendado = activeAppointments.reduce((acc, a) => acc + (a.durationMinutes || 0), 0);
  const taxaOcupacao = capacidadeReal > 0 ? Math.round((tempoAgendado / capacidadeReal) * 100) : 0;

  // 10. Retorno de Clientes (Datas reais de agendamentos)
  const appointmentsByClient: Record<string, Appointment[]> = {};
  appointments.forEach(a => {
    if (!appointmentsByClient[a.clientId]) {
      appointmentsByClient[a.clientId] = [];
    }
    appointmentsByClient[a.clientId].push(a);
  });

  let clientesRecorrentes = 0;
  Object.values(appointmentsByClient).forEach(clientApts => {
    const uniqueDates = Array.from(new Set(clientApts.map(a => a.date)));
    if (uniqueDates.length > 1) {
      clientesRecorrentes++;
    }
  });

  const totalClientsWithAppointments = Object.keys(appointmentsByClient).length;
  const taxaRetornoClientes = totalClientsWithAppointments > 0
    ? Math.round((clientesRecorrentes / totalClientsWithAppointments) * 100)
    : 0;

  // 11. Serviços Pouco Utilizados (Contar quantas vezes cada serviço aparece em Agendamentos)
  const servicosStats = services.map(s => {
    const count = appointments.filter(a => a.serviceId === s.id).length;
    const percentage = appointments.length > 0 ? Math.round((count / appointments.length) * 100) : 0;
    return {
      id: s.id,
      name: s.name,
      count,
      percentage
    };
  });

  // 12. Produtos Vendidos & Pedidos Total
  const nonCanceledOrders = orders.filter(o => o.status !== 'canceled');
  const produtosVendidos = nonCanceledOrders.reduce((acc, o) => {
    return acc + o.items.reduce((itemAcc, item) => itemAcc + (item.quantity || 0), 0);
  }, 0);
  const pedidosTotal = orders.length;

  return {
    faturamento,
    ticketMedio,
    clientesAtivos,
    clientesInativos,
    clientesTotal,
    servicosCadastrados,
    profissionaisAtivos,
    agendamentosTotal,
    agendamentosRealizados,
    agendamentosCancelados,
    agendamentosPendentes,
    taxaOcupacao,
    duracaoMedia,
    tempoAgendado,
    capacidadeReal,
    taxaRetornoClientes,
    clientesRecorrentes,
    servicosStats,
    profissionaisOciosidade,
    produtosVendidos,
    pedidosTotal
  };
}
