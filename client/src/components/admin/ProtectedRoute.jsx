import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (!isAuthenticated || !user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  // Superadmin redirect to superadmin portal
  if (user.role === 'superadmin') {
    return <Navigate to="/superadmin" replace />
  }

  // Check role authorization
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Default screens by role
    if (user.role === 'staff') {
      return <Navigate to="/admin/service" replace />
    }
    return <Navigate to="/admin/orders" replace />
  }

  return children
}
