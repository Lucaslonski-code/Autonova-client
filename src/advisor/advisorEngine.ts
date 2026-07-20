/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { api } from '../services/api';
import { AdvisorReport } from './types';
import { calculateMetrics } from './advisorMetrics';
import { detectAlerts } from './advisorAlerts';
import { generateRecommendations } from './advisorRecommendations';
import { formatCurrency } from './advisorUtils';

export async function runAdvisorEngine(query: string = ''): Promise<AdvisorReport> {
  // 1. Fetch real operational data from existing backend API routes (strictly excluding transactions, notifications, AI logs)
  const [company, clients, services, professionals, appointments, products, orders] = await Promise.all([
    api.getActiveCompany().catch(() => null),
    api.getClients().catch(() => []),
    api.getServices().catch(() => []),
    api.getProfessionals().catch(() => []),
    api.getAppointments().catch(() => []),
    api.getProducts().catch(() => []),
    api.getOrders().catch(() => [])
  ]);

  // 2. Perform quantitative metric aggregation
  const metrics = calculateMetrics(
    clients || [],
    services || [],
    professionals || [],
    appointments || [],
    products || [],
    orders || []
  );

  // 3. Run security/risk heuristic rules
  const alerts = detectAlerts(
    metrics,
    clients || [],
    services || [],
    professionals || [],
    appointments || []
  );

  // 4. Generate targeted suggestions
  const recommendations = generateRecommendations(
    metrics,
    clients || [],
    services || [],
    professionals || [],
    appointments || []
  );

  // 5. Build localized Markdown executive memo matching query directives
  const companyName = company?.name || 'AutoNova Client';
  const executiveMemo = buildExecutiveMemo(query, metrics, alerts, recommendations, companyName);

  return {
    generatedAt: new Date().toISOString(),
    metrics,
    alerts,
    recommendations,
    executiveMemo
  };
}

