import Link from 'next/link';
import type { Metadata } from 'next';
import { serverGet } from '@/lib/api';
import type { PropertyCardData } from '@/lib/types';
import { PropertyCard } from '@/components/site/property-card';
import { inputClass } from '@/components/site/lead-forms';

type SP = Record<string, string | undefined>;

// Filtered/paginated URLs are not indexed to avoid duplicate listing pages in search results
export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).length > 0;
  return {
    title: 'Properties for sale & rent | ApnaProperty',
    description: 'Browse verified houses, apartments, plots and commercial properties for sale and rent across Pakistan.',
    alternates: { canonical: '/properties' },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}
interface Category { id: string; name: string; slug: string }
interface Location { id: string; city: string; area: string; propertyCount: number }

const FILTER_KEYS = ['purpose', 'category', 'city', 'area', 'minPrice', 'maxPrice', 'bedrooms', 'sortBy'] as const;

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const query: SP = {};
  FILTER_KEYS.forEach((k) => { if (sp[k]) query[k] = sp[k]; });
  query.page = sp.page && Number(sp.page) > 0 ? sp.page : '1';
  query.limit = '12';

  const [result, categories, locations] = await Promise.all([
    serverGet<PropertyCardData[]>('/public/properties', query),
    serverGet<Category[]>('/public/categories'),
    serverGet<Location[]>('/public/locations'),
  ]);
  const cities = [...new Set((locations?.data ?? []).map((l) => l.city))];
  const hasFilters = FILTER_KEYS.some((k) => sp[k]);
  const meta = result?.meta;

  const pageHref = (page: number) => {
    const p = new URLSearchParams();
    FILTER_KEYS.forEach((k) => sp[k] && p.set(k, sp[k]!));
    p.set('page', String(page));
    return `/properties?${p.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / Properties</nav>
      <h1 className="mt-3 font-display text-3xl font-bold md:text-4xl">Properties</h1>

      <form method="get" action="/properties" role="search" aria-label="Filter properties" className="mt-6 grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><label htmlFor="f-purpose" className="mb-1 block text-xs font-medium text-muted-foreground">Purpose</label>
          <select id="f-purpose" name="purpose" defaultValue={sp.purpose ?? ''} className={inputClass}><option value="">Buy or rent</option><option value="FOR_SALE">For sale</option><option value="FOR_RENT">For rent</option></select></div>
        <div><label htmlFor="f-category" className="mb-1 block text-xs font-medium text-muted-foreground">Type</label>
          <select id="f-category" name="category" defaultValue={sp.category ?? ''} className={inputClass}><option value="">Any type</option>{(categories?.data ?? []).map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></div>
        <div><label htmlFor="f-city" className="mb-1 block text-xs font-medium text-muted-foreground">City</label>
          <select id="f-city" name="city" defaultValue={sp.city ?? ''} className={inputClass}><option value="">Any city</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
        <div><label htmlFor="f-area" className="mb-1 block text-xs font-medium text-muted-foreground">Area / society</label>
          <input id="f-area" name="area" defaultValue={sp.area ?? ''} placeholder="e.g. DHA" className={inputClass} /></div>
        <div><label htmlFor="f-min" className="mb-1 block text-xs font-medium text-muted-foreground">Min price (PKR)</label>
          <input id="f-min" name="minPrice" type="number" min={0} defaultValue={sp.minPrice ?? ''} className={inputClass} /></div>
        <div><label htmlFor="f-max" className="mb-1 block text-xs font-medium text-muted-foreground">Max price (PKR)</label>
          <input id="f-max" name="maxPrice" type="number" min={0} defaultValue={sp.maxPrice ?? ''} className={inputClass} /></div>
        <div><label htmlFor="f-beds" className="mb-1 block text-xs font-medium text-muted-foreground">Bedrooms (min)</label>
          <select id="f-beds" name="bedrooms" defaultValue={sp.bedrooms ?? ''} className={inputClass}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}</select></div>
        <div><label htmlFor="f-sort" className="mb-1 block text-xs font-medium text-muted-foreground">Sort by</label>
          <select id="f-sort" name="sortBy" defaultValue={sp.sortBy ?? 'newest'} className={inputClass}><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="area_desc">Largest area</option></select></div>
        <div className="flex gap-3 sm:col-span-2 lg:col-span-4">
          <button type="submit" className="h-10 rounded-md bg-apex-obsidian px-6 text-sm font-semibold text-white hover:bg-apex-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">Apply filters</button>
          {hasFilters && <Link href="/properties" className="inline-flex h-10 items-center rounded-md border px-5 text-sm font-medium hover:bg-accent">Clear filters</Link>}
        </div>
      </form>

      {!result ? (
        <p role="alert" className="mt-10 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">We could not load properties right now. Please <Link href="/properties" className="underline">try again</Link>.</p>
      ) : result.data.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed p-12 text-center">
          <p className="font-semibold">No properties matched your filters.</p>
          <p className="mt-1 text-sm text-muted-foreground">Try widening your price range or clearing a filter.</p>
          <Link href="/properties" className="mt-5 inline-flex h-10 items-center rounded-md bg-apex-gold px-5 text-sm font-semibold text-apex-obsidian">Reset filters</Link>
        </div>
      ) : (
        <>
          <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">{meta?.total} propert{meta?.total === 1 ? 'y' : 'ies'} found</p>
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{result.data.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
          {meta && meta.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
              {meta.hasPrevPage && <Link href={pageHref(meta.page - 1)} className="rounded-md border px-4 py-2 text-sm hover:bg-accent">Previous</Link>}
              <span className="text-sm text-muted-foreground">Page {meta.page} of {meta.totalPages}</span>
              {meta.hasNextPage && <Link href={pageHref(meta.page + 1)} className="rounded-md border px-4 py-2 text-sm hover:bg-accent">Next</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
