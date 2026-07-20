/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

export type PageName =
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'dashboard'
  | 'clients'
  | 'services'
  | 'users'
  | 'availability'
  | 'accounts'
  | 'appointments'
  | 'profile'
  | 'settings'
  | 'integrations'
  | 'ai'
  | 'products'
  | 'orders';

const ALL_PAGES: PageName[] = [
  'login', 'register', 'forgot-password', 'dashboard', 'clients',
  'services', 'users', 'availability', 'accounts', 'appointments', 'profile',
  'settings', 'integrations', 'ai', 'products', 'orders'
];

interface NavigationContextType {
  currentPage: PageName;
  navigateTo: (page: PageName) => void;
  goBack: () => void;
  history: PageName[];
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPage] = useState<PageName>('login');
  const [history, setHistory] = useState<PageName[]>(['login']);

  // Read page from hash if available to support back buttons and refreshing
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#/', '') as PageName;
      if (hash && ALL_PAGES.includes(hash)) {
        setCurrentPage(hash);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Run on mount

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (page: PageName) => {
    setCurrentPage(page);
    setHistory(prev => [...prev, page]);
    window.location.hash = `#/${page}`;
  };

  const goBack = () => {
    setHistory(prev => {
      if (prev.length <= 1) return prev;
      const newHistory = prev.slice(0, -1);
      const previousPage = newHistory[newHistory.length - 1];
      setCurrentPage(previousPage);
      window.location.hash = `#/${previousPage}`;
      return newHistory;
    });
  };

  return (
    <NavigationContext.Provider value={{ currentPage, navigateTo, goBack, history }}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation deve ser usado com um NavigationProvider');
  }
  return context;
};
