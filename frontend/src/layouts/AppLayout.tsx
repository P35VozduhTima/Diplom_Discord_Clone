import { Outlet } from 'react-router-dom';
import { logout } from '@/api/auth';
import { Button } from '@/components/ui/button';
import { StatusDot } from '@/components/ui/status-dot';
import { useServerStatus } from '@/hooks/useServerStatus';
import { useAuthStore } from '@/stores/auth';

export default function AppLayout() {
  const { api, realtime } = useServerStatus();
  const user = useAuthStore((state) => state.user);

  return (
    <div className="flex h-full">
      <nav
        aria-label="Серверы"
        className="flex w-16 flex-col items-center gap-3 bg-slate-900 py-3"
      >
        <Button variant="ghost" size="icon" disabled aria-label="Создать сервер" className="bg-slate-800 text-slate-200">
          +
        </Button>
      </nav>
      <aside className="flex w-60 flex-col border-r border-slate-200 bg-white">
        <header className="flex h-12 items-center border-b border-slate-200 px-4 text-sm font-semibold">
          Каналы
        </header>
        <p className="p-4 text-sm text-slate-500">Серверов пока нет.</p>
        <footer className="mt-auto flex flex-col gap-1 border-t border-slate-200 p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium">{user?.nickname}</span>
            <Button variant="ghost" size="sm" onClick={() => void logout()}>
              Выйти
            </Button>
          </div>
          <StatusDot ok={api} label={api ? 'Сервер доступен' : 'Сервер недоступен'} />
          <StatusDot ok={realtime} label={realtime ? 'Соединение установлено' : 'Нет соединения'} />
        </footer>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
