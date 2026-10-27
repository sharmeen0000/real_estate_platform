import Link from 'next/link';
import type { Metadata } from 'next';
import { serverGet } from '@/lib/api';
import type { DevelopmentCard } from '@/lib/types';
import { Media } from '@/components/site/media';

export const metadata: Metadata = {
  title: 'New developments & projects | ApnaProperty',
  description: 'Browse residential and commercial developments with properties currently available.',
  alternates: { canonical: '/developments' },
};

export default async function DevelopmentsPage() {
  const res = await serverGet<DevelopmentCard[]>('/public/developments');
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / Developments</nav>
      <h1 className="mt-3 font-display text-3xl font-bold md:text-4xl">Developments &amp; projects</h1>
      {!res ? (
        <p role="alert" className="mt-10 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">We could not load developments right now. Please refresh in a moment.</p>
      ) : res.data.length === 0 ? (
        <p className="mt-10 rounded-xl border border-dashed p-12 text-center text-muted-foreground">No developments with available properties at the moment.</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {res.data.map((d) => (
            <article key={d.slug} className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <Link href={`/developments/${d.slug}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                <Media src={d.bannerImage} alt={d.name} className="aspect-[16/7] w-full object-cover" />
                <div className="space-y-2 p-5">
                  <h2 className="font-display text-xl font-semibold group-hover:underline">{d.name}</h2>
                  {d.developerName && <p className="text-sm text-muted-foreground">by {d.developerName}</p>}
                  {d.description && <p className="line-clamp-2 text-sm text-muted-foreground">{d.description}</p>}
                  <p className="text-sm font-medium text-apex-gold-dark">{d.propertyCount} propert{d.propertyCount === 1 ? 'y' : 'ies'} available</p>
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
