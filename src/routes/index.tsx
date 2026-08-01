/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÃO: removidas as rotas para Financial/Notifications/Companies
 * (páginas excluídas — achados A-03, A-04, A-06); adicionadas as rotas
 * para as novas páginas Availability (A-01) e AccessAccounts (A-07).
 */

import React, { useEffect } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { useAuth } from '../contexts/AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';

// Auth Pages
import { LoginPage } from '../pages/Login';
import { RegisterPage } from '../pages/Register';
import { ForgotPasswordPage } from '../pages/ForgotPassword';

// Dashboard Pages
import { DashboardPage } from '../pages/Dashboard';
import { ClientsPage } from '../pages/Clients';
import { ServicesPage } from '../pages/Services';
import { UsersPage } from '../pages/Users';
import { AvailabilityPage } from '../pages/Availability';
import { AccessAccountsPage } from '../pages/AccessAccounts';
import { AppointmentsPage } from '../pages/Appointments';
import { ProfilePage } from '../pages/Profile';
import { SettingsPage } from '../pages/Settings';
import { IntegrationsPage } from '../pages/Integrations';
import { AiCenterPage } from '../pages/AiCenter';
import { ProductsPage } from '../pages/Products';
import { OrdersPage } from '../pages/Orders';

export const AppRoutes: React.FC = () => {
  const { currentPage, navigateTo } = useNavigation();
  const { isAuthenticated, isLoading, activeCompany } = useAuth();

  // Route guarding / Session logic
  useEffect(() => {
    if (isLoading) return;

    const isAuthRoute = ['login', 'register', 'forgot-password'].includes(currentPage);

    if (isAuthenticated && isAuthRoute) {
      // If user is already logged in, redirect to dashboard
      navigateTo('dashboard');
    } else if (!isAuthenticated && !isAuthRoute) {
      // If user is not logged in, force login screen
      navigateTo('login');
    }
  }, [isAuthenticated, currentPage, isLoading]);

  // CORREÇÃO (achado A-09): se o módulo correspondente estiver
  // desabilitado para a empresa, a rota volta para o dashboard em vez de
  // renderizar uma tela cujas chamadas ao backend sempre retornarão 403.
  useEffect(() => {
    if (isLoading || !activeCompany) return;
    const agendaPages = ['appointments', 'availability'];
    const pedidosPages = ['products', 'orders'];
    if (agendaPages.includes(currentPage) && !activeCompany.modulos.agenda) {
      navigateTo('dashboard');
    }
    if (pedidosPages.includes(currentPage) && !activeCompany.modulos.pedidos) {
      navigateTo('dashboard');
    }
  }, [currentPage, activeCompany, isLoading]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-brand-bg flex flex-col items-center justify-center gap-3.5 select-none font-sans z-[999]">
        <div className="w-8 h-8 rounded bg-brand-primary flex items-center justify-center text-brand-bg font-extrabold text-sm font-display tracking-tight animate-pulse">
          AN
        </div>
        <p className="text-[10px] text-brand-text-muted font-mono uppercase tracking-wider">Conectando ao ecossistema AutoNova...</p>
      </div>
    );
  }

  // Auth pages rendering
  if (currentPage === 'login') {
    return <AuthLayout><LoginPage /></AuthLayout>;
  }
  if (currentPage === 'register') {
    return <AuthLayout><RegisterPage /></AuthLayout>;
  }
  if (currentPage === 'forgot-password') {
    return <AuthLayout><ForgotPasswordPage /></AuthLayout>;
  }

  // Dashboard pages rendering
  const renderDashboardPage = () => {
    // CORREÇÃO (auditoria adversarial — mesma classe do bug acima,
    // aplicada ao gate de módulos do achado A-09): evita renderizar por um
    // frame a página de um módulo desabilitado antes do useEffect
    // correspondente redirecionar para o dashboard.
    const agendaPages = ['appointments', 'availability'];
    const pedidosPages = ['products', 'orders'];
    if (activeCompany) {
      if (agendaPages.includes(currentPage) && !activeCompany.modulos.agenda) {
        return <DashboardPage />;
      }
      if (pedidosPages.includes(currentPage) && !activeCompany.modulos.pedidos) {
        return <DashboardPage />;
      }
    }
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'clients':
        return <ClientsPage />;
      case 'services':
        return <ServicesPage />;
      case 'users':
        return <UsersPage />;
      case 'availability':
        return <AvailabilityPage />;
      case 'accounts':
        return <AccessAccountsPage />;
      case 'appointments':
        return <AppointmentsPage />;
      case 'products':
        return <ProductsPage />;
      case 'orders':
        return <OrdersPage />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      case 'integrations':
        return <IntegrationsPage />;
      case 'ai':
        return <AiCenterPage />;
      default:
        return <DashboardPage />;
    }
  };

  // CORREÇÃO (auditoria adversarial — acesso direto por URL/deep-link):
  // o useEffect de guarda de rota (linhas acima) só redireciona para
  // 'login' DEPOIS do commit da renderização — ou seja, sem esta checagem
  // aqui, um deep-link direto para uma página protegida (ex.: `#/accounts`)
  // enquanto `!isAuthenticated` chegaria a renderizar o `DashboardLayout` e
  // o conteúdo da página protegida por um frame antes do redirecionamento
  // acontecer. Esta checagem impede que qualquer dado protegido chegue a
  // ser montado nesse cenário; o useEffect acima ainda cuida do
  // redirecionamento efetivo da URL/estado de navegação.
  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 bg-brand-bg flex flex-col items-center justify-center gap-3.5 select-none font-sans z-[999]">
        <div className="w-8 h-8 rounded bg-brand-primary flex items-center justify-center text-brand-bg font-extrabold text-sm font-display tracking-tight animate-pulse">
          AN
        </div>
        <p className="text-[10px] text-brand-text-muted font-mono uppercase tracking-wider">Redirecionando para o login...</p>
      </div>
    );
  }

  return (
    <DashboardLayout>
      {renderDashboardPage()}
    </DashboardLayout>
  );
};
