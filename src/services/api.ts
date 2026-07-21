/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Camada de comunicação com o backend REAL (AllProject). Toda rota, nome de
 * campo, enum e obrigatoriedade abaixo foi conferida diretamente contra o
 * código-fonte do backend (models/controllers/routes/schemas). O backend é
 * imutável — este arquivo foi corrigido para se adaptar a ele, nunca o
 * contrário. Ver /mnt/user-data/outputs para o relatório de implementação
 * completo (correção dos achados C-01 a C-08, A-01 a A-09, M-01 a M-06).
 */

import {
  Company, CompanySegment, Client, Service, Professional, Account, AccountRole,
  Appointment, Integration, Block, Availability, Product, Order
} from '../types';

const BASE_URL = 'https://api.autonovasoftware.com/api';

class ApiService {
  private get token(): string | null {
    return localStorage.getItem('autonova_token');
  }

  private set token(val: string | null) {
    if (val) {
      localStorage.setItem('autonova_token', val);
      // Uma sessão nova/renovada rearma o guard de 401 (ver
      // `triggerUnauthorized`), para que uma futura expiração de token
      // volte a disparar o fluxo de logout normalmente.
      this.handling401 = false;
    } else {
      localStorage.removeItem('autonova_token');
    }
  }

  /** Callback opcional, registrado pelo AuthContext, disparado em qualquer 401. */
  public onUnauthorized: (() => void) | null = null;

  // CORREÇÃO (auditoria adversarial — concorrência de 401): se várias
  // requisições estiverem em voo e mais de uma retornar 401 (comum quando
  // o token expira com múltiplas chamadas simultâneas em andamento), este
  // guard garante que `onUnauthorized()` (que limpa a sessão e navega para
  // o login) só seja disparado uma única vez, evitando múltiplas entradas
  // duplicadas no histórico de navegação e chamadas redundantes de logout.
  private handling401 = false;
  private triggerUnauthorized(): void {
    if (this.handling401) return;
    this.handling401 = true;
    if (this.onUnauthorized) this.onUnauthorized();
  }

