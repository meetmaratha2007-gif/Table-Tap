import React, { Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LangProvider } from './context/LangContext.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { SocketProvider } from './context/SocketContext.jsx'
import { ToastProvider } from './components/ui/Toast.jsx'
import ProtectedRoute from './components/admin/ProtectedRoute.jsx'
import './index.css'

// Keep heavy 3D/GSAP landing page lazy-loaded away from customer and admin routes
const App = React.lazy(() => import('./App.jsx'))

// Eagerly import customer & admin pages so route transitions are instant with zero loading flash
import CustomerMenuPage from './pages/CustomerMenuPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
import AdminLayout from './components/admin/AdminLayout.jsx'
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx'
import AdminHomePage from './pages/admin/AdminHomePage.jsx'
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx'
import AdminServicePage from './pages/admin/AdminServicePage.jsx'
import AdminTablesPage from './pages/admin/AdminTablesPage.jsx'
import AdminBillingPage from './pages/admin/AdminBillingPage.jsx'
import AdminAvailabilityPage from './pages/admin/AdminAvailabilityPage.jsx'
import AdminMenuPage from './pages/admin/AdminMenuPage.jsx'
import AdminSettingsPage from './pages/admin/AdminSettingsPage.jsx'
import AdminTablesSetupPage from './pages/admin/AdminTablesSetupPage.jsx'
import AdminQrPrintPage from './pages/admin/AdminQrPrintPage.jsx'
import AdminStaffPage from './pages/admin/AdminStaffPage.jsx'
import AdminAccountPage from './pages/admin/AdminAccountPage.jsx'
import AdminGuestsPage from './pages/admin/AdminGuestsPage.jsx'
import AdminReportsPage from './pages/admin/AdminReportsPage.jsx'
import PricingPage from './pages/PricingPage.jsx'
import SuperAdminLoginPage from './pages/superadmin/SuperAdminLoginPage.jsx'
import SuperAdminDashboardPage from './pages/superadmin/SuperAdminDashboardPage.jsx'

function SuperAdminRoute({ children }) {
  const { isAuthenticated, user } = useAuth()
  if (!isAuthenticated || !user || user.role !== 'superadmin') {
    return <Navigate to="/superadmin/login" replace />
  }
  return children
}

// Default /admin landing page redirection based on user role
function AdminDefaultRedirect() {
  const { isAuthenticated, user } = useAuth()
  if (!isAuthenticated || !user) {
    return <Navigate to="/admin/login" replace />
  }
  if (user.role === 'staff') {
    return <Navigate to="/admin/service" replace />
  }
  if (user.role === 'superadmin') {
    return <Navigate to="/superadmin" replace />
  }
  if (['owner', 'manager'].includes(user.role)) {
    return <Navigate to="/admin/home" replace />
  }
  return <Navigate to="/admin/orders" replace />
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <SocketProvider>
            <ToastProvider>
              <Routes>
                {/* Marketing landing page (owner-facing, lazy-loaded for 3D bundle isolation) */}
                <Route
                  path="/"
                  element={
                    <Suspense fallback={<div className="min-h-screen bg-[#0d0d0d]" />}>
                      <App />
                    </Suspense>
                  }
                />

                {/* Shareable Pricing Page (send directly to cafe owners on WhatsApp) */}
                <Route path="/pricing" element={<PricingPage />} />

                {/* Customer digital menu (QR scan destination) */}
                <Route path="/r/:restaurantSlug/t/:tableNumber" element={<CustomerMenuPage />} />
                <Route path="/r/:restaurantSlug" element={<CustomerMenuPage />} />

                {/* Admin Login */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Admin Root Dispatch */}
                <Route path="/admin" element={<AdminDefaultRedirect />} />

                {/* Admin Live Operations Portal */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['owner', 'manager', 'reception', 'staff']}>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route
                    path="home"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager']}>
                        <AdminHomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="reports"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager']}>
                        <AdminReportsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="orders"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception']}>
                        <AdminOrdersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="service"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception', 'staff']}>
                        <AdminServicePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="tables"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception']}>
                        <AdminTablesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="billing"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception']}>
                        <AdminBillingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="guests"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception']}>
                        <AdminGuestsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="availability"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception', 'staff']}>
                        <AdminAvailabilityPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="menu"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager']}>
                        <AdminMenuPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <ProtectedRoute allowedRoles={['owner']}>
                        <AdminSettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="setup/tables"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager']}>
                        <AdminTablesSetupPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="setup/qr-print"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager']}>
                        <AdminQrPrintPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="staff"
                    element={
                      <ProtectedRoute allowedRoles={['owner']}>
                        <AdminStaffPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="account"
                    element={
                      <ProtectedRoute allowedRoles={['owner', 'manager', 'reception', 'staff']}>
                        <AdminAccountPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Super-admin portal */}
                <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />
                <Route
                  path="/superadmin/*"
                  element={
                    <SuperAdminRoute>
                      <SuperAdminDashboardPage />
                    </SuperAdminRoute>
                  }
                />

                {/* Catch-all redirect */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ToastProvider>
          </SocketProvider>
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  </React.StrictMode>
)
