/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProviders } from './providers';
import { AppRoutes } from './routes';
import { ToastContainer } from './components/Toast';

export default function App() {
  return (
    <AppProviders>
      <AppRoutes />
      <ToastContainer />
    </AppProviders>
  );
}
