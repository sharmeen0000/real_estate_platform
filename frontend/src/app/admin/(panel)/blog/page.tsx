'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatDate } from '@/lib/format';
import type { AdminBlogPost } from '@/lib/types';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnPrimary } from '@/components/admin/ui';
import { inputClass } from '@/components/site/lead-forms';

export default function AdminBlogPage() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(() => api.get<AdminBlogPost[]>('/admin/blog', { search, status, page }, true), [search, status, page]);

  if (!isAdmin) return <ErrorBox message="Only administrators can manage articles." />;
  return (
    <>
      <PageHeader title="Blog" action={<Link href="/admin/blog/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden />New article</Link>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <div><label htmlFor="b-search" className="sr-only">Search articles</label><input id="b-search" placeholder="Search title" className={`${inputClass} w-64`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <div><label htmlFor="b-status" className="sr-only">Status</label><select id="b-status" className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></div>
      </div>
      {loading ? <Spinner /> : error || !data ? <ErrorBox message={error || 'Could not load articles'} onRetry={reload} /> : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-secondary/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Updated</th></tr></thead>
            <tbody>
              {data.data.length === 0 && <tr><td colSpan={3} className="px-4 py-10 text-center text-muted-foreground">No articles yet.</td></tr>}
              {data.data.map((a) => (
                <tr key={a.id} className="border-b last:border-0 hover:bg-secondary/30">
                  <td className="px-4 py-3"><Link href={`/admin/blog/${a.id}`} className="font-medium hover:underline">{a.title}</Link>{a.category && <p className="text-xs text-muted-foreground">{a.category}</p>}</td>
                  <td className="px-4 py-3"><StatusBadge value={a.status} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(a.updatedAt)}</td>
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
