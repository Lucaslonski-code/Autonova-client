/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Account, Company, CompanySegment } from '../types';
import { useToast } from './ToastContext';
import { useNavigation } from './NavigationContext';
import { api } from '../services/api';

interface AuthContextType {
  currentUser: Account | null;
  activeCompany: Company | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, companyName: string, segment: CompanySegment, password?: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => void;
  updateCompany: (data: Partial<Company>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<Account | null>(null);
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { addToast } = useToast();
  const { navigateTo } = useNavigation();

  const clearSession = () => {
    api.logoutLocal();
    setCurrentUser(null);
    setActiveCompany(null);
  };

  // Correção (auditoria de autenticação — "tratamento de 401"): qualquer
  // resposta 401 do backend (token expirado/inválido) agora encerra a
  // sessão local e redireciona ao login, em vez de deixar a UI presa em
  // um estado autenticado que o backend já rejeita.
  useEffect(() => {
    api.onUnauthorized = () => {
      clearSession();
      navigateTo('login');
    };
    return () => { api.onUnauthorized = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedUser = localStorage.getItem('autonova_session_user');
      if (!storedUser) {
        setCurrentUser(null);
        setActiveCompany(null);
        setIsLoading(false);
        return;
      }

      const parsed: Account = JSON.parse(storedUser);
      // Mostra a sessão em cache imediatamente (evita "piscar" para a tela
      // de login em caso de falha transitória de rede) e tenta revalidar.
      setCurrentUser(parsed);

      // Revalida a sessão contra o backend (GET /perfil) para manter o
      // `role` sempre atualizado (achado C-04). Importante: um 401 real já
      // é tratado centralmente por `api.onUnauthorized` (que encerra a
      // sessão) dentro de `getPerfil()`/`request()` — aqui NÃO se deve
      // encerrar a sessão apenas porque a chamada falhou por outro motivo
      // (rede instável, backend fora do ar, timeout). Fazer isso
      // derrubaria uma sessão válida por um erro transitório, o que seria
      // pior do que manter os dados em cache por mais um ciclo.
      try {
        const perfil = await api.getPerfil();
        if (perfil) {
          const account: Account = { ...parsed, role: perfil.role };
          setCurrentUser(account);
          localStorage.setItem('autonova_session_user', JSON.stringify(account));
        }
        // perfil === null aqui só pode significar 401 (já tratado por
        // onUnauthorized, que já disparou clearSession/navigateTo) ou uma
        // falha de rede que getPerfil() já engoliu — em ambos os casos não
        // há nada adicional a fazer aqui.
      } catch (err) {
        console.error('Falha ao revalidar sessão (mantendo sessão em cache):', err);
      }

      try {
        const company = await api.getActiveCompany();
        setActiveCompany(company);
      } catch (err) {
        // Mesma lógica: um 401 real já foi tratado por onUnauthorized. Uma
        // falha de rede/servidor aqui não deve destruir a sessão do
        // usuário — apenas a empresa ativa não será exibida até a próxima
        // tentativa (ex.: próxima navegação ou reload).
        console.error('Falha ao carregar empresa ativa:', err);
      }

      setIsLoading(false);
    };

    initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await api.signin(email, password);

      const storedUser = localStorage.getItem('autonova_session_user');
      const account: Account | null = storedUser ? JSON.parse(storedUser) : null;
      setCurrentUser(account);

      const company = await api.getActiveCompany();
      setActiveCompany(company);

      addToast('success', 'Bem-vindo de volta!', `Olá ${account?.name || ''}, login efetuado com sucesso.`);
      navigateTo('dashboard');
    } catch (err: any) {
      addToast('error', 'Credenciais inválidas', err.message || 'Usuário ou senha incorretos.');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, companyName: string, segment: CompanySegment, password?: string) => {
    setIsLoading(true);
    try {
      const pwd = password || 'senha123';
      const data = await api.signup(companyName, name, email, segment, pwd);

      if (data.token) {
        const storedUser = localStorage.getItem('autonova_session_user');
        const account: Account | null = storedUser ? JSON.parse(storedUser) : null;
        setCurrentUser(account);
        const company = await api.getActiveCompany();
        setActiveCompany(company);

        addToast('success', 'Conta criada com sucesso!', 'Sua empresa foi registrada no ecossistema AutoNova.');
        navigateTo('dashboard');
      } else {
        addToast('success', 'Cadastro realizado!', data.mensagem || 'Conta criada. Verifique seu e-mail para confirmar a ativação.');
        navigateTo('login');
      }
    } catch (err: any) {
      addToast('error', 'Erro no cadastro', err.message || 'Ocorreu um erro ao criar a conta.');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    setIsLoading(true);
    try {
      await api.esqueciSenha(email);
      addToast('success', 'E-mail de recuperação enviado!', `Se o e-mail ${email} estiver cadastrado, enviaremos instruções.`);
      navigateTo('login');
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível enviar o e-mail.');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearSession();
    addToast('info', 'Sessão encerrada', 'Você saiu da sua conta com segurança.');
    navigateTo('login');
  };

  // NOTA (correção do achado C-03): o backend não expõe nenhuma rota para
  // o usuário autenticado editar seu próprio documento `Usuario` — a
  // antiga implementação chamava PUT /profissional/:id usando o ID do
  // Usuario, uma coleção diferente, o que falhava sistematicamente (404).
  // Como essa funcionalidade não tem contrato de backend válido, ela foi
  // removida do AuthContext; a tela de Perfil agora é somente leitura.

  const updateCompany = async (data: Partial<Company>) => {
    if (!activeCompany) return;
    try {
      const updated = await api.updateActiveCompany(data);
      setActiveCompany(updated);
      addToast('success', 'Empresa atualizada', 'Os dados da empresa foram gravados.');
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível atualizar a empresa.');
    }
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      activeCompany,
      isAuthenticated: !!currentUser,
      isLoading,
      login,
      register,
      forgotPassword,
      logout,
      updateCompany
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado com um AuthProvider');
  }
  return context;
};
