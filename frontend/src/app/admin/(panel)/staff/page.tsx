'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { humanize } from '@/lib/format';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnDark, btnGhost } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

interface Staff { id: string; email: string; fullName: string; phone: string | null; role: 'SUPER_ADMIN' | 'ADMIN' | 'AGENT'; isActive: boolean }
const empty = { fullName: '', email: '', phone: '', role: 'AGENT', password: '' };

export default function StaffPage() {
  const { user, isAdmin } = useAuth();
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useFetch(() => api.get<Staff[]>('/admin/users', undefined, true).then((r) => r.data), []);

  if (!isAdmin) return <ErrorBox message="Only administrators can manage staff." />;
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox message={error || 'Could not load staff'} onRetry={reload} />;

  const roles = user?.role === 'SUPER_ADMIN' ? ['AGENT', 'ADMIN', 'SUPER_ADMIN'] : ['AGENT'];
  const canManage = (s: Staff) => s.id !== user?.id && (user?.role === 'SUPER_ADMIN' || s.role === 'AGENT');

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api.post('/admin/users', { ...form, phone: form.phone || null });
      toast.success('Staff account created');
      setForm(empty);
      reload();
    } catch (err) {
      const detail = err instanceof ApiError && err.details ? Object.values(err.details)[0]?.[0] : '';
      toast.error(`${err instanceof ApiError ? err.message : 'Could not create account'}${detail ? `: ${detail}` : ''}`);
    } finally { setBusy(false); }
  };
  const toggle = async (s: Staff) => {
    if (!confirm(`${s.isActive ? 'Deactivate' : 'Reactivate'} ${s.fullName}?${s.isActive ? ' They will be signed out everywhere.' : ''}`)) return;
    try { await api.patch(`/admin/users/${s.id}`, { isActive: !s.isActive }); toast.success('Account updated'); reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Update failed'); }
  };

  return (
    <>
      <PageHeader title="Staff" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-secondary/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{data.map((s) => (
              <tr key={s.id} className="border-b last:border-0">
                <td className="px-4 py-3"><p className="font-medium">{s.fullName}</p><p className="text-xs text-muted-foreground">{s.email}</p></td>
                <td className="px-4 py-3">{humanize(s.role)}</td>
                <td className="px-4 py-3"><StatusBadge value={s.isActive ? 'AVAILABLE' : 'ARCHIVED'} /></td>
                <td className="px-4 py-3 text-right">{canManage(s) && <button className={btnGhost} onClick={() => toggle(s)}>{s.isActive ? 'Deactivate' : 'Reactivate'}</button>}</td>
              </tr>))}
            </tbody>
          </table>
        </div>
        <form onSubmit={create} className="h-fit space-y-3 rounded-xl border bg-card p-5" aria-label="Add staff account">
          <h2 className="font-semibold">Add staff account</h2>
          <div><label htmlFor="st-name" className="mb-1 block text-sm font-medium">Full name</label><input id="st-name" className={inputClass} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div><label htmlFor="st-email" className="mb-1 block text-sm font-medium">Email</label><input id="st-email" type="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label htmlFor="st-phone" className="mb-1 block text-sm font-medium">Phone</label><input id="st-phone" className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label htmlFor="st-role" className="mb-1 block text-sm font-medium">Role</label><select id="st-role" className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((r) => <option key={r} value={r}>{humanize(r)}</option>)}</select></div>
          <div><label htmlFor="st-pass" className="mb-1 block text-sm font-medium">Temporary password</label><input id="st-pass" type="password" autoComplete="new-password" className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><p className="mt-1 text-xs text-muted-foreground">10+ characters with upper, lower case and a number.</p></div>
          <button type="submit" disabled={busy} className={btnDark}>Create account</button>
        </form>
      </div>
    </>
  );
}
