import Link from 'next/link';
import type { Metadata } from 'next';
import { serverGet } from '@/lib/api';
import type { PropertyCardData } from '@/lib/types';
import { PropertyCard } from '@/components/site/property-card';
import { inputClass } from '@/components/site/lead-forms';

// Static metadata keeps the tags in <head>. Filtered/paginated URLs are kept out of search results by
// an X-Robots-Tag header set in src/middleware.ts (avoids duplicate listing pages).
export const metadata: Metadata = {
  title: 'Properties for sale & rent | ApnaProperty',
  description: 'Browse verified houses, apartments, plots and commercial properties for sale and rent across Pakistan.',
  alternates: { canonical: '/properties' },
};

type SP = Record<string, string | string[] | undefined>;
interface Category { id: string; name: string; slug: string }
interface Location { id: string; city: string; area: string; propertyCount: number }
interface Amenity { id: string; name: string; slug: string; category: string }

const SINGLE_KEYS = ['purpose', 'category', 'city', 'area', 'q', 'minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'minArea', 'maxArea', 'areaUnit', 'featured', 'sortBy'] as const;
const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v) || undefined;
const many = (v: string | string[] | undefined): string[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean);

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const selectedAmenities = many(sp.amenities);
  const query: Record<string, string> = {};
  SINGLE_KEYS.forEach((k) => { const v = first(sp[k]); if (v) query[k] = v; });
  if (selectedAmenities.length) query.amenities = selectedAmenities.join(',');
  const pageNo = first(sp.page);
  query.page = pageNo && Number(pageNo) > 0 ? pageNo : '1';
  query.limit = '12';

  const [result, categories, locations, amenities] = await Promise.all([
    serverGet<PropertyCardData[]>('/public/properties', query),
    serverGet<Category[]>('/public/categories'),
    serverGet<Location[]>('/public/locations'),
    serverGet<Amenity[]>('/public/amenities'),
  ]);
  const cities = [...new Set((locations?.data ?? []).map((l) => l.city))];
  const hasFilters = SINGLE_KEYS.some((k) => first(sp[k])) || selectedAmenities.length > 0;
  // Keep the extra-filters panel open when any of them is active
  const advancedActive = ['bathrooms', 'minArea', 'maxArea', 'areaUnit', 'featured'].some((k) => first(sp[k])) || selectedAmenities.length > 0;
  const meta = result?.meta;
  const v = (k: string) => first(sp[k]) ?? '';

  const pageHref = (page: number) => {
    const p = new URLSearchParams();
    SINGLE_KEYS.forEach((k) => { const val = first(sp[k]); if (val) p.set(k, val); });
    selectedAmenities.forEach((a) => p.append('amenities', a));
    p.set('page', String(page));
    return `/properties?${p.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / Properties</nav>
      <h1 className="mt-3 font-display text-3xl font-bold md:text-4xl">Properties</h1>

      <form method="get" action="/properties" role="search" aria-label="Filter properties" className="mt-6 space-y-3 rounded-2xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4"><label htmlFor="f-q" className="mb-1 block text-xs font-medium text-muted-foreground">Keyword</label>
            <input id="f-q" name="q" type="search" defaultValue={v('q')} placeholder="Title, area, society, address or reference code" className={inputClass} /></div>
          <div><label htmlFor="f-purpose" className="mb-1 block text-xs font-medium text-muted-foreground">Purpose</label>
            <select id="f-purpose" name="purpose" defaultValue={v('purpose')} className={inputClass}><option value="">Buy or rent</option><option value="FOR_SALE">For sale</option><option value="FOR_RENT">For rent</option></select></div>
          <div><label htmlFor="f-category" className="mb-1 block text-xs font-medium text-muted-foreground">Type</label>
            <select id="f-category" name="category" defaultValue={v('category')} className={inputClass}><option value="">Any type</option>{(categories?.data ?? []).map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></div>
          <div><label htmlFor="f-city" className="mb-1 block text-xs font-medium text-muted-foreground">City</label>
            <select id="f-city" name="city" defaultValue={v('city')} className={inputClass}><option value="">Any city</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label htmlFor="f-area" className="mb-1 block text-xs font-medium text-muted-foreground">Area / society</label>
            <input id="f-area" name="area" defaultValue={v('area')} placeholder="e.g. DHA" className={inputClass} /></div>
          <div><label htmlFor="f-min" className="mb-1 block text-xs font-medium text-muted-foreground">Min price (PKR)</label>
            <input id="f-min" name="minPrice" type="number" min={0} defaultValue={v('minPrice')} className={inputClass} /></div>
          <div><label htmlFor="f-max" className="mb-1 block text-xs font-medium text-muted-foreground">Max price (PKR)</label>
            <input id="f-max" name="maxPrice" type="number" min={0} defaultValue={v('maxPrice')} className={inputClass} /></div>
          <div><label htmlFor="f-beds" className="mb-1 block text-xs font-medium text-muted-foreground">Bedrooms (min)</label>
            <select id="f-beds" name="bedrooms" defaultValue={v('bedrooms')} className={inputClass}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}</select></div>
          <div><label htmlFor="f-sort" className="mb-1 block text-xs font-medium text-muted-foreground">Sort by</label>
            <select id="f-sort" name="sortBy" defaultValue={v('sortBy') || 'newest'} className={inputClass}><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="area_desc">Largest area</option></select></div>
        </div>

        <details open={advancedActive} className="rounded-lg border bg-background px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold">More filters</summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div><label htmlFor="f-baths" className="mb-1 block text-xs font-medium text-muted-foreground">Bathrooms (min)</label>
              <select id="f-baths" name="bathrooms" defaultValue={v('bathrooms')} className={inputClass}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}</select></div>
            <div><label htmlFor="f-minarea" className="mb-1 block text-xs font-medium text-muted-foreground">Min size</label>
              <input id="f-minarea" name="minArea" type="number" min={0} defaultValue={v('minArea')} className={inputClass} /></div>
            <div><label htmlFor="f-maxarea" className="mb-1 block text-xs font-medium text-muted-foreground">Max size</label>
              <input id="f-maxarea" name="maxArea" type="number" min={0} defaultValue={v('maxArea')} className={inputClass} /></div>
            <div><label htmlFor="f-unit" className="mb-1 block text-xs font-medium text-muted-foreground">Size unit</label>
              <select id="f-unit" name="areaUnit" defaultValue={v('areaUnit')} className={inputClass}><option value="">Any unit</option><option value="MARLA">Marla</option><option value="KANAL">Kanal</option><option value="SQFT">Sq Ft</option><option value="SQYD">Sq Yd</option></select></div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" name="featured" value="true" defaultChecked={v('featured') === 'true'} />Featured listings only</label>
          {(amenities?.data ?? []).length > 0 && (
            <fieldset className="mt-4">
              <legend className="mb-2 text-xs font-medium text-muted-foreground">Amenities (must have all selected)</legend>
              <div className="flex flex-wrap gap-2">
                {amenities!.data.map((a) => (
                  <label key={a.id} className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-xs has-[:checked]:border-apex-gold has-[:checked]:bg-apex-gold/15 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-apex-gold">
                    <input type="checkbox" name="amenities" value={a.slug} defaultChecked={selectedAmenities.includes(a.slug)} className="sr-only" />{a.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </details>

        <div className="flex gap-3">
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
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{result.data.map((p) => <PropertyCard key={p.id} property={p} headingLevel={2} />)}</div>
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
