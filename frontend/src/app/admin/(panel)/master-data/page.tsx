'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2, Pencil } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { Lookups } from '@/lib/types';
import { PageHeader, Spinner, ErrorBox, useFetch, btnDark, btnGhost } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

interface FieldDef { key: string; label: string; options?: string[]; multiline?: boolean; help?: string }
interface EntityDef { id: keyof Pick<Lookups, 'locations' | 'categories' | 'amenities' | 'developments'>; label: string; path: string; fields: FieldDef[]; title: (r: Record<string, string>) => string }

const ENTITIES: EntityDef[] = [
  { id: 'locations', label: 'Locations', path: 'locations', fields: [{ key: 'city', label: 'City' }, { key: 'area', label: 'Area' }, { key: 'society', label: 'Society (optional)' }], title: (r) => `${r.society ? `${r.society}, ` : ''}${r.area}, ${r.city}` },
  { id: 'categories', label: 'Categories', path: 'categories', fields: [{ key: 'name', label: 'Name' }, { key: 'parentType', label: 'Type', options: ['RESIDENTIAL', 'COMMERCIAL', 'PLOT'] }], title: (r) => `${r.name} (${r.parentType})` },
  { id: 'amenities', label: 'Amenities', path: 'amenities', fields: [{ key: 'name', label: 'Name' }, { key: 'category', label: 'Group', options: ['GENERAL', 'SECURITY', 'LEISURE'] }], title: (r) => `${r.name} · ${r.category}` },
  { id: 'developments', label: 'Developments', path: 'developments', fields: [{ key: 'name', label: 'Name' }, { key: 'developerName', label: 'Developer (optional)' }, { key: 'description', label: 'Description (optional)', multiline: true }, { key: 'bannerImage', label: 'Banner image URL (optional)', help: 'https:// address or /uploads/ path' }], title: (r) => r.name },
];

export default function MasterDataPage() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useFetch(() => api.get<Lookups>('/admin/lookups', undefined, true).then((r) => r.data), []);
  const entity = ENTITIES[tab];

  if (!isAdmin) return <ErrorBox message="Only administrators can manage master data." />;
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox message={error || 'Could not load data'} onRetry={reload} />;
  const rows = data[entity.id] as unknown as Record<string, string>[];

  const reset = () => { setForm({}); setEditing(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
      if (editing) await api.put(`/admin/${entity.path}/${editing}`, body);
      else await api.post(`/admin/${entity.path}`, body);
      toast.success(editing ? 'Saved' : 'Created');
      reset();
      reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not save');
    } finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this record?')) return;
    try { await api.del(`/admin/${entity.path}/${id}`); toast.success('Deleted'); reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Could not delete'); }
  };

  return (
    <>
      <PageHeader title="Master data" />
      <div role="tablist" aria-label="Master data" className="mb-5 flex flex-wrap gap-2">
        {ENTITIES.map((en, i) => <button key={en.id} role="tab" aria-selected={i === tab} className={i === tab ? btnDark : btnGhost} onClick={() => { setTab(i); reset(); }}>{en.label}</button>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y rounded-xl border bg-card">
          {rows.length === 0 && <li className="p-8 text-center text-sm text-muted-foreground">Nothing here yet.</li>}
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span>{entity.title(r)}</span>
              <span className="flex gap-1">
                <button aria-label="Edit" className="rounded p-1.5 hover:bg-accent" onClick={() => { setEditing(r.id); setForm(Object.fromEntries(entity.fields.map((f) => [f.key, r[f.key] ?? '']))); }}><Pencil className="h-4 w-4" /></button>
                <button aria-label="Delete" className="rounded p-1.5 hover:bg-accent hover:text-destructive" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4" /></button>
              </span>
            </li>
          ))}
        </ul>
        <form onSubmit={submit} className="h-fit space-y-3 rounded-xl border bg-card p-5" aria-label={editing ? 'Edit record' : 'Add record'}>
          <h2 className="font-semibold">{editing ? 'Edit' : 'Add'} {entity.label.toLowerCase().replace(/s$/, '')}</h2>
          {entity.fields.map((f) => (
            <div key={f.key}><label htmlFor={`m-${f.key}`} className="mb-1 block text-sm font-medium">{f.label}</label>
              {f.options ? <select id={`m-${f.key}`} className={inputClass} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}><option value="">Select…</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                : f.multiline
                  ? <textarea id={`m-${f.key}`} rows={4} className={inputClass} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                  : <input id={`m-${f.key}`} className={inputClass} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} aria-describedby={f.help ? `m-${f.key}-help` : undefined} />}
              {f.help && <p id={`m-${f.key}-help`} className="mt-1 text-xs text-muted-foreground">{f.help}</p>}
            </div>
          ))}
          <div className="flex gap-2"><button type="submit" disabled={busy} className={btnDark}>{editing ? 'Save' : 'Add'}</button>{editing && <button type="button" className={btnGhost} onClick={reset}>Cancel</button>}</div>
        </form>
      </div>
    </>
  );
}