  // --- MOTOR DE REQUISIÇÃO (rotas sob /api) ---
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers || {});
    if (this.token) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers
    });

    if (response.status === 401) {
      this.triggerUnauthorized();
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      let msg = errorData.erro || errorData.message || `Falha na requisição: Código ${response.status}`;
      if (Array.isArray(msg)) {
        msg = msg.join(', ');
      } else if (errorData.erros) {
        msg = Array.isArray(errorData.erros) ? errorData.erros.join(', ') : JSON.stringify(errorData.erros);
      }
      throw new Error(msg);
    }

    return response.json() as Promise<T>;
  }

  /**
   * GET /perfil — rota montada na RAIZ do backend (fora do prefixo /api),
   * portanto chamada aqui com fetch() direto, sem BASE_URL (correção do
   * achado M-01). Devolve o papel (role), segmento e módulos REAIS e
   * autoritativos da sessão atual — usada para eliminar o fallback
   * `role: 'admin'` do login (correção do achado C-04) e para expor
   * `modulos` à interface (correção do achado A-09).
   */
  async getPerfil(): Promise<{ usuarioId: string; empresaId: string; role: AccountRole; segmento: CompanySegment; modulos: { agenda: boolean; pedidos: boolean } } | null> {
    if (!this.token) return null;
    try {
 const response = await fetch('https://api.autonovasoftware.com/perfil', {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      if (response.status === 401) {
        this.triggerUnauthorized();
      }
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }

  // --- AUTENTICAÇÃO ---
  async signin(email: string, password: string): Promise<{ token: string; usuario: any }> {
    const data = await this.request<{ token: string; usuario: any }>('/signin', {
      method: 'POST',
      body: JSON.stringify({ email, senha: password })
    });
    this.token = data.token;

    // O backend NÃO devolve `role` em /signin (authService.loginService só
    // retorna _id/nome/email/empresaId). Buscamos o papel real em /perfil em
    // vez de assumir um valor padrão — correção do achado C-04.
    const perfil = await this.getPerfil();

    const account: Account = {
      id: data.usuario._id || data.usuario.id,
      name: data.usuario.nome,
      email: data.usuario.email,
      empresaId: data.usuario.empresaId,
      role: (perfil?.role as AccountRole) || 'user'
    };
    localStorage.setItem('autonova_session_user', JSON.stringify(account));
    return data;
  }

  async signup(companyName: string, name: string, email: string, segment: CompanySegment, passwordSecret: string): Promise<any> {
    const payload = {
      empresa: {
        nome: companyName,
        segmento: segment
      },
      usuario: {
        nome: name,
        email,
        senha: passwordSecret
      }
    };

    const data = await this.request<any>('/signup', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (data.token && data.usuario) {
      this.token = data.token;
      const account: Account = {
        id: data.usuario._id || data.usuario.id,
        name: data.usuario.nome,
        email: data.usuario.email,
        empresaId: data.usuario.empresaId,
        role: (data.usuario.role as AccountRole) || 'user'
      };
      localStorage.setItem('autonova_session_user', JSON.stringify(account));
    }
    return data;
  }

  async esqueciSenha(email: string): Promise<any> {
    return this.request<any>('/esqueci-senha', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  }

  logoutLocal(): void {
    this.token = null;
    localStorage.removeItem('autonova_session_user');
  }

  // --- CONTAS DE ACESSO (Usuario) — distintas de Profissional. O backend
  // NÃO expõe nenhuma rota de listagem/leitura de Usuario (usuarioRoutes.js
  // só tem POST /usuario, PUT /usuario/:id/promover-admin e
  // PUT /usuario/:id/rebaixar-admin) — essa é uma limitação real do
  // backend que a interface deve respeitar, não contornar (correção do
  // achado A-07). ---
  async createAccessAccount(nome: string, email: string, senha: string): Promise<{ _id: string; nome: string; email: string; role: AccountRole }> {
    return this.request<any>('/usuario', {
      method: 'POST',
      body: JSON.stringify({ nome, email, senha })
    });
  }

  async promoteToAdmin(usuarioId: string): Promise<{ mensagem: string; usuarioId: string }> {
    return this.request<any>(`/usuario/${usuarioId}/promover-admin`, { method: 'PUT' });
  }

  async demoteFromAdmin(usuarioId: string): Promise<{ mensagem: string; usuarioId: string }> {
    return this.request<any>(`/usuario/${usuarioId}/rebaixar-admin`, { method: 'PUT' });
  }

  // --- EMPRESA ---
  // Observação: não existe rota POST /empresa no backend (empresaRoutes.js
  // só define GET /empresa, PUT /empresa/:id, DELETE /empresa/:id) — o
  // método `createCompany` foi removido por não ter contrato correspondente
  // (não é chamado por nenhuma tela; ver relatório de implementação).
  async getActiveCompany(): Promise<Company> {
    const doc: any = await this.request<any>('/empresa');
    return this.mapCompanyToFrontend(doc);
  }

  /**
   * Atualiza a empresa preservando qualquer campo válido não tocado pelo
   * chamador (regra de preservação de dados). Como `segment` agora usa
   * exatamente os 13 valores do enum `Empresa.segmento` (sem tradução),
   * o reenvio do valor já lido é sempre sem perda — correção do achado C-02.
   */
  async updateActiveCompany(company: Partial<Company>): Promise<Company> {
    const active = await this.getActiveCompany();
    const merged: Company = { ...active, ...company };
    const payload = this.mapCompanyToBackend(merged);
    const doc: any = await this.request<any>(`/empresa/${active.id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return this.mapCompanyToFrontend(doc);
  }

  /**
   * O backend não possui multi-filial: GET /empresa sempre devolve a única
   * empresa do token (empresaController.listarEmpresas). Mantido como
   * wrapper de 1 elemento apenas para não quebrar assinatura; a narrativa
   * de "múltiplas unidades" foi removida da UI (correção do achado A-06).
   */
  async getCompanies(): Promise<Company[]> {
    const doc = await this.getActiveCompany();
    return [doc];
  }

  // --- CLIENTES ---
  async getClients(): Promise<Client[]> {
    const docs = await this.request<any[]>('/cliente');
    return docs.map(d => this.mapClientToFrontend(d));
  }

  async createClient(client: Omit<Client, 'id' | 'createdAt'>): Promise<Client> {
    const doc = await this.request<any>('/cliente', {
      method: 'POST',
      body: JSON.stringify(this.mapClientToBackend(client))
    });
    return this.mapClientToFrontend(doc);
  }

  async updateClient(id: string, data: Partial<Client>): Promise<Client> {
    // clienteSchema (Zod, backend) exige nome+telefone em toda atualização
    // (rota aplica validate(clienteSchema) sem tornar nada opcional). Por
    // isso, buscamos o registro atual e mesclamos antes de enviar, em vez
    // de assumir que o formulário sempre envia o objeto completo.
    const current = await this.request<any>(`/cliente/${id}`);
    const currentMapped = this.mapClientToFrontend(current);
    const merged: Client = { ...currentMapped, ...data };
    const doc = await this.request<any>(`/cliente/${id}`, {
      method: 'PUT',
      body: JSON.stringify(this.mapClientToBackend(merged))
    });
    return this.mapClientToFrontend(doc);
  }

  async deleteClient(id: string): Promise<void> {
    await this.request<any>(`/cliente/${id}`, { method: 'DELETE' });
  }

  // --- SERVIÇOS ---
  async getServices(): Promise<Service[]> {
    const docs = await this.request<any[]>('/servico');
    return docs.map(d => this.mapServiceToFrontend(d));
  }

  async createService(service: Omit<Service, 'id' | 'createdAt'>): Promise<Service> {
    const doc = await this.request<any>('/servico', {
      method: 'POST',
      body: JSON.stringify(this.mapServiceToBackend(service))
    });
    return this.mapServiceToFrontend(doc);
  }

  async updateService(id: string, data: Partial<Service>): Promise<Service> {
    const doc = await this.request<any>(`/servico/${id}`, {
      method: 'PUT',
      body: JSON.stringify(this.mapServiceToBackend(data))
    });
    return this.mapServiceToFrontend(doc);
  }

  async deleteService(id: string): Promise<void> {
    await this.request<any>(`/servico/${id}`, { method: 'DELETE' });
  }

  // --- PROFISSIONAIS (prestadores de serviço agendáveis; NÃO são contas de
  // acesso — ver createAccessAccount/promoteToAdmin/demoteFromAdmin para
  // isso). Apenas nome/ativo são enviados: é tudo que o Model Profissional
  // suporta (correção do achado C-08). ---
  async getProfessionals(): Promise<Professional[]> {
    const docs = await this.request<any[]>('/profissional');
    return docs.map(d => this.mapProfessionalToFrontend(d));
  }

  async createProfessional(prof: Omit<Professional, 'id' | 'createdAt'>): Promise<Professional> {
    const doc = await this.request<any>('/profissional', {
      method: 'POST',
      body: JSON.stringify(this.mapProfessionalToBackend(prof))
    });
    return this.mapProfessionalToFrontend(doc);
  }

  async updateProfessional(id: string, data: Partial<Professional>): Promise<Professional> {
    const doc = await this.request<any>(`/profissional/${id}`, {
      method: 'PUT',
      body: JSON.stringify(this.mapProfessionalToBackend(data))
    });
    return this.mapProfessionalToFrontend(doc);
  }

  async deleteProfessional(id: string): Promise<void> {
    await this.request<any>(`/profissional/${id}`, { method: 'DELETE' });
  }

  // --- AGENDAMENTOS ---
  async getAppointments(): Promise<Appointment[]> {
    const docs = await this.request<any[]>('/agendamento');
    return docs.map(d => this.mapAppointmentToFrontend(d));
  }

  async getAppointmentById(id: string): Promise<Appointment> {
    const doc = await this.request<any>(`/agendamento/${id}`);
    return this.mapAppointmentToFrontend(doc);
  }

  async createAppointment(apt: Omit<Appointment, 'id' | 'createdAt' | 'durationMinutes' | 'price'>): Promise<Appointment> {
    const isoDateTime = new Date(`${apt.date}T${apt.time}:00`).toISOString();
    const payload = {
      clienteId: apt.clientId,
      profissionalId: apt.professionalId,
      servicoId: apt.serviceId,
      dataHora: isoDateTime,
      observacoes: apt.notes || ''
    };
    const doc = await this.request<any>('/agendamento', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return this.mapAppointmentToFrontend(doc);
  }

  /**
   * CORREÇÃO DO ACHADO C-01 (crítico): a rota PUT /agendamento/:id aplica
   * `validate(agendamentoSchema)`, cujo schema Zod exige clienteId,
   * profissionalId, servicoId e dataHora em TODA atualização (nenhum é
   * opcional; só `observacoes` é). Um payload parcial como `{status}`
   * sempre resultava em HTTP 400. Aqui, sempre buscamos o agendamento atual
   * e mesclamos com os campos alterados antes de enviar o PUT, garantindo
   * que os 4 campos obrigatórios estejam sempre presentes.
   */
  async updateAppointment(id: string, data: Partial<Appointment>): Promise<Appointment> {
    const current = await this.getAppointmentById(id);
    const merged: Appointment = { ...current, ...data };

    const isoDateTime = new Date(`${merged.date}T${merged.time}:00`).toISOString();
    const payload = {
      clienteId: merged.clientId,
      profissionalId: merged.professionalId,
      servicoId: merged.serviceId,
      dataHora: isoDateTime,
      observacoes: merged.notes || '',
      status: merged.status
    };

    const doc = await this.request<any>(`/agendamento/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return this.mapAppointmentToFrontend(doc);
  }

  async deleteAppointment(id: string): Promise<void> {
    await this.request<any>(`/agendamento/${id}`, { method: 'DELETE' });
  }

  // --- INTEGRAÇÕES — apenas Google Calendar tem suporte real no backend
  // (googleRoutes.js). WhatsApp/Stripe/Mercado Pago foram removidos por não
  // terem nenhum model/rota correspondente (correção do achado A-05); não
  // simulamos mais cartões "desconectados" para integrações inexistentes. ---
  async getIntegrations(): Promise<Integration[]> {
    const company = await this.getActiveCompany();
    return [
      {
        id: 'int-google-calendar',
        name: 'Google Calendar Sync',
        provider: 'google_calendar',
        type: 'calendar',
        description: 'Sincronize automaticamente os agendamentos da AutoNova com o Google Agenda dos profissionais.',
        status: company.googleConnected ? 'connected' : 'disconnected',
        logoType: 'google',
      }
    ];
  }

  async toggleIntegration(id: string): Promise<void> {
    if (id !== 'int-google-calendar') {
      throw new Error('Integração não suportada neste ambiente.');
    }
    const company = await this.getActiveCompany();
    if (company.googleConnected) {
      throw new Error('Para desligar a sincronização, remova as permissões no seu painel do Google.');
    }
    const authData = await this.request<{ authUrl: string }>(`/google/auth/${company.id}`);
    if (authData.authUrl) {
      window.location.href = authData.authUrl;
    }
  }

  // --- PRODUTOS ---
  async getProducts(): Promise<Product[]> {
    const docs = await this.request<any[]>('/produtos');
    return docs.map(d => this.mapProductToFrontend(d));
  }

  async getProductById(id: string): Promise<Product> {
    const doc = await this.request<any>(`/produto/${id}`);
    return this.mapProductToFrontend(doc);
  }

  async createProduct(product: Omit<Product, 'id' | 'createdAt'>): Promise<Product> {
    const payload = {
      nome: product.name,
      imagem: product.imageUrl || '',
      descricao: product.description || '',
      categoria: product.category || 'Geral',
      preco: Number(product.price || 0),
      destaque: !!product.highlight,
      ativo: product.status !== 'inactive'
    };
    const doc = await this.request<any>('/produto', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return this.mapProductToFrontend(doc);
  }

  async updateProduct(id: string, product: Partial<Product>): Promise<Product> {
    const payload: any = {};
    if (product.name !== undefined) payload.nome = product.name;
    if (product.imageUrl !== undefined) payload.imagem = product.imageUrl;
    if (product.description !== undefined) payload.descricao = product.description;
    if (product.category !== undefined) payload.categoria = product.category;
    if (product.price !== undefined) payload.preco = Number(product.price);
    if (product.highlight !== undefined) payload.destaque = !!product.highlight;
    if (product.status !== undefined) payload.ativo = product.status !== 'inactive';

    const doc = await this.request<any>(`/produto/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return this.mapProductToFrontend(doc);
  }

  async deleteProduct(id: string): Promise<void> {
    await this.request<any>(`/produto/${id}`, { method: 'DELETE' });
  }

  // --- PEDIDOS ---
  async getOrders(): Promise<Order[]> {
    const docs = await this.request<any[]>('/pedidos');
    return docs.map(d => this.mapOrderToFrontend(d));
  }

  async getOrderById(id: string): Promise<Order> {
    const doc = await this.request<any>(`/pedido/${id}`);
    return this.mapOrderToFrontend(doc);
  }

  async createOrder(order: Omit<Order, 'id' | 'createdAt' | 'totalValue'>): Promise<Order> {
    const payload = {
      clienteId: order.clientId,
      itens: order.items.map(item => ({
        produtoId: item.productId,
        quantidade: Number(item.quantity || 1),
        precoUnitario: Number(item.priceUnit || 0)
      })),
      observacoes: order.notes || '',
      previsaoEntrega: Number(order.deliveryEstimatedMinutes || 0),
      // CORREÇÃO: `origem` nunca era enviada ao backend (Pedido.origem
      // sempre caía no default "gpt" do schema, mesmo quando a tela de
      // Pedidos tentava marcar 'gpt' manualmente) — achado M-05 corrigido
      // enviando a origem real informada pelo chamador.
      origem: order.origin || 'painel'
    };
    const doc = await this.request<any>('/pedido', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return this.mapOrderToFrontend(doc);
  }

  async updateOrder(id: string, order: Partial<Order>): Promise<Order> {
    const payload: any = {};
    if (order.clientId !== undefined) payload.clienteId = order.clientId;
    if (order.items !== undefined) {
      payload.itens = order.items.map(item => ({
        produtoId: item.productId,
        quantidade: Number(item.quantity || 1),
        precoUnitario: Number(item.priceUnit || 0)
      }));
    }
    if (order.notes !== undefined) payload.observacoes = order.notes;
    if (order.deliveryEstimatedMinutes !== undefined) payload.previsaoEntrega = Number(order.deliveryEstimatedMinutes);
    if (order.status !== undefined) payload.status = this.mapOrderStatusToBackend(order.status);
    if (order.origin !== undefined) payload.origem = order.origin;

    const doc = await this.request<any>(`/pedido/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return this.mapOrderToFrontend(doc);
  }

  async deleteOrder(id: string): Promise<void> {
    await this.request<any>(`/pedido/${id}`, { method: 'DELETE' });
  }

  // --- BLOQUEIOS DE PROFISSIONAL (correção do achado A-01: métodos já
  // existiam corretos, agora consumidos por uma tela real) ---
  async getBlocks(professionalId: string): Promise<Block[]> {
    const docs = await this.request<any[]>(`/bloqueio-profissional/profissional/${professionalId}`);
    return docs.map(d => this.mapBlockToFrontend(d));
  }

  async createBlock(block: Omit<Block, 'id'>): Promise<Block> {
    const payload = {
      profissionalId: block.professionalId,
      inicio: block.startDate,
      fim: block.endDate,
      motivo: block.reason || ''
    };
    const doc = await this.request<any>('/bloqueio-profissional', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return this.mapBlockToFrontend(doc);
  }

  async updateBlock(id: string, block: Partial<Block>): Promise<Block> {
    const payload: any = {};
    if (block.professionalId !== undefined) payload.profissionalId = block.professionalId;
    if (block.startDate !== undefined) payload.inicio = block.startDate;
    if (block.endDate !== undefined) payload.fim = block.endDate;
    if (block.reason !== undefined) payload.motivo = block.reason;

    const doc = await this.request<any>(`/bloqueio-profissional/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return this.mapBlockToFrontend(doc);
  }

  async deleteBlock(id: string): Promise<void> {
    await this.request<any>(`/bloqueio-profissional/${id}`, { method: 'DELETE' });
  }

  // --- DISPONIBILIDADE (correção do achado A-01) ---
  async getAvailabilities(professionalId: string): Promise<Availability[]> {
    const docs = await this.request<any[]>(`/disponibilidade/profissional/${professionalId}`);
    return docs.map(d => this.mapAvailabilityToFrontend(d));
  }

  async createAvailability(avail: Omit<Availability, 'id'>): Promise<Availability> {
    const payload = {
      profissionalId: avail.professionalId,
      diaSemana: Number(avail.dayOfWeek),
      horaInicio: avail.startTime,
      horaFim: avail.endTime
    };
    const doc = await this.request<any>('/disponibilidade', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return this.mapAvailabilityToFrontend(doc);
  }

  async updateAvailability(id: string, avail: Partial<Availability>): Promise<Availability> {
    const payload: any = {};
    if (avail.professionalId !== undefined) payload.profissionalId = avail.professionalId;
    if (avail.dayOfWeek !== undefined) payload.diaSemana = Number(avail.dayOfWeek);
    if (avail.startTime !== undefined) payload.horaInicio = avail.startTime;
    if (avail.endTime !== undefined) payload.horaFim = avail.endTime;

    const doc = await this.request<any>(`/disponibilidade/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return this.mapAvailabilityToFrontend(doc);
  }

  async deleteAvailability(id: string): Promise<void> {
    await this.request<any>(`/disponibilidade/${id}`, { method: 'DELETE' });
  }

  // --- HORÁRIOS LIVRES (correção do achado A-02) ---
  async getFreeHours(professionalId: string, date: string, serviceId: string): Promise<string[]> {
    return this.request<string[]>(`/profissional/${professionalId}/horarios-livres?data=${date}&servicoId=${serviceId}`);
  }

  // ============================================================
  // MAPPERS — cada um comentado com a correção aplicada.
  // ============================================================

  /**
   * CORREÇÃO C-05: removidos address/subdomain/document/logoUrl (sem
   * suporte em Empresa). CORREÇÃO A-09: `modulos` agora é lido do backend.
   */
  private mapCompanyToFrontend(doc: any): Company {
    return {
      id: doc._id || doc.id || 'comp-active',
      name: doc.nome || 'Minha Empresa',
      segment: (doc.segmento as CompanySegment) || 'outro',
      phone: doc.telefone || '',
      email: doc.email || '',
      status: doc.ativa !== false ? 'active' : 'inactive',
      createdAt: doc.createdAt || new Date().toISOString(),
      googleConnected: !!doc.googleConnected,
      modulos: {
        agenda: !!doc.modulos?.agenda,
        pedidos: !!doc.modulos?.pedidos
      }
    };
  }

  /**
   * CORREÇÃO C-02: `segmento` é enviado exatamente como recebido do
   * backend (sem tradução/colapso de valores) — elimina a corrupção
   * permanente de segmentos não cobertos pelo mapeamento antigo.
   */
  private mapCompanyToBackend(company: Company) {
    return {
      nome: company.name,
      email: company.email,
      telefone: company.phone,
      ativa: company.status === 'active',
      segmento: company.segment
    };
  }

  /** CORREÇÃO C-06: removidos document/notes/totalSpent/totalAppointments/lastAppointmentDate. */
  private mapClientToFrontend(doc: any): Client {
    return {
      id: doc._id || doc.id,
      name: doc.nome,
      email: doc.email || '',
      phone: doc.telefone,
      status: doc.ativo !== false ? 'active' : 'inactive',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  private mapClientToBackend(client: Partial<Client>) {
    const payload: any = {};
    if (client.name !== undefined) payload.nome = client.name;
    if (client.phone !== undefined) payload.telefone = client.phone;
    if (client.email !== undefined) payload.email = client.email || '';
    if (client.status !== undefined) payload.ativo = client.status !== 'inactive';
    return payload;
  }

  /** CORREÇÃO C-07: removido `category` (sem suporte em Servico). */
  private mapServiceToFrontend(doc: any): Service {
    return {
      id: doc._id || doc.id,
      name: doc.nome,
      description: doc.descricao || '',
      durationMinutes: doc.duracaoMinutos || 30,
      price: doc.preco || 0,
      status: doc.ativo !== false ? 'active' : 'inactive',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  private mapServiceToBackend(service: Partial<Service>) {
    const payload: any = {};
    if (service.name !== undefined) payload.nome = service.name;
    if (service.description !== undefined) payload.descricao = service.description;
    if (service.durationMinutes !== undefined) payload.duracaoMinutos = Number(service.durationMinutes);
    if (service.price !== undefined) payload.preco = Number(service.price);
    if (service.status !== undefined) payload.ativo = service.status !== 'inactive';
    return payload;
  }

  /**
   * CORREÇÃO C-08: removidos email/telefone/role — Model Profissional só
   * tem nome/ativo. Nenhum valor fabricado (e-mail/telefone fictícios) é
   * mais gerado; o que o backend não tem, a interface não finge ter.
   */
  private mapProfessionalToFrontend(doc: any): Professional {
    return {
      id: doc._id || doc.id,
      name: doc.nome,
      status: doc.ativo !== false ? 'active' : 'inactive',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  private mapProfessionalToBackend(prof: Partial<Professional>) {
    const payload: any = {};
    if (prof.name !== undefined) payload.nome = prof.name;
    if (prof.status !== undefined) payload.ativo = prof.status !== 'inactive';
    return payload;
  }

  /**
   * CORREÇÃO M-04: durationMinutes/price são somente leitura (populados via
   * Servico); nunca fazem parte de um payload de escrita.
   * `status` agora é passthrough direto do enum do backend (sem tradução),
   * eliminando o risco de fallback para um valor genérico.
   */
  private mapAppointmentToFrontend(doc: any): Appointment {
    const dt = new Date(doc.dataHora);
    const year = dt.getFullYear();
    const month = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const hours = String(dt.getHours()).padStart(2, '0');
    const minutes = String(dt.getMinutes()).padStart(2, '0');
    const timeStr = `${hours}:${minutes}`;

    return {
      id: doc._id || doc.id,
      clientId: doc.clienteId?._id || doc.clienteId || '',
      serviceId: doc.servicoId?._id || doc.servicoId || '',
      professionalId: doc.profissionalId?._id || doc.profissionalId || '',
      date: dateStr,
      time: timeStr,
      durationMinutes: doc.servicoId?.duracaoMinutos,
      price: doc.servicoId?.preco,
      status: doc.status,
      notes: doc.observacoes || '',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  private mapProductToFrontend(doc: any): Product {
    return {
      id: doc._id || doc.id,
      name: doc.nome || '',
      imageUrl: doc.imagem || '',
      description: doc.descricao || '',
      category: doc.categoria || 'Geral',
      price: doc.preco || 0,
      highlight: !!doc.destaque,
      status: doc.ativo !== false ? 'active' : 'inactive',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  private mapOrderToFrontend(doc: any): Order {
    return {
      id: doc._id || doc.id,
      clientId: doc.clienteId?._id || doc.clienteId || '',
      clientName: doc.clienteId?.nome || '',
      clientPhone: doc.clienteId?.telefone || '',
      items: (doc.itens || []).map((item: any) => ({
        productId: item.produtoId?._id || item.produtoId || '',
        productName: item.produtoId?.nome || '',
        quantity: item.quantidade || 0,
        priceUnit: item.precoUnitario || 0
      })),
      totalValue: doc.valorTotal || 0,
      deliveryEstimatedMinutes: doc.previsaoEntrega || 0,
      status: this.mapOrderStatusToFrontend(doc.status),
      notes: doc.observacoes || '',
      origin: doc.origem || 'gpt',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  // Mapeamento de status de Pedido: bijetivo e completo (5 valores em cada
  // direção) — conferido na auditoria como correto; mantido como
  // transformação puramente visual/reversível.
  private mapOrderStatusToFrontend(status: string): Order['status'] {
    switch (status) {
      case 'recebido': return 'received';
      case 'em_preparo': return 'preparing';
      case 'saiu_entrega': return 'shipped';
      case 'entregue': return 'delivered';
      case 'cancelado': return 'canceled';
      default: return 'received';
    }
  }

  private mapOrderStatusToBackend(status: Order['status']): string {
    switch (status) {
      case 'received': return 'recebido';
      case 'preparing': return 'em_preparo';
      case 'shipped': return 'saiu_entrega';
      case 'delivered': return 'entregue';
      case 'canceled': return 'cancelado';
      default: return 'recebido';
    }
  }

  /**
   * CORREÇÃO (achado adicional descoberto durante a implementação, fora
   * dos 27 originais): o mapper lia `doc.professionalId`, mas o Model
   * BloqueioProfissional usa `profissionalId` (campo em português). O
   * bloqueio nunca aparecia corretamente por este bug, mascarado pela
   * ausência total de UI (achado A-01).
   */
  private mapBlockToFrontend(doc: any): Block {
    return {
      id: doc._id || doc.id,
      professionalId: doc.profissionalId?._id || doc.profissionalId || '',
      startDate: doc.inicio || '',
      endDate: doc.fim || '',
      reason: doc.motivo || '',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }

  /** Mesma correção de nome de campo aplicada a Disponibilidade.profissionalId. */
  private mapAvailabilityToFrontend(doc: any): Availability {
    return {
      id: doc._id || doc.id,
      professionalId: doc.profissionalId?._id || doc.profissionalId || '',
      dayOfWeek: doc.diaSemana !== undefined ? doc.diaSemana : 0,
      startTime: doc.horaInicio || '',
      endTime: doc.horaFim || '',
      createdAt: doc.createdAt || new Date().toISOString()
    };
  }
}

export const api = new ApiService();
