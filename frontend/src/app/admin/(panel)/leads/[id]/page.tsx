'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Phone, Mail } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatDateTime, humanize } from '@/lib/format';
import type { LeadDetail, Lookups } from '@/lib/types';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnDark } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'VIEWING_SCHEDULED', 'NEGOTIATION', 'WON', 'LOST'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const ACTIVITY_TYPES = ['NOTE', 'CALL', 'WHATSAPP', 'EMAIL'];

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isAdmin } = useAuth();
  const lead = useFetch(() => api.get<LeadDetail>(`/admin/leads/${id}`, undefined, true).then((r) => r.data), [id]);
  const lookups = useFetch(() => api.get<Lookups>('/admin/lookups', undefined, true).then((r) => r.data), []);
  const [note, setNote] = useState('');
  const [type, setType] = useState('NOTE');
  const [followUp, setFollowUp] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (lead.loading) return <Spinner />;
  if (lead.error || !lead.data) return <ErrorBox message={lead.error || 'Lead not found'} onRetry={lead.reload} />;
  const l = lead.data;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); toast.success(ok); lead.reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Action failed'); } finally { setBusy(false); }
  };

  const changeStatus = (status: string) => {
    if (status === 'LOST' && !lostReason) return toast.error('Enter a reason below, then choose Lost again');
    return run(() => api.patch(`/admin/leads/${id}/status`, { status, lostReason: status === 'LOST' ? lostReason : undefined }), 'Status updated');
  };
  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (note.trim().length < 2) return toast.error('Write a note first');
    await run(() => api.post(`/admin/leads/${id}/activities`, { activityType: type, notes: note, nextFollowUpDate: followUp ? new Date(followUp).toISOString() : undefined }, ), 'Activity recorded');
    setNote(''); setFollowUp('');
  };

  return (
    <>
      <PageHeader title={l.fullName} action={<StatusBadge value={l.status} />} />
      <p className="-mt-4 mb-6 text-sm text-muted-foreground">{l.referenceCode} · received {formatDateTime(l.createdAt)} · {humanize(l.source)}</p>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5" aria-labelledby="msg"><h2 id="msg" className="font-semibold">Inquiry</h2>
            <p className="mt-3 whitespace-pre-line text-sm">{l.message}</p>
            {l.property && <p className="mt-3 text-sm text-muted-foreground">About: <Link className="font-medium text-foreground hover:underline" href={`/admin/properties/${l.property.id}`}>{l.property.title}</Link></p>}
            <div className="mt-4 flex flex-wrap gap-4 text-sm"><a href={`tel:${l.phone}`} className="inline-flex items-center gap-1.5 hover:underline"><Phone className="h-4 w-4" aria-hidden />{l.phone}</a><a href={`mailto:${l.email}`} className="inline-flex items-center gap-1.5 hover:underline"><Mail className="h-4 w-4" aria-hidden />{l.email}</a></div>
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="add-note"><h2 id="add-note" className="font-semibold">Log activity</h2>
            <form onSubmit={addNote} className="mt-3 space-y-3">
              <div className="flex gap-3"><div><label htmlFor="a-type" className="sr-only">Activity type</label><select id="a-type" className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>{ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}</select></div>
                <div className="flex-1"><label htmlFor="a-follow" className="sr-only">Next follow-up</label><input id="a-follow" type="datetime-local" className={inputClass} value={followUp} onChange={(e) => setFollowUp(e.target.value)} title="Next follow-up" /></div></div>
              <label htmlFor="a-note" className="sr-only">Note</label><textarea id="a-note" rows={3} placeholder="What happened? Add a note or next step" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
              <button type="submit" disabled={busy} className={btnDark}>Save activity</button>
            </form>
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="history"><h2 id="history" className="font-semibold">Activity history</h2>
            <ul className="mt-3 divide-y">{l.activities.map((a) => (
              <li key={a.id} className="py-3 text-sm"><div className="flex items-center justify-between"><span className="font-medium">{humanize(a.activityType)}</span><span className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span></div><p className="mt-1 text-muted-foreground">{a.notes}</p>{a.agent && <p className="text-xs text-muted-foreground">by {a.agent.fullName}</p>}</li>
            ))}</ul>
          </section>
        </div>

        <aside className="h-fit space-y-5 rounded-xl border bg-card p-5" aria-label="Lead management">
          <div><label htmlFor="s-status" className="mb-1.5 block text-sm font-medium">Status</label>
            <select id="s-status" className={inputClass} value={l.status} disabled={busy} onChange={(e) => changeStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</select>
            <label htmlFor="s-lost" className="mb-1 mt-3 block text-xs text-muted-foreground">Reason (required for Lost)</label><input id="s-lost" className={inputClass} value={lostReason} placeholder={l.lostReason ?? ''} onChange={(e) => setLostReason(e.target.value)} />
          </div>
          <div><label htmlFor="s-priority" className="mb-1.5 block text-sm font-medium">Priority</label>
            <select id="s-priority" className={inputClass} value={l.priority} disabled={busy} onChange={(e) => run(() => api.patch(`/admin/leads/${id}/priority`, { priority: e.target.value }), 'Priority updated')}>{PRIORITIES.map((p) => <option key={p} value={p}>{humanize(p)}</option>)}</select></div>
          <div><label htmlFor="s-agent" className="mb-1.5 block text-sm font-medium">Assigned agent</label>
            {isAdmin ? (
              <select id="s-agent" className={inputClass} value={l.assignedAgent?.id ?? ''} disabled={busy} onChange={(e) => run(() => api.patch(`/admin/leads/${id}/assign`, { agentId: e.target.value || null }), 'Assignment updated')}>
                <option value="">Unassigned</option>{lookups.data?.agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
              </select>
            ) : <p className="text-sm">{l.assignedAgent?.fullName ?? 'Unassigned'}</p>}</div>
          {l.nextFollowUpDate && <p className="text-sm"><span className="font-medium">Next follow-up:</span> {formatDateTime(l.nextFollowUpDate)}</p>}
          {l.appointments.length > 0 && <div><p className="text-sm font-medium">Appointments</p><ul className="mt-1 text-sm text-muted-foreground">{l.appointments.map((a) => <li key={a.id}>{a.referenceCode} · {formatDateTime(a.scheduledDateTime)} · {humanize(a.status)}</li>)}</ul></div>}
        </aside>
      </div>
    </>
  );
}
