// frontend/src/app/App.jsx
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { NotificationProvider } from '../context/NotificationContext';
import { QueueProvider } from '../context/QueueContext';
import ServerStatusBanner from '../components/common/ServerStatusBanner';
import AppRoutes from './routes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <QueueProvider>
            <ServerStatusBanner />
            <AppRoutes />
          </QueueProvider>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
