'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { AdminProperty } from '@/lib/types';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnPrimary } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

export default function AdminPropertiesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(
    () => api.get<AdminProperty[]>('/admin/properties', { search, publicationStatus: status, page }, true),
    [search, status, page]
  );

  return (
    <>
      <PageHeader title="Properties" action={<Link href="/admin/properties/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden />New property</Link>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <div><label htmlFor="p-search" className="sr-only">Search properties</label><input id="p-search" placeholder="Search title, ref or address" className={`${inputClass} w-64`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <div><label htmlFor="p-status" className="sr-only">Publication status</label>
          <select id="p-status" className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></div>
      </div>
      {loading ? <Spinner /> : error || !data ? <ErrorBox message={error || 'Could not load properties'} onRetry={reload} /> : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-secondary/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Property</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Availability</th><th className="px-4 py-3">Leads</th></tr></thead>
            <tbody>
              {data.data.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No properties found.</td></tr>}
              {data.data.map((p) => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/30">
                  <td className="px-4 py-3"><Link href={`/admin/properties/${p.id}`} className="font-medium hover:underline">{p.title}</Link><p className="text-xs text-muted-foreground">{p.referenceCode} · {p.location.area}, {p.location.city}</p></td>
                  <td className="px-4 py-3">{formatPrice(p.price)}</td>
                  <td className="px-4 py-3"><StatusBadge value={p.publicationStatus} /></td>
                  <td className="px-4 py-3"><StatusBadge value={p.availabilityStatus} /></td>
                  <td className="px-4 py-3">{p._count.leads}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.meta && data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
              <span className="text-muted-foreground">Page {data.meta.page} of {data.meta.totalPages}</span>
              <div className="flex gap-2"><button disabled={!data.meta.hasPrevPage} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={!data.meta.hasNextPage} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
