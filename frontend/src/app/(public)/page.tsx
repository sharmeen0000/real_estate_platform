import Link from 'next/link';
import { Search, ArrowRight, ShieldCheck, Handshake, MapPinned } from 'lucide-react';
import { serverGet } from '@/lib/api';
import { getSettings, socialLinks } from '@/lib/settings';
import { SITE_URL } from '@/lib/site';
import type { PropertyCardData, DevelopmentCard, BlogCard } from '@/lib/types';
import { PropertyCard } from '@/components/site/property-card';
import { Reveal } from '@/components/site/reveal';
import { LeadForm } from '@/components/site/lead-forms';
import { inputClass } from '@/components/site/lead-forms';

export const revalidate = 30;

interface Category { id: string; name: string; slug: string; propertyCount: number }
interface Location { id: string; city: string; area: string; propertyCount: number }

export default async function HomePage() {
  const [featured, latest, categories, locations, settings, developments, articles] = await Promise.all([
    serverGet<PropertyCardData[]>('/public/properties/featured'),
    serverGet<PropertyCardData[]>('/public/properties', { limit: '6' }),
    serverGet<Category[]>('/public/categories'),
    serverGet<Location[]>('/public/locations'),
    getSettings(),
    serverGet<DevelopmentCard[]>('/public/developments'),
    serverGet<BlogCard[]>('/public/blog', { limit: '3' }),
  ]);
  // Cities that currently have published listings, with their counts (real data only)
  const cityCounts = new Map<string, number>();
  (locations?.data ?? []).forEach((l) => { if (l.propertyCount > 0) cityCounts.set(l.city, (cityCounts.get(l.city) ?? 0) + l.propertyCount); });
  const cityCards = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]);
  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.site_name || 'ApnaProperty',
    url: SITE_URL,
    potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/properties?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
  };
  // Admin-managed headline: "plain part | gold part". Falls back to the built-in text when not set.
  const [headPlain, headGold] = (settings.hero_title || 'Find the place you will | call home.').split('|').map((p) => p.trim());
  const heroSubtitle = settings.hero_subtitle || 'Houses, apartments, plots and commercial spaces, verified by a team that stays with you from first viewing to handover.';
  const socials = socialLinks(settings);
  // Business structured data is built ONLY from facts the owner entered; nothing is invented
  const orgJsonLd = settings.contact_phone || settings.contact_email || settings.office_address ? {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: settings.site_name || 'ApnaProperty',
    url: SITE_URL,
    ...(settings.contact_phone ? { telephone: settings.contact_phone } : {}),
    ...(settings.contact_email ? { email: settings.contact_email } : {}),
    ...(settings.office_address ? { address: { '@type': 'PostalAddress', streetAddress: settings.office_address.replace(/\s+/g, ' '), addressCountry: 'PK' } } : {}),
    ...(socials.length ? { sameAs: socials.map((s) => s.url) } : {}),
  } : null;
  const apiDown = !featured && !latest;
  const listings = featured?.data.length ? featured.data : latest?.data ?? [];
  const cities = [...new Set((locations?.data ?? []).filter((l) => l.propertyCount > 0).map((l) => l.city))];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd).replace(/</g, '\\u003c') }} />
      {orgJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, '\\u003c') }} />}
      <section className="relative overflow-hidden bg-apex-obsidian text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(197,160,89,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.10),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 md:pt-32 lg:px-8">
          <div className="hero-rise">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-apex-gold">Premium real estate · Pakistan</p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl md:text-7xl">
              {headPlain}{headGold && <> <span className="text-apex-gold">{headGold}</span></>}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">{heroSubtitle}</p>
          </div>
          <div className="hero-rise" style={{ animationDelay: '0.12s' }}>
            <form action="/properties" method="get" role="search" aria-label="Search properties" className="mt-10 grid gap-3 rounded-2xl bg-white p-4 text-foreground shadow-2xl sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
              <div>
                <label htmlFor="hero-purpose" className="mb-1 block text-xs font-medium text-muted-foreground">I want to</label>
                <select id="hero-purpose" name="purpose" className={inputClass} defaultValue="FOR_SALE">
                  <option value="FOR_SALE">Buy</option>
                  <option value="FOR_RENT">Rent</option>
                </select>
              </div>
              <div>
                <label htmlFor="hero-category" className="mb-1 block text-xs font-medium text-muted-foreground">Property type</label>
                <select id="hero-category" name="category" className={inputClass} defaultValue="">
                  <option value="">Any type</option>
                  {(categories?.data ?? []).map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="hero-city" className="mb-1 block text-xs font-medium text-muted-foreground">City</label>
                <select id="hero-city" name="city" className={inputClass} defaultValue="">
                  <option value="">Any city</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <button type="submit" className="inline-flex h-[42px] items-center justify-center gap-2 self-end rounded-md bg-apex-obsidian px-6 font-semibold text-white transition hover:bg-apex-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold sm:col-span-2 lg:col-span-1">
                <Search className="h-4 w-4" aria-hidden /> Search
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="featured-heading">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-apex-gold-dark">Curated listings</p>
            <h2 id="featured-heading" className="mt-2 font-display text-3xl font-bold md:text-4xl">Featured properties</h2>
          </div>
          <Link href="/properties" className="inline-flex items-center gap-1.5 text-sm font-semibold text-apex-gold-dark hover:underline">View all <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </Reveal>
        {apiDown ? (
          <p role="alert" className="mt-10 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-sm">We are having trouble loading listings right now. Please refresh in a moment.</p>
        ) : listings.length === 0 ? (
          <p className="mt-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">No properties are published yet. Please check back soon.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.slice(0, 6).map((p, i) => <Reveal key={p.id} delay={i * 0.06}><PropertyCard property={p} /></Reveal>)}
          </div>
        )}
      </section>

      {(categories?.data ?? []).some((c) => c.propertyCount > 0) && (
        <section className="bg-secondary/60 py-20" aria-labelledby="browse-heading">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal><h2 id="browse-heading" className="font-display text-3xl font-bold md:text-4xl">Browse by type</h2></Reveal>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {categories!.data.filter((c) => c.propertyCount > 0).map((c) => (
                <Link key={c.id} href={`/properties?category=${c.slug}`} className="rounded-xl border bg-card p-5 transition hover:-translate-y-0.5 hover:border-apex-gold hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                  <p className="font-semibold">{c.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{c.propertyCount} listing{c.propertyCount === 1 ? '' : 's'}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {cityCards.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8" aria-labelledby="cities-heading">
          <Reveal><h2 id="cities-heading" className="font-display text-3xl font-bold md:text-4xl">Explore by city</h2></Reveal>
          <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {cityCards.map(([city, count]) => (
              <li key={city}>
                <Link href={`/properties?city=${encodeURIComponent(city)}`} className="block rounded-xl border bg-card p-5 transition hover:-translate-y-0.5 hover:border-apex-gold hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                  <span className="block font-display text-lg font-semibold">{city}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{count} propert{count === 1 ? 'y' : 'ies'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(developments?.data.length ?? 0) > 0 && (
        <section className="bg-secondary/60 py-20" aria-labelledby="dev-heading">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="dev-heading" className="font-display text-3xl font-bold md:text-4xl">New developments</h2>
              <Link href="/developments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-apex-gold-dark hover:underline">All developments <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {developments!.data.slice(0, 3).map((d) => (
                <li key={d.slug}>
                  <Link href={`/developments/${d.slug}`} className="block h-full rounded-2xl border bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                    <span className="block font-display text-xl font-semibold">{d.name}</span>
                    {d.developerName && <span className="mt-1 block text-sm text-muted-foreground">by {d.developerName}</span>}
                    <span className="mt-3 block text-sm font-medium text-apex-gold-dark">{d.propertyCount} propert{d.propertyCount === 1 ? 'y' : 'ies'} available</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {(articles?.data.length ?? 0) > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="insights-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="insights-heading" className="font-display text-3xl font-bold md:text-4xl">Latest insights</h2>
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-apex-gold-dark hover:underline">All articles <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {articles!.data.map((a) => (
              <li key={a.slug}>
                <Link href={`/blog/${a.slug}`} className="block h-full rounded-2xl border bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
                  {a.category && <span className="block text-xs font-semibold uppercase tracking-wide text-apex-gold-dark">{a.category}</span>}
                  <span className="mt-2 block font-display text-lg font-semibold">{a.title}</span>
                  {a.excerpt && <span className="mt-2 block line-clamp-3 text-sm text-muted-foreground">{a.excerpt}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="why-heading">
        <Reveal><h2 id="why-heading" className="font-display text-3xl font-bold md:text-4xl">Why ApnaProperty</h2></Reveal>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'Verified listings', text: 'Every property is reviewed by our team before it goes live.' },
            { icon: Handshake, title: 'One dedicated agent', text: 'Enquire once and a named agent follows up with you personally.' },
            { icon: MapPinned, title: 'Local knowledge', text: 'Guidance on areas, societies and pricing from people who work there.' },
          ].map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.08}>
              <div className="h-full rounded-2xl border bg-card p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-apex-gold/15 text-apex-gold-dark"><Icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-apex-obsidian py-20 text-white" aria-labelledby="callback-heading">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <h2 id="callback-heading" className="font-display text-3xl font-bold md:text-4xl">Talk to an advisor</h2>
            <p className="mt-4 max-w-md text-white/70">Tell us what you are looking for and a member of our team will call you back.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-2xl bg-white p-6 text-foreground"><LeadForm mode="callback" /></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
