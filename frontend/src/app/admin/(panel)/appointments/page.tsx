'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, humanize } from '@/lib/format';
import type { AppointmentRow } from '@/lib/types';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnGhost, btnDark } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

export default function AppointmentsPage() {
  const [upcoming, setUpcoming] = useState(true);
  const [reschedule, setReschedule] = useState<{ id: string; value: string } | null>(null);
  const { data, error, loading, reload } = useFetch(() => api.get<AppointmentRow[]>('/admin/appointments', { upcoming: String(upcoming) }, true), [upcoming]);

  const update = async (id: string, body: Record<string, unknown>, ok: string) => {
    try { await api.patch(`/admin/appointments/${id}`, body); toast.success(ok); setReschedule(null); reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Update failed'); }
  };

  return (
    <>
      <PageHeader title="Appointments" action={<div className="flex gap-2"><button className={upcoming ? btnDark : btnGhost} aria-pressed={upcoming} onClick={() => setUpcoming(true)}>Upcoming</button><button className={!upcoming ? btnDark : btnGhost} aria-pressed={!upcoming} onClick={() => setUpcoming(false)}>All</button></div>} />
      {loading ? <Spinner /> : error || !data ? <ErrorBox message={error || 'Could not load appointments'} onRetry={reload} /> : data.data.length === 0 ? (
        <p className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">No appointments to show.</p>
      ) : (
        <ul className="space-y-3">
          {data.data.map((a) => (
            <li key={a.id} className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{a.property?.title ?? 'Property'}</p>
                  <p className="text-sm text-muted-foreground">{a.lead?.fullName} · {a.lead?.phone} · {humanize(a.appointmentType)}</p>
                  <p className="mt-1 text-sm">{formatDateTime(a.scheduledDateTime)} <span className="text-xs text-muted-foreground">({a.referenceCode})</span></p>
                  {a.visitorNotes && <p className="mt-1 text-sm text-muted-foreground">“{a.visitorNotes}”</p>}
                </div>
                <StatusBadge value={a.status} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {a.status === 'REQUESTED' && <button className={btnDark} onClick={() => update(a.id, { status: 'CONFIRMED' }, 'Appointment confirmed')}>Confirm</button>}
                {['CONFIRMED', 'RESCHEDULED'].includes(a.status) && <button className={btnDark} onClick={() => update(a.id, { status: 'COMPLETED' }, 'Marked completed')}>Mark completed</button>}
                {!['CANCELLED', 'COMPLETED'].includes(a.status) && (
                  <>
                    <button className={btnGhost} onClick={() => setReschedule({ id: a.id, value: '' })}>Reschedule</button>
                    <button className={btnGhost} onClick={() => confirm('Cancel this appointment?') && update(a.id, { status: 'CANCELLED' }, 'Appointment cancelled')}>Cancel</button>
                  </>
                )}
              </div>
              {reschedule?.id === a.id && (
                <div className="mt-3 flex flex-wrap items-end gap-2"><div><label htmlFor={`r-${a.id}`} className="mb-1 block text-xs text-muted-foreground">New date & time</label><input id={`r-${a.id}`} type="datetime-local" className={inputClass} value={reschedule.value} onChange={(e) => setReschedule({ id: a.id, value: e.target.value })} /></div>
                  <button className={btnDark} disabled={!reschedule.value} onClick={() => update(a.id, { scheduledDateTime: new Date(reschedule.value).toISOString(), status: 'RESCHEDULED' }, 'Appointment rescheduled')}>Save</button></div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
