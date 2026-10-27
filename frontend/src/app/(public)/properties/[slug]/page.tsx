import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BedDouble, Bath, Maximize, MapPin, Phone, Check } from 'lucide-react';
import { serverGet, mediaUrl } from '@/lib/api';
import type { PropertyDetail, PropertyCardData } from '@/lib/types';
import { formatArea, formatPrice, humanize } from '@/lib/format';
import { SITE_URL } from '@/lib/site';
import { Gallery } from '@/components/site/gallery';
import { ShareButton } from '@/components/site/share-button';
import { LeadForm } from '@/components/site/lead-forms';
import { PropertyCard } from '@/components/site/property-card';

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const res = await serverGet<PropertyDetail>(`/public/properties/${slug}`, undefined, { fresh: true });
  if (!res) return { title: 'Property not found | ApnaProperty', robots: { index: false } };
  const p = res.data;
  const image = mediaUrl(p.images[0]?.originalUrl);
  return {
    title: `${p.title} | ApnaProperty`,
    description: p.description.slice(0, 155),
    alternates: { canonical: `/properties/${p.slug}` },
    openGraph: { title: p.title, description: p.description.slice(0, 155), images: image ? [image] : undefined },
  };
}

export default async function PropertyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const res = await serverGet<PropertyDetail>(`/public/properties/${slug}`, undefined, { fresh: true });
  if (!res) notFound();
  const p = res.data;
  const related = await serverGet<PropertyCardData[]>('/public/properties', { purpose: p.purpose, city: p.location.city, limit: '4' });
  const relatedItems = (related?.data ?? []).filter((r) => r.id !== p.id).slice(0, 3);
  const unavailable = p.availabilityStatus !== 'AVAILABLE';
  // Free OpenStreetMap link: exact pin when the listing has coordinates, otherwise a search for the address (no API key, no tracking script)
  const lat = p.location.latitude;
  const lng = p.location.longitude;
  const mapUrl = lat && lng
    ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`
    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${p.address}, ${p.location.area}, ${p.location.city}, Pakistan`)}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: p.title,
      url: `${SITE_URL}/properties/${p.slug}`,
      description: p.description.slice(0, 300),
      image: p.images.map((i) => mediaUrl(i.originalUrl)).filter(Boolean),
      datePosted: p.createdAt,
      offers: { '@type': 'Offer', price: Number(p.price), priceCurrency: 'PKR', availability: unavailable ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock' },
      about: { '@type': 'Place', address: { '@type': 'PostalAddress', streetAddress: p.address, addressLocality: p.location.city, addressCountry: 'PK' } },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Properties', item: `${SITE_URL}/properties` },
        { '@type': 'ListItem', position: 3, name: p.title },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / <Link href="/properties" className="hover:underline">Properties</Link> / <span className="text-foreground">{p.title}</span></nav>
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <Gallery images={p.images} title={p.title} />
          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-apex-obsidian px-3 py-1 text-white">{p.purpose === 'FOR_SALE' ? 'For Sale' : 'For Rent'}</span>
              <span className="rounded-full bg-secondary px-3 py-1">{p.category.name}</span>
              {unavailable && <span className="rounded-full bg-amber-500 px-3 py-1 text-black">{humanize(p.availabilityStatus)}</span>}
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold md:text-4xl">{p.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-4 w-4 text-apex-gold" aria-hidden />{p.address}, {p.location.area}, {p.location.city}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                <MapPin className="h-4 w-4" aria-hidden />View on map<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <ShareButton title={p.title} />
            </div>
            <p className="mt-5 font-display text-3xl font-bold text-apex-gold-dark">{formatPrice(p.price)}</p>
            <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y py-5 text-sm">
              {p.bedrooms !== null && <li className="flex items-center gap-2"><BedDouble className="h-5 w-5 text-apex-gold" aria-hidden />{p.bedrooms} Bedrooms</li>}
              {p.bathrooms !== null && <li className="flex items-center gap-2"><Bath className="h-5 w-5 text-apex-gold" aria-hidden />{p.bathrooms} Bathrooms</li>}
              <li className="flex items-center gap-2"><Maximize className="h-5 w-5 text-apex-gold" aria-hidden />{formatArea(p.areaSize, p.areaUnit)}</li>
              <li className="text-muted-foreground">Ref: <span className="font-mono">{p.referenceCode}</span></li>
            </ul>
            <h2 className="mt-8 font-display text-xl font-semibold">About this property</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{p.description}</p>
            {p.development && <p className="mt-4 text-sm">Part of <strong>{p.development.name}</strong>{p.development.developerName ? ` by ${p.development.developerName}` : ''}.</p>}
            {p.amenities.length > 0 && (
              <>
                <h2 className="mt-8 font-display text-xl font-semibold">Amenities</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">{p.amenities.map((a) => <li key={a.id} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-emerald-500" aria-hidden />{a.name}</li>)}</ul>
              </>
            )}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Contact">
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold">Interested in this property?</h2>
            {p.listingAgent && (
              <p className="mt-2 text-sm text-muted-foreground">Listed by <span className="font-medium text-foreground">{p.listingAgent.fullName}</span>
                {p.listingAgent.phone && <> · <a href={`tel:${p.listingAgent.phone}`} className="inline-flex items-center gap-1 font-medium text-apex-gold-dark hover:underline"><Phone className="h-3 w-3" aria-hidden />{p.listingAgent.phone}</a></>}
              </p>
            )}
            <div className="mt-5"><LeadForm mode="inquiry" propertyId={p.id} propertyTitle={p.title} /></div>
          </div>
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold">Schedule a viewing</h2>
            <div className="mt-5"><LeadForm mode="viewing" propertyId={p.id} propertyTitle={p.title} /></div>
          </div>
        </aside>
      </div>

      {relatedItems.length > 0 && (
        <section className="mt-16" aria-labelledby="related-heading">
          <h2 id="related-heading" className="font-display text-2xl font-bold">Similar properties in {p.location.city}</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{relatedItems.map((r) => <PropertyCard key={r.id} property={r} />)}</div>
        </section>
      )}
    </div>
  );
}
