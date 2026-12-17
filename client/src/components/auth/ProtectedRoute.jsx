import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SkeletonCard } from '../ui';

export function ProtectedRoute({ allowedRole, children }) {
  const { loading, isAuthenticated, role } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (allowedRole && role !== allowedRole) {
    return <Navigate to={role === 'teacher' ? '/teacher' : '/student'} replace />;
  }

  return children;
}
