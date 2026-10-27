import Link from 'next/link';
import type { Metadata } from 'next';
import { serverGet } from '@/lib/api';
import type { BlogCard } from '@/lib/types';
import { Media } from '@/components/site/media';
import { formatDate } from '@/lib/format';

type SP = Record<string, string | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  return {
    title: 'Insights & guides | ApnaProperty',
    description: 'Articles and guides on buying, renting and investing in property in Pakistan.',
    alternates: { canonical: '/blog' },
    robots: Object.keys(sp).length ? { index: false, follow: true } : undefined,
  };
}

export default async function BlogIndex({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = sp.page && Number(sp.page) > 0 ? sp.page : '1';
  const res = await serverGet<BlogCard[]>('/public/blog', { page, ...(sp.category ? { category: sp.category } : {}) });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / Insights</nav>
      <h1 className="mt-3 font-display text-3xl font-bold md:text-4xl">Insights &amp; guides</h1>
      {!res ? (
        <p role="alert" className="mt-10 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">We could not load articles right now. Please refresh in a moment.</p>
      ) : res.data.length === 0 ? (
        <p className="mt-10 rounded-xl border border-dashed p-12 text-center text-muted-foreground">No articles have been published yet.</p>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {res.data.map((a) => (
              <article key={a.slug} className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <Link href={`/blog/${a.slug}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                  <Media src={a.coverImage} alt={a.title} className="aspect-[16/9] w-full object-cover" />
                  <div className="space-y-2 p-5">
                    {a.category && <p className="text-xs font-semibold uppercase tracking-wide text-apex-gold-dark">{a.category}</p>}
                    <h2 className="font-display text-lg font-semibold group-hover:underline">{a.title}</h2>
                    {a.excerpt && <p className="line-clamp-3 text-sm text-muted-foreground">{a.excerpt}</p>}
                    {a.publishedAt && <p className="text-xs text-muted-foreground">{formatDate(a.publishedAt)}</p>}
                  </div>
                </Link>
              </article>
            ))}
          </div>
          {res.meta && res.meta.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
              {res.meta.hasPrevPage && <Link href={`/blog?page=${res.meta.page - 1}`} className="rounded-md border px-4 py-2 text-sm hover:bg-accent">Previous</Link>}
              <span className="text-sm text-muted-foreground">Page {res.meta.page} of {res.meta.totalPages}</span>
              {res.meta.hasNextPage && <Link href={`/blog?page=${res.meta.page + 1}`} className="rounded-md border px-4 py-2 text-sm hover:bg-accent">Next</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
