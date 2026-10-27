'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatDateTime, humanize } from '@/lib/format';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch } from '@/components/admin/ui';
import type { LeadRow } from '@/lib/types';

interface Overview {
  inventory: { totalProperties: number; published: number; drafts: number; sold: number; rented: number };
  leads: { total: number; new: number; newToday: number; won: number; conversionRate: number; byStatus: { status: string; count: number }[] };
  appointments: { upcoming: number; pendingConfirmation: number };
  recentLeads: LeadRow[];
  recentActivities: { id: string; activityType: string; notes: string; createdAt: string; lead: { id: string; referenceCode: string; fullName: string }; agent: { fullName: string } | null }[];
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const [days, setDays] = useState('');
  const { data, error, loading, reload } = useFetch(() => api.get<Overview>('/admin/analytics/overview', days ? { days } : undefined, true).then((r) => r.data), [days]);
  if (loading && !data) return <Spinner />;
  if (error || !data) return <ErrorBox message={error || 'Could not load dashboard'} onRetry={reload} />;
  const max = Math.max(1, ...data.leads.byStatus.map((s) => s.count));
  const rangeLabel = days ? `last ${days} days` : 'all time';

  return (
    <>
      <PageHeader title="Dashboard" action={
        <div>
          <label htmlFor="range" className="sr-only">Date range for lead metrics</label>
          <select id="range" value={days} onChange={(e) => setDays(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
            <option value="">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option>
          </select>
        </div>
      } />
      <p className="-mt-3 mb-4 text-xs text-muted-foreground" aria-live="polite">Lead and activity figures: {rangeLabel}. Property counts are always current.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total properties" value={data.inventory.totalProperties} hint={`${data.inventory.published} published · ${data.inventory.drafts} drafts`} />
        <Stat label="Total leads" value={data.leads.total} hint={`${data.leads.newToday} today · ${data.leads.new} new`} />
        <Stat label="Upcoming viewings" value={data.appointments.upcoming} hint={`${data.appointments.pendingConfirmation} awaiting confirmation`} />
        <Stat label="Conversion rate" value={`${data.leads.conversionRate}%`} hint={`${data.leads.won} won of ${data.leads.total}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5" aria-labelledby="pipeline">
          <h2 id="pipeline" className="font-semibold">Leads by status</h2>
          {data.leads.byStatus.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No leads yet.</p> : (
            <ul className="mt-4 space-y-3">
              {data.leads.byStatus.map((s) => (
                <li key={s.status} className="text-sm">
                  <div className="mb-1 flex justify-between"><span>{humanize(s.status)}</span><span className="font-medium">{s.count}</span></div>
                  <div className="h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-apex-gold transition-all duration-700" style={{ width: `${(s.count / max) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border bg-card p-5" aria-labelledby="recent-activity">
          <h2 id="recent-activity" className="font-semibold">Recent activity</h2>
          {data.recentActivities.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No activity yet.</p> : (
            <ul className="mt-4 divide-y">
              {data.recentActivities.map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <Link href={`/admin/leads/${a.lead.id}`} className="font-medium hover:underline">{a.lead.fullName}</Link> <span className="text-muted-foreground">({a.lead.referenceCode})</span>
                  <p className="text-muted-foreground">{a.notes}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}{a.agent ? ` · ${a.agent.fullName}` : ''}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-6 overflow-x-auto rounded-xl border bg-card" aria-labelledby="recent-leads">
        <h2 id="recent-leads" className="p-5 pb-3 font-semibold">Recent inquiries</h2>
        <table className="w-full text-left text-sm">
          <thead className="border-y bg-secondary/50 text-xs uppercase text-muted-foreground"><tr><th className="px-5 py-2">Lead</th><th className="px-5 py-2">Property</th><th className="px-5 py-2">Status</th><th className="px-5 py-2">Received</th></tr></thead>
          <tbody>
            {data.recentLeads.length === 0 && <tr><td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">No inquiries yet.</td></tr>}
            {data.recentLeads.map((l) => (
              <tr key={l.id} className="border-b last:border-0">
                <td className="px-5 py-3"><Link href={`/admin/leads/${l.id}`} className="font-medium hover:underline">{l.fullName}</Link><p className="text-xs text-muted-foreground">{l.referenceCode}</p></td>
                <td className="px-5 py-3">{l.property?.title ?? '—'}</td>
                <td className="px-5 py-3"><StatusBadge value={l.status} /></td>
                <td className="px-5 py-3 text-muted-foreground">{formatDateTime(l.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
