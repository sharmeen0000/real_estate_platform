import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { serverGet, mediaUrl } from '@/lib/api';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { formatDate } from '@/lib/format';
import type { BlogPostPublic } from '@/lib/types';
import { ArticleBody } from '@/components/site/article-body';
import { Media } from '@/components/site/media';

type Params = Promise<{ slug: string }>;

const describe = (p: BlogPostPublic): string => (p.metaDescription || p.excerpt || p.content.replace(/\s+/g, ' ').slice(0, 155)).slice(0, 160);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const res = await serverGet<BlogPostPublic>(`/public/blog/${slug}`, undefined, { fresh: true });
  if (!res) return { title: 'Article not found | ApnaProperty', robots: { index: false } };
  const p = res.data;
  const image = mediaUrl(p.coverImage);
  return {
    title: `${p.metaTitle || p.title} | ${SITE_NAME}`,
    description: describe(p),
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: 'article', title: p.metaTitle || p.title, description: describe(p), publishedTime: p.publishedAt ?? undefined, images: image ? [image] : undefined },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const res = await serverGet<BlogPostPublic>(`/public/blog/${slug}`, undefined, { fresh: true });
  if (!res) notFound();
  const p = res.data;
  const image = mediaUrl(p.coverImage);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: p.title,
      description: describe(p),
      image: image ? [image] : undefined,
      datePublished: p.publishedAt ?? undefined,
      dateModified: p.updatedAt,
      author: p.author ? { '@type': 'Person', name: p.author.fullName } : { '@type': 'Organization', name: SITE_NAME },
      publisher: { '@type': 'Organization', name: SITE_NAME },
      mainEntityOfPage: `${SITE_URL}/blog/${p.slug}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Insights', item: `${SITE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: p.title },
      ],
    },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / <Link href="/blog" className="hover:underline">Insights</Link></nav>
      {p.category && <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-apex-gold-dark">{p.category}</p>}
      <h1 className="mt-2 font-display text-3xl font-bold leading-tight md:text-4xl">{p.title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{p.author ? `By ${p.author.fullName} · ` : ''}{p.publishedAt && formatDate(p.publishedAt)}</p>
      {p.coverImage && <Media src={p.coverImage} alt={p.title} eager className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />}
      <div className="mt-8"><ArticleBody content={p.content} /></div>
      <div className="mt-12 rounded-2xl border bg-secondary/50 p-6 text-center">
        <p className="font-semibold">Looking for a property?</p>
        <Link href="/properties" className="mt-3 inline-flex h-10 items-center rounded-md bg-apex-gold px-5 text-sm font-semibold text-apex-obsidian">Browse listings</Link>
      </div>
    </article>
  );
}
