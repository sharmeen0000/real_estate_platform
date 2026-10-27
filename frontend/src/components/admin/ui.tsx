'use client';

import { useEffect, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { humanize } from '@/lib/format';

const TONE: Record<string, string> = {
  PUBLISHED: 'bg-emerald-100 text-emerald-800', AVAILABLE: 'bg-emerald-100 text-emerald-800', WON: 'bg-emerald-100 text-emerald-800', CONFIRMED: 'bg-emerald-100 text-emerald-800', COMPLETED: 'bg-emerald-100 text-emerald-800',
  UNDER_OFFER: 'bg-amber-100 text-amber-800', RESERVED: 'bg-amber-100 text-amber-800', VIEWING_SCHEDULED: 'bg-amber-100 text-amber-800', REQUESTED: 'bg-amber-100 text-amber-800', RESCHEDULED: 'bg-amber-100 text-amber-800', HIGH: 'bg-orange-100 text-orange-800',
  DRAFT: 'bg-indigo-100 text-indigo-800', QUALIFIED: 'bg-indigo-100 text-indigo-800', CONTACTED: 'bg-sky-100 text-sky-800', NEGOTIATION: 'bg-violet-100 text-violet-800', NEW: 'bg-blue-100 text-blue-800',
  ARCHIVED: 'bg-red-100 text-red-800', SOLD: 'bg-red-100 text-red-800', LOST: 'bg-red-100 text-red-800', CANCELLED: 'bg-red-100 text-red-800', URGENT: 'bg-red-100 text-red-800',
};

export function StatusBadge({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[value] ?? 'bg-slate-100 text-slate-700'}`}>{humanize(value)}</span>;
}

export function PageHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-2xl font-bold">{title}</h1>{action}</div>;
}

export function Spinner() {
  return <div role="status" aria-label="Loading" className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-apex-gold" /></div>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
      <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden /><p className="text-sm">{message}</p>
      {onRetry && <button type="button" onClick={onRetry} className="rounded-md border bg-background px-4 py-2 text-sm font-medium hover:bg-accent">Try again</button>}
    </div>
  );
}

/** Small data-loading hook: loading / error / retry with stale-response protection. */
export function useFetch<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    loader().then((d) => live && setData(d)).catch((e: Error) => live && setError(e.message)).finally(() => live && setLoading(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick((t) => t + 1) };
}

export const btn = 'inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:opacity-60';
export const btnPrimary = `${btn} bg-apex-gold text-apex-obsidian hover:bg-apex-gold-light`;
export const btnDark = `${btn} bg-apex-obsidian text-white hover:bg-apex-charcoal`;
export const btnGhost = `${btn} border bg-background hover:bg-accent`;
