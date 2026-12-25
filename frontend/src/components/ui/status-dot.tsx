import { cn } from '@/lib/utils';

interface StatusDotProps {
  ok: boolean;
  label: string;
}

export function StatusDot({ ok, label }: StatusDotProps) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-slate-600">
      <span className={cn('h-2 w-2 rounded-full', ok ? 'bg-emerald-500' : 'bg-red-500')} />
      {label}
    </span>
  );
}
