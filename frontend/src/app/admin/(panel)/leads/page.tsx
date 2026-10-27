'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatDateTime, humanize } from '@/lib/format';
import type { LeadRow } from '@/lib/types';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'VIEWING_SCHEDULED', 'NEGOTIATION', 'WON', 'LOST'];

export default function LeadsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(() => api.get<LeadRow[]>('/admin/leads', { search, status, page }, true), [search, status, page]);

  return (
    <>
      <PageHeader title="Leads" />
      <div className="mb-4 flex flex-wrap gap-3">
        <div><label htmlFor="l-search" className="sr-only">Search leads</label><input id="l-search" placeholder="Search name, phone, email or ref" className={`${inputClass} w-72`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <div><label htmlFor="l-status" className="sr-only">Lead status</label><select id="l-status" className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</select></div>
      </div>
      {loading ? <Spinner /> : error || !data ? <ErrorBox message={error || 'Could not load leads'} onRetry={reload} /> : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-secondary/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Lead</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Assigned</th><th className="px-4 py-3">Received</th></tr></thead>
            <tbody>
              {data.data.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No leads found.</td></tr>}
              {data.data.map((l) => (
                <tr key={l.id} className="border-b last:border-0 hover:bg-secondary/30">
                  <td className="px-4 py-3"><Link href={`/admin/leads/${l.id}`} className="font-medium hover:underline">{l.fullName}</Link><p className="text-xs text-muted-foreground">{l.referenceCode} · {l.phone}</p></td>
                  <td className="px-4 py-3">{l.property?.title ?? '—'}</td>
                  <td className="px-4 py-3"><StatusBadge value={l.status} /></td>
                  <td className="px-4 py-3">{l.assignedAgent?.fullName ?? <span className="text-muted-foreground">Unassigned</span>}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateTime(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.meta && data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3 text-sm"><span className="text-muted-foreground">Page {data.meta.page} of {data.meta.totalPages}</span>
              <div className="flex gap-2"><button disabled={!data.meta.hasPrevPage} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={!data.meta.hasNextPage} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></div>
          )}
        </div>
      )}
    </>
  );
}
