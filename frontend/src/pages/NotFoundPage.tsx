import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-3">
      <h1 className="text-2xl font-semibold">Страница не найдена</h1>
      <Link to="/" className="text-sm text-indigo-600 hover:underline">
        На главную
      </Link>
    </main>
  );
}
