import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { SafetyPage } from './pages/SafetyPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { NewContractPage } from './pages/NewContractPage';
import { ContractDetailPage } from './pages/ContractDetailPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminContractsPage } from './pages/AdminContractsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { VerifyPage } from './pages/VerifyPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

export function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/safety" element={<SafetyPage />} />
            <Route path="/verify/:id" element={<VerifyPage />} />

            {/* Freelancer routes */}
            <Route
              path="/freelancer/dashboard"
              element={
                <ProtectedRoute allowedRoles={['FREELANCER']}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/contracts/new"
              element={
                <ProtectedRoute allowedRoles={['FREELANCER']}>
                  <NewContractPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/contracts/:id"
              element={
                <ProtectedRoute allowedRoles={['FREELANCER']}>
                  <ContractDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/payments"
              element={
                <ProtectedRoute allowedRoles={['FREELANCER']}>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />

            {/* Client routes */}
            <Route
              path="/client/dashboard"
              element={
                <ProtectedRoute allowedRoles={['CLIENT']}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/contracts/:id"
              element={
                <ProtectedRoute allowedRoles={['CLIENT']}>
                  <ContractDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/payments"
              element={
                <ProtectedRoute allowedRoles={['CLIENT']}>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin routes */}
            <Route
              path="/admin/overview"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/contracts"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminContractsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/contracts/:id"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <ContractDetailPage />
                </ProtectedRoute>
              }
            />

            {/* Shared authenticated route */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute allowedRoles={['FREELANCER', 'CLIENT', 'ADMIN']}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundRoute />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}

function NotFoundRoute() {
  const { t } = useI18n();
  return <PlaceholderPage title={t.notFoundTitle} routeLabel="404" body={t.notFoundBody} />;
}

export default App;