function buildExecutiveMemo(
  query: string,
  metrics: any,
  alerts: any[],
  recommendations: any[],
  companyName: string
): string {
  const normQuery = query.toLowerCase();
  const isDRE = normQuery.includes('dre') || normQuery.includes('faturamento') || normQuery.includes('financeira') || normQuery.includes('margem');
  const isPortfolio = normQuery.includes('portfólio') || normQuery.includes('combo') || normQuery.includes('subprecificado') || normQuery.includes('ticket');
  const isCapacity = normQuery.includes('capacidade') || normQuery.includes('ocupação') || normQuery.includes('turno') || normQuery.includes('agenda') || normQuery.includes('colaborador');

  let reportTitle = 'AUDITORIA COMPLETA DE DESEMPENHO OPERACIONAL';
  if (isDRE) {
    reportTitle = 'AUDITORIA GERENCIAL DE DRE & DESEMPENHO FINANCEIRO';
  } else if (isPortfolio) {
    reportTitle = 'ENGENHARIA DE PORTFÓLIO & MAXIMIZAÇÃO DE TICKET MÉDIO';
  } else if (isCapacity) {
    reportTitle = 'ESTUDO DE CAPACITY & ALOCAÇÃO DE TURNOS';
  }

  const ociosidadeMinutos = Math.max(0, metrics.capacidadeReal - metrics.tempoAgendado);
  const ociosidadePorcentagem = metrics.capacidadeReal > 0 
    ? Math.round((ociosidadeMinutos / metrics.capacidadeReal) * 100) 
    : 0;

  const intro = `### SUMÁRIO EXECUTIVO: ${reportTitle}
**Empresa Auditada:** ${companyName.toUpperCase()}
**Data de Referência:** ${new Date().toLocaleDateString('pt-BR')}

Este memorando analítico foi consolidado em tempo real pelo AutoNova Advisor Engine a partir do cruzamento de seus indicadores de clientes, profissionais, serviços e agendamentos. Todas as análises baseiam-se estritamente em dados reais extraídos do sistema.

### 📊 INDICADORES CHAVE DA OPERAÇÃO
- **Faturamento Estimado (Agendamentos Concluídos):** ${formatCurrency(metrics.faturamento)} (calculado via agendamentos com status concluído).
- **Ticket Médio por Atendimento Concluído:** ${formatCurrency(metrics.ticketMedio)}
- **Duração Média dos Atendimentos:** ${metrics.duracaoMedia} minutos
- **Tempo Total Agendado:** ${metrics.tempoAgendado} minutos
- **Capacidade Real Disponível:** ${metrics.capacidadeReal} minutos
- **Taxa de Ocupação da Equipe:** ${metrics.taxaOcupacao}%
- **Taxa de Retorno de Clientes:** ${metrics.taxaRetornoClientes}%
- **Clientes Recorrentes:** ${metrics.clientesRecorrentes} clientes
- **Total de Clientes:** ${metrics.clientesTotal} clientes cadastrados (Sendo ${metrics.clientesAtivos} ativos e ${metrics.clientesInativos} inativos).
- **Serviços Ativos no Catálogo:** ${metrics.servicosCadastrados} serviços cadastrados.
- **Profissionais Ativos na Escala:** ${metrics.profissionaisAtivos} profissionais habilitados.
- **Agendamentos Concluídos:** ${metrics.agendamentosRealizados}
- **Agendamentos Cancelados:** ${metrics.agendamentosCancelados}
- **Agendamentos Pendentes:** ${metrics.agendamentosPendentes}
- **Vendas de Produtos & Pedidos:** ${metrics.produtosVendidos} unidades vendidas em ${metrics.pedidosTotal} pedidos catalogados no sistema.

### 🚨 ALERTA DE RISCOS & DIAGNÓSTICO
${alerts.length === 0 
  ? '💡 **Sem anomalias graves:** Todas as métricas de caixa, ociosidade e cancelamentos encontram-se dentro da faixa operacional segura.' 
  : alerts.slice(0, 3).map(a => `💡 **[${a.type.toUpperCase()}] ${a.title}:** ${a.description}`).join('\n')
}

### 🎯 DIRETRIZES RECOMENDADAS PELO ADVISOR
${recommendations.slice(0, 3).map((r, i) => `${i + 1}. **[${r.impact.toUpperCase()}] ${r.title}:** ${r.description}`).join('\n')}
`;

  if (isDRE) {
    const cancelRate = metrics.agendamentosTotal > 0 ? Math.round((metrics.agendamentosCancelados / metrics.agendamentosTotal) * 100) : 0;
    return intro + `
### 🔍 ANÁLISE DETALHADA: DRE & LIQUIDEZ
1. **Margem & Lucro:** O faturamento estimado a partir de agendamentos concluídos é de **${formatCurrency(metrics.faturamento)}**. Com base no volume de **${metrics.agendamentosCancelados}** cancelamentos ocorridos, houve uma taxa de perda de agendamento de **${cancelRate}%**, frustrando o faturamento potencial da operação.
2. **Previsibilidade:** Os **${metrics.agendamentosPendentes}** agendamentos ainda pendentes de confirmação representam um potencial faturamento retido que deve ser acompanhado.
`;
  }

  if (isPortfolio) {
    return intro + `
### 🔍 ANÁLISE DETALHADA: ENGENHARIA DE PRODUTOS/SERVIÇOS
1. **Alavancagem do Ticket Médio:** Com um ticket médio estabelecido em **${formatCurrency(metrics.ticketMedio)}** por agendamento executado, há margem para a oferta cruzada de serviços complementares a partir dos **${metrics.servicosCadastrados}** serviços cadastrados na base de dados.
2. **Capacidade Ociosa:** A capacidade ociosa de **${ociosidadeMinutos}** minutos na equipe (${ociosidadePorcentagem}% do total disponível) indica tempo livre produtivo que pode ser revertido em campanhas de agendamentos ou combos direcionados.
`;
  }

  if (isCapacity) {
    return intro + `
### 🔍 ANÁLISE DETALHADA: CAPACITY & ESCALAS DE TRABALHO
1. **Gargalos Operacionais:** Com **${metrics.profissionaisAtivos}** profissionais ativos e **${metrics.agendamentosTotal}** agendamentos no total, a taxa de ocupação consolidada é de **${metrics.taxaOcupacao}%**, com **${metrics.tempoAgendado}** minutos de atendimento efetuado frente a uma capacidade real disponível de **${metrics.capacidadeReal}** minutos.
2. **Distribuição:** Recomendamos adequar a distribuição de horários para os profissionais com maiores taxas de ociosidade calculadas no painel.
`;
  }

  return intro + `
### 🔮 CONCLUSÕES & PRÓXIMOS PASSOS
Com base na auditoria analítica dos dados reais, o negócio possui uma base de **${metrics.clientesTotal}** clientes. Recomenda-se focar na reativação dos **${metrics.clientesInativos}** clientes inativos e em preencher os **${ociosidadeMinutos}** minutos de capacidade ociosa (${ociosidadePorcentagem}% da escala) de seus **${metrics.profissionaisAtivos}** profissionais cadastrados.
`;
}
