import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Root gate for "/":
 * - If authenticated, redirect to /home
 * - If not authenticated, redirect to /auth
 */
const HomeGate: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) return null; // or a splash/spinner

  return user ? <Navigate to="/home" replace /> : <Navigate to="/auth" replace />;
};

export default HomeGate;
