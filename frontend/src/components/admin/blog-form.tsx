'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { AdminBlogPost } from '@/lib/types';
import { inputClass } from '@/components/site/lead-forms';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnPrimary, btnDark, btnGhost } from './ui';

const EMPTY = { title: '', excerpt: '', content: '', coverImage: '', category: '', metaTitle: '', metaDescription: '' };

export function BlogForm({ postId }: { postId?: string }) {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const post = useFetch(async () => {
    if (!postId) return null;
    const r = await api.get<AdminBlogPost>(`/admin/blog/${postId}`, undefined, true);
    const p = r.data;
    setForm({ title: p.title, excerpt: p.excerpt ?? '', content: p.content, coverImage: p.coverImage ?? '', category: p.category ?? '', metaTitle: p.metaTitle ?? '', metaDescription: p.metaDescription ?? '' });
    return p;
  }, [postId]);

  if (!isAdmin) return <ErrorBox message="Only administrators can edit articles." />;
  if (post.loading) return <Spinner />;
  if (post.error) return <ErrorBox message={post.error} onRetry={post.reload} />;
  const current = post.data;
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const fieldErr = (k: string) => errors[k] && <p role="alert" className="mt-1 text-xs text-destructive">{errors[k]}</p>;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors({});
    try {
      if (postId) { await api.put(`/admin/blog/${postId}`, form); toast.success('Article saved'); post.reload(); }
      else { const r = await api.post<AdminBlogPost>('/admin/blog', form); toast.success('Draft created'); router.replace(`/admin/blog/${r.data.id}`); }
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      toast.error(err instanceof ApiError ? err.message : 'Could not save article');
    } finally { setSaving(false); }
  };
  const setStatus = async (status: string, ok: string) => {
    try { await api.patch(`/admin/blog/${postId}/status`, { status }); toast.success(ok); post.reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Action failed'); }
  };

  return (
    <>
      <PageHeader title={postId ? 'Edit article' : 'New article'} action={current && (
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={current.status} />
          {current.status !== 'PUBLISHED' && <button type="button" className={btnPrimary} onClick={() => setStatus('PUBLISHED', 'Article published')}>Publish</button>}
          {current.status === 'PUBLISHED' && <button type="button" className={btnGhost} onClick={() => setStatus('DRAFT', 'Article unpublished')}>Unpublish</button>}
          {current.status !== 'ARCHIVED' && <button type="button" className={btnGhost} onClick={() => confirm('Archive this article? It will leave the website.') && setStatus('ARCHIVED', 'Article archived')}>Archive</button>}
          {current.status === 'PUBLISHED' && <a className="text-sm font-medium text-apex-gold-dark hover:underline" href={`/blog/${current.slug}`} target="_blank" rel="noreferrer">View ↗</a>}
        </div>
      )} />
      <form onSubmit={save} noValidate className="max-w-3xl space-y-5 rounded-xl border bg-card p-6" aria-label="Article">
        <div><label htmlFor="bt" className="mb-1.5 block text-sm font-medium">Title</label><input id="bt" className={inputClass} value={form.title} onChange={set('title')} />{fieldErr('title')}</div>
        <div><label htmlFor="bc" className="mb-1.5 block text-sm font-medium">Category</label><input id="bc" className={inputClass} value={form.category} onChange={set('category')} placeholder="e.g. Buying guide" /></div>
        <div><label htmlFor="bx" className="mb-1.5 block text-sm font-medium">Summary</label><textarea id="bx" rows={2} className={inputClass} value={form.excerpt} onChange={set('excerpt')} />{fieldErr('excerpt')}</div>
        <div><label htmlFor="bb" className="mb-1.5 block text-sm font-medium">Article text</label>
          <textarea id="bb" rows={14} className={`${inputClass} font-mono`} value={form.content} onChange={set('content')} aria-describedby="bb-help" />{fieldErr('content')}
          <p id="bb-help" className="mt-1 text-xs text-muted-foreground">Separate paragraphs with a blank line. Use “## ” for headings, “### ” for sub-headings and “- ” for bullet points. HTML is not supported.</p></div>
        <div><label htmlFor="bi" className="mb-1.5 block text-sm font-medium">Cover image URL (optional)</label><input id="bi" className={inputClass} value={form.coverImage} onChange={set('coverImage')} placeholder="https://… or /uploads/…" />{fieldErr('coverImage')}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="bm" className="mb-1.5 block text-sm font-medium">SEO title (optional)</label><input id="bm" className={inputClass} value={form.metaTitle} onChange={set('metaTitle')} maxLength={70} /></div>
          <div><label htmlFor="bd" className="mb-1.5 block text-sm font-medium">SEO description (optional)</label><input id="bd" className={inputClass} value={form.metaDescription} onChange={set('metaDescription')} maxLength={300} /></div>
        </div>
        <button type="submit" disabled={saving} className={btnDark}>{saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{postId ? 'Save changes' : 'Create draft'}</button>
      </form>
    </>
  );
}
