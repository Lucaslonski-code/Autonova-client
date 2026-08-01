/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { useToast } from '../contexts/ToastContext';
import { 
  Cpu, Send, Sparkles, History, Zap, FileText, Shield, 
  TrendingUp, BarChart3, LineChart, Activity, RefreshCw, CheckCircle2,
  AlertTriangle, Lightbulb
} from 'lucide-react';
import { runAdvisorEngine } from '../advisor/advisorEngine';
import { AdvisorReport } from '../advisor/types';
import { formatCurrency } from '../advisor/advisorUtils';

export const AiCenterPage: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [report, setReport] = useState<AdvisorReport | null>(null);
  const [logs, setLogs] = useState<Array<{ id: string; prompt: string; report: AdvisorReport }>>([]);
  const [isPending, setIsPending] = useState(false);
  const [activeResponse, setActiveResponse] = useState<string | null>(null);
  const [isRefreshingIndicators, setIsRefreshingIndicators] = useState(false);
  
  const { addToast } = useToast();

  const calculateAll = async (queryText: string = '', isSilent: boolean = false) => {
    setIsPending(true);
    try {
      if (!isSilent) {
        addToast('info', 'Processando requisição', 'O Advisor Corporativo está auditando a integridade dos bancos de dados estratégicos...');
      }
      
      const newReport = await runAdvisorEngine(queryText);
      setReport(newReport);
      setActiveResponse(newReport.executiveMemo);
      
      if (queryText.trim()) {
        setLogs(prev => [
          {
            id: `log-${Date.now()}`,
            prompt: queryText,
            report: newReport
          },
          ...prev
        ]);
      }
      
      if (!isSilent) {
        addToast('success', 'Auditoria finalizada', 'Relatório gerencial gerado com sucesso.');
      }
    } catch (err) {
      console.error(err);
      addToast('error', 'Erro', 'A inteligência analítica está temporariamente indisponível.');
    } finally {
      setIsPending(false);
    }
  };

  useEffect(() => {
    calculateAll('', true);
  }, []);

  const handleQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    setPrompt('');
    await calculateAll(queryText);
  };

  const handleRefreshData = async () => {
    setIsRefreshingIndicators(true);
    try {
      await calculateAll(prompt, true);
      addToast('success', 'Sincronização concluída', 'Todos os indicadores financeiros e operacionais foram re-auditados com sucesso.');
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível re-auditar os indicadores operacionais.');
    } finally {
      setIsRefreshingIndicators(false);
    }
  };

  const presetQuestions = [
    { 
      title: 'Auditoria de DRE & Margem', 
      desc: 'Análise de sazonalidade, faturamento consolidado e margens de lucro.', 
      query: 'Realizar uma auditoria gerencial do faturamento, despesas operacionais e margem líquida projetada do trimestre.' 
    },
    { 
      title: 'Engenharia de Portfólio', 
      desc: 'Modelagem de combos com maior ticket médio e serviços de alta conversão.', 
      query: 'Mapear serviços subprecificados ou de baixa conversão na plataforma e sugerir combos estratégicos para elevação do ticket médio.' 
    },
    { 
      title: 'Capacity & Turnos de Equipe', 
      desc: 'Identificação de ociosidade, gargalos na agenda e otimização de horários.', 
      query: 'Analisar taxa de ocupação dos colaboradores, identificar profissionais ociosos ou gargalos na agenda, e propor modelo de otimização de turnos.' 
    }
  ];

  const metrics = report?.metrics;

  const executivePipelines = [
    { 
      title: 'Faturamento Consolidado', 
      value: metrics ? formatCurrency(metrics.faturamento) : 'Calculando...', 
      status: 'Sincronizado', 
      icon: <TrendingUp size={16} className="text-blue-400" />,
      detail: 'Estimado via agendamentos concluídos'
    },
    { 
      title: 'Capacidade & Ocupação', 
      value: metrics ? `${metrics.taxaOcupacao}% Ocupação` : 'Calculando...', 
      status: 'Analisado', 
      icon: <LineChart size={16} className="text-blue-400" />,
      detail: `${metrics?.agendamentosRealizados || 0} de ${metrics?.agendamentosTotal || 0} agendados`
    },
    { 
      title: 'Ticket Médio', 
      value: metrics ? formatCurrency(metrics.ticketMedio) : 'Calculando...', 
      status: 'Monitorado', 
      icon: <BarChart3 size={16} className="text-blue-400" />,
      detail: 'Média por agendamento concluído'
    },
    { 
      title: 'Atração & Retenção', 
      value: metrics ? `${metrics.clientesAtivos} Ativos` : 'Calculando...', 
      status: 'Mapeado', 
      icon: <Activity size={16} className="text-blue-400" />,
      detail: `${metrics?.clientesInativos || 0} clientes inativos`
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in select-none">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-brand-border/40 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white font-display tracking-tight flex items-center gap-2">
            AutoNova AI <span className="text-blue-400 font-light text-base">Advisor Estratégico</span> <Sparkles size={16} className="text-blue-400 animate-pulse" />
          </h1>
          <p className="text-xs text-brand-text-muted mt-1">
            Centro integrado de inteligência corporativa. Auditoria analítica contínua de fluxo de caixa, capacidade de agenda e indicadores de rentabilidade.
          </p>
        </div>

        <Button 
          variant="outline" 
          size="sm" 
          className="border-blue-500/20 hover:border-blue-500/40 text-xs font-mono h-9 text-blue-400 hover:bg-blue-500/5"
          leftIcon={<RefreshCw size={12} className={`${isRefreshingIndicators ? 'animate-spin' : ''}`} />}
          onClick={handleRefreshData}
          disabled={isRefreshingIndicators || isPending}
        >
          {isRefreshingIndicators ? 'Sincronizando...' : 'Recalcular Indicadores'}
        </Button>
      </div>

      {/* STRATEGIC PIPELINES ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {executivePipelines.map((pipe, idx) => (
          <Card key={idx} className="bg-gradient-to-b from-brand-surface to-brand-bg border-brand-border/60 hover:border-blue-500/30 transition-all duration-300">
            <div className="flex justify-between items-start">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-brand-text-muted font-mono uppercase tracking-wider">{pipe.title}</span>
                <span className="text-base font-bold text-white mt-1.5 font-display">{pipe.value}</span>
                <span className="text-[10px] text-brand-text-weak mt-1">{pipe.detail}</span>
              </div>
              <div className="p-2 rounded-lg bg-blue-500/5 border border-blue-500/10 text-blue-400 shrink-0">
                {pipe.icon}
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-brand-border/30">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span className="text-[9px] font-bold font-mono text-blue-400 uppercase tracking-widest">{pipe.status}</span>
            </div>
          </Card>
        ))}
      </div>

      {/* CORE ADVISOR GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Column: Directives & Response Memo */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Executive Memorandum Container */}
          <Card className="bg-brand-surface border-brand-border shadow-2xl overflow-hidden flex flex-col justify-between min-h-[420px]">
            <div className="border-b border-brand-border/40 px-6 py-4 bg-brand-surface/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Cpu size={14} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white font-display uppercase tracking-wider">Console de Análise Corporativa</h3>
                  <p className="text-[10px] text-brand-text-muted mt-0.5">Cruzamento dinâmico de dados financeiros e operacionais</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-[10px] bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-mono uppercase tracking-wider font-bold">
                <Shield size={10} /> Secure Engine
              </div>
            </div>

            <CardContent className="p-6 flex-1 flex flex-col justify-between">
              {isPending ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-4 py-16">
                  <div className="h-7 w-7 border-2 border-brand-border border-t-blue-500 rounded-full animate-spin" />
                  <div className="flex flex-col items-center gap-1 text-center">
                    <p className="text-xs text-blue-400 font-mono uppercase tracking-wider font-semibold animate-pulse">Auditando bases de dados corporativas...</p>
                    <p className="text-[10px] text-brand-text-weak">Cruzando DRE consolidado, ociosidade de profissionais e sazonalidade de canais</p>
                  </div>
                </div>
              ) : activeResponse ? (
                <div className="animate-fade-in flex flex-col gap-5">
                  {/* Executive Memo Document Header */}
                  <div className="border-l-2 border-blue-500 pl-4 py-1 bg-blue-500/5 rounded-r-lg flex flex-col gap-1">
                    <div className="flex justify-between items-center text-[9px] font-bold text-blue-400 font-mono uppercase tracking-wider">
                      <span>MEMORANDO DE DIRETRIZ ESTRATÉGICA</span>
                      <span>REF-ID: AN-{Math.floor(100000 + Math.random() * 900000)}</span>
                    </div>
                    <p className="text-[11px] text-white font-semibold">Análise consolidada via AutoNova Cognitive Advisor.</p>
                  </div>

                  {/* Clean Markdown rendering stylized as a professional corporate memo */}
                  <div className="prose prose-invert max-w-none text-xs text-white leading-relaxed space-y-3.5 pt-1.5">
                    {activeResponse.split('\n').map((line, i) => {
                      if (line.startsWith('###')) {
                        return (
                          <h4 key={i} className="text-xs font-bold text-white font-display uppercase tracking-widest border-b border-brand-border/40 pb-1 mt-4 mb-2 flex items-center gap-1.5 text-blue-400">
                            <CheckCircle2 size={12} className="text-blue-500 shrink-0" />
                            {line.replace('###', '').trim()}
                          </h4>
                        );
                      }
                      if (line.startsWith('**') || line.startsWith('💡')) {
                        return (
                          <p key={i} className="font-bold text-white mt-3 flex items-start gap-1.5">
                            <span className="text-blue-400">•</span>
                            {line.replace(/\*\*|💡/g, '').trim()}
                          </p>
                        );
                      }
                      if (line.startsWith('-') || line.startsWith('1.') || line.startsWith('2.') || line.startsWith('3.')) {
                        return (
                          <li key={i} className="ml-5 list-disc mt-1 text-brand-text-muted leading-relaxed font-sans">
                            {line.replace(/^- |^\d+\. /, '').trim()}
                          </li>
                        );
                      }
                      return <p key={i} className="text-brand-text-muted mt-1 leading-relaxed font-sans">{line.trim()}</p>;
                    })}
                  </div>

                  {/* Document Footer */}
                  <div className="border-t border-brand-border/40 pt-4 mt-6 flex justify-between items-center text-[9px] font-mono text-brand-text-weak select-none">
                    <span>PROCESSADO EM: {new Date().toLocaleDateString('pt-BR')} • {new Date().toLocaleTimeString('pt-BR')}</span>
                    <span>AUTONOVA COGNITIVE ENGINE V1.2</span>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-16 text-brand-text-muted gap-3.5 select-none">
                  <FileText size={36} className="text-blue-500/20" />
                  <div className="max-w-md">
                    <p className="text-xs font-semibold text-white font-display uppercase tracking-wider">Diretrizes de Auditoria Prontas</p>
                    <p className="text-[11px] text-brand-text-muted mt-1.5 leading-relaxed">
                      Selecione um dos modelos corporativos de auditoria estratégica abaixo ou insira sua própria diretriz de análise financeira e operacional no console de pesquisa para emitir o relatório executivo correspondente.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>

            {/* Input Bar inside Memo container */}
            <div className="p-4 border-t border-brand-border/40 bg-brand-bg flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Formular diretriz corporativa (Ex: Como alavancar margem do trimestre?)"
                  disabled={isPending}
                  onKeyDown={(e) => e.key === 'Enter' && handleQuery(prompt)}
                  className="w-full bg-brand-surface border border-brand-border rounded-[12px] h-[44px] pl-4 pr-12 text-xs text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 placeholder:text-brand-text-weak transition-all"
                />
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-brand-text-weak font-bold select-none uppercase tracking-wider">
                  ENTER
                </div>
              </div>
              <Button 
                variant="primary" 
                size="sm" 
                className="h-[44px] px-6 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 border-blue-600 text-white hover:border-blue-700 focus:ring-blue-500/20 shrink-0"
                disabled={!prompt.trim() || isPending}
                onClick={() => handleQuery(prompt)}
                leftIcon={<Send size={12} />}
              >
                Gerar Relatório
              </Button>
            </div>
          </Card>

          {/* Preset Buttons Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {presetQuestions.map((q, idx) => (
              <button
                key={idx}
                disabled={isPending}
                onClick={() => handleQuery(q.query)}
                className="text-left bg-brand-surface border border-brand-border hover:border-blue-500/40 p-4 rounded-[16px] transition-all duration-200 shadow-premium hover:-translate-y-0.5 active:scale-95 disabled:opacity-40 group animate-fade-in"
              >
                <h5 className="text-xs font-bold text-white font-display flex items-center gap-1.5 group-hover:text-blue-400 transition-colors">
                  <Zap size={11} className="text-blue-400 shrink-0" />
                  {q.title}
                </h5>
                <p className="text-[10px] text-brand-text-muted mt-2 leading-relaxed">{q.desc}</p>
              </button>
            ))}
          </div>

        </div>

        {/* Right Column: Historical Reports & Insights */}
        <div className="flex flex-col gap-6">
          
          {/* Historical Memos Card */}
          <Card className="flex flex-col bg-brand-surface border-brand-border/80">
            <CardHeader className="border-b border-brand-border/40 pb-4 mb-2">
              <div className="flex items-center gap-2 text-white">
                <History size={16} className="text-brand-text-muted" />
                <CardTitle className="text-sm font-bold font-display uppercase tracking-wider">Histórico de Memorandos</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 max-h-[220px] overflow-y-auto divide-y divide-brand-border/40 mt-1 scrollbar-none">
              {logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-brand-text-muted select-none gap-2">
                  <FileText size={24} className="text-brand-text-weak/30" />
                  <p className="text-xs italic">Nenhum memorando gerado anteriormente.</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div 
                    key={log.id} 
                    className="py-3 px-2 rounded-lg hover:bg-brand-surface-hover/40 transition-all cursor-pointer flex flex-col gap-1.5 border border-transparent hover:border-brand-border/40 mt-1 first:mt-0" 
                    onClick={() => {
                      setReport(log.report);
                      setActiveResponse(log.report.executiveMemo);
                    }}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <p className="text-xs font-bold text-white truncate max-w-[150px]">{log.prompt}</p>
                      <span className="text-[8px] font-mono bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded-[6px] border border-blue-500/20 tracking-wider">REPORT</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-brand-text-muted font-mono">
                      <span className="text-blue-400 font-bold">AutoNova Cognitive</span>
                      <span>{new Date(parseInt(log.id.split('-')[1])).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Riscos & Gargalos Detectados */}
          {report && (
            <Card className="bg-gradient-to-b from-brand-surface to-brand-bg border-brand-border/60">
              <CardHeader className="border-b border-brand-border/30 pb-3">
                <div className="flex items-center gap-2 text-white">
                  <AlertTriangle size={16} className="text-amber-500 animate-pulse" />
                  <CardTitle className="text-sm font-bold font-display uppercase tracking-wider">Riscos & Gargalos</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 flex flex-col gap-3 max-h-[220px] overflow-y-auto scrollbar-none">
                {report.alerts.length === 0 ? (
                  <div className="text-xs text-brand-text-muted italic py-4">Nenhum risco operacional detectado no momento.</div>
                ) : (
                  report.alerts.map((alert) => (
                    <div key={alert.id} className="p-2.5 rounded-lg bg-brand-surface-hover/20 border border-brand-border/30 flex gap-2.5 items-start">
                      <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                        alert.type === 'danger' ? 'bg-red-500 animate-pulse' : alert.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
                      }`} />
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-white">{alert.title}</span>
                        <span className="text-[10px] text-brand-text-muted leading-relaxed">{alert.description}</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {/* Sugestões de Otimização */}
          {report && (
            <Card className="bg-gradient-to-b from-brand-surface to-brand-bg border-brand-border/60">
              <CardHeader className="border-b border-brand-border/30 pb-3">
                <div className="flex items-center gap-2 text-white">
                  <Lightbulb size={16} className="text-blue-400" />
                  <CardTitle className="text-sm font-bold font-display uppercase tracking-wider">Sugestões de Otimização</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 flex flex-col gap-3 max-h-[220px] overflow-y-auto scrollbar-none">
                {report.recommendations.map((rec) => (
                  <div key={rec.id} className="p-2.5 rounded-lg bg-brand-surface-hover/20 border border-brand-border/30 flex justify-between items-start gap-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-bold text-white">{rec.title}</span>
                      <span className="text-[10px] text-brand-text-muted leading-relaxed">{rec.description}</span>
                    </div>
                    <span className={`text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0 ${
                      rec.impact === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
                      rec.impact === 'medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    }`}>
                      {rec.impact}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

        </div>

      </div>
    </div>
  );
};
