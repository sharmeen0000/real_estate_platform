'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { PageHeader, Spinner, ErrorBox, useFetch, btnDark } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

interface Def { key: string; label: string; group: string; kind: 'text' | 'multiline' | 'long' | 'email' | 'phone' | 'url'; max: number; help?: string }
interface Payload { definitions: Def[]; values: Record<string, string> }

const GROUP_NOTES: Record<string, string> = {
  Pages: 'Text pages appear on the website only after you fill them in. Privacy and Terms should be reviewed by a lawyer first.',
  Contact: 'Shown on the contact page, footer and in search-engine business data. Leave blank to hide.',
  Social: 'Full https:// addresses only.',
};

export default function SiteSettingsPage() {
  const { isAdmin } = useAuth();
  const [form, setForm] = useState<Record<string, string>>({});
  const [original, setOriginal] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const { data, error, loading, reload } = useFetch(async () => {
    const r = await api.get<Payload>('/admin/settings', undefined, true);
    setForm(r.data.values);
    setOriginal(r.data.values);
    return r.data;
  }, []);

  if (!isAdmin) return <ErrorBox message="Only administrators can edit site settings." />;
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox message={error || 'Could not load settings'} onRetry={reload} />;

  const groups = [...new Set(data.definitions.map((d) => d.group))];
  const changed = data.definitions.filter((d) => (form[d.key] ?? '') !== (original[d.key] ?? '')).map((d) => d.key);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || changed.length === 0) return;
    setSaving(true);
    setErrors({});
    try {
      await api.put('/admin/settings', Object.fromEntries(changed.map((k) => [k, form[k] ?? ''])));
      toast.success('Settings saved. The website updates within about 30 seconds.');
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      toast.error(err instanceof ApiError ? err.message : 'Could not save settings');
    } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Site settings" />
      <form onSubmit={save} noValidate className="max-w-3xl space-y-8" aria-label="Site settings">
        {groups.map((g) => (
          <fieldset key={g} className="space-y-4 rounded-xl border bg-card p-6">
            <legend className="px-1 font-display text-lg font-semibold">{g}</legend>
            {GROUP_NOTES[g] && <p className="text-sm text-muted-foreground">{GROUP_NOTES[g]}</p>}
            {data.definitions.filter((d) => d.group === g).map((d) => {
              const id = `set-${d.key}`;
              const long = d.kind === 'multiline' || d.kind === 'long';
              return (
                <div key={d.key}>
                  <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{d.label}</label>
                  {long ? (
                    <textarea id={id} rows={d.kind === 'long' ? 10 : 3} maxLength={d.max} className={inputClass} value={form[d.key] ?? ''} onChange={(e) => setForm({ ...form, [d.key]: e.target.value })} aria-describedby={d.help ? `${id}-help` : undefined} aria-invalid={!!errors[d.key]} />
                  ) : (
                    <input id={id} type={d.kind === 'email' ? 'email' : d.kind === 'url' ? 'url' : 'text'} maxLength={d.max} className={inputClass} value={form[d.key] ?? ''} onChange={(e) => setForm({ ...form, [d.key]: e.target.value })} aria-describedby={d.help ? `${id}-help` : undefined} aria-invalid={!!errors[d.key]} />
                  )}
                  {d.help && <p id={`${id}-help`} className="mt-1 text-xs text-muted-foreground">{d.help}</p>}
                  {errors[d.key] && <p role="alert" className="mt-1 text-xs text-destructive">{errors[d.key]}</p>}
                </div>
              );
            })}
          </fieldset>
        ))}
        <div className="sticky bottom-4 flex items-center gap-3 rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur">
          <button type="submit" disabled={saving || changed.length === 0} className={btnDark}>{saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Save changes</button>
          <span className="text-sm text-muted-foreground" aria-live="polite">{changed.length === 0 ? 'No unsaved changes' : `${changed.length} unsaved change${changed.length === 1 ? '' : 's'}`}</span>
        </div>
      </form>
    </>
  );
}
