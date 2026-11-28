import { Navigate, useLocation } from 'react-router-dom';
import { useAirAware } from '../context/AirAwareContext';
import { DashboardSkeleton } from './LoadingState';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAirAware();
  const routerLocation = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: routerLocation.pathname }} />;
  }

  return <>{children}</>;
}
