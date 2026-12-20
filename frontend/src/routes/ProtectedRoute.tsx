import { Navigate, Outlet, useLocation } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  permissions?: string[]; // optional: the user needs at least one of these
}

export default function ProtectedRoute({ permissions }: ProtectedRouteProps) {
  const { user, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner fullPage />;

  // Not logged in: go to login, and remember where they wanted to go
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Logged in but not allowed
  if (permissions && !hasPermission(...permissions)) {
    return <Navigate to="/forbidden" replace />;
  }

  return <Outlet />;
}