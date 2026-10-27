import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { serverGet, mediaUrl } from '@/lib/api';
import type { DevelopmentDetail } from '@/lib/types';
import { Media } from '@/components/site/media';
import { PropertyCard } from '@/components/site/property-card';

type Params = Promise<{ slug: string }>;

// `fresh`: a development with no published properties disappears (404) immediately, see serverGet
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const res = await serverGet<DevelopmentDetail>(`/public/developments/${slug}`, undefined, { fresh: true });
  if (!res) return { title: 'Development not found | ApnaProperty', robots: { index: false } };
  const d = res.data;
  const image = mediaUrl(d.bannerImage);
  const description = (d.description || `Properties available in ${d.name}.`).replace(/\s+/g, ' ').slice(0, 155);
  return {
    title: `${d.name} | ApnaProperty`,
    description,
    alternates: { canonical: `/developments/${d.slug}` },
    openGraph: { title: d.name, description, images: image ? [image] : undefined },
  };
}

export default async function DevelopmentPage({ params }: { params: Params }) {
  const { slug } = await params;
  const res = await serverGet<DevelopmentDetail>(`/public/developments/${slug}`, undefined, { fresh: true });
  if (!res) notFound();
  const d = res.data;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / <Link href="/developments" className="hover:underline">Developments</Link> / <span className="text-foreground">{d.name}</span></nav>
      <Media src={d.bannerImage} alt={d.name} eager className="mt-6 aspect-[16/6] w-full rounded-2xl object-cover" />
      <h1 className="mt-6 font-display text-3xl font-bold md:text-4xl">{d.name}</h1>
      {d.developerName && <p className="mt-1 text-muted-foreground">Developed by {d.developerName}</p>}
      {d.description && <p className="mt-5 max-w-3xl whitespace-pre-line leading-relaxed text-muted-foreground">{d.description}</p>}
      <h2 className="mt-12 font-display text-2xl font-bold">Available properties</h2>
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {d.properties.map((p) => <PropertyCard key={p.id} property={p} />)}
      </div>
    </div>
  );
}
