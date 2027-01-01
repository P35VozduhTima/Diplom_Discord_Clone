import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';

function Loading() {
  return (
    <main className="flex min-h-full items-center justify-center text-sm text-slate-500">
      Загрузка…
    </main>
  );
}

export function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);
  if (status === 'loading') {
    return <Loading />;
  }
  return status === 'authenticated' ? <Outlet /> : <Navigate to="/login" replace />;
}

export function GuestRoute() {
  const status = useAuthStore((state) => state.status);
  if (status === 'loading') {
    return <Loading />;
  }
  return status === 'guest' ? <Outlet /> : <Navigate to="/app" replace />;
}
