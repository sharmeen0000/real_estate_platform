import Link from 'next/link';
import { BedDouble, Bath, Maximize, MapPin } from 'lucide-react';
import { Media } from './media';
import { formatArea, formatPrice, humanize } from '@/lib/format';
import type { PropertyCardData } from '@/lib/types';

/** `headingLevel` keeps the document outline valid: 2 directly under a page h1, 3 under a section h2. */
export function PropertyCard({ property: p, headingLevel = 3 }: { property: PropertyCardData; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const unavailable = p.availabilityStatus !== 'AVAILABLE';
  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <Link href={`/properties/${p.slug}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
        <div className="relative aspect-[16/10] overflow-hidden">
          <Media src={p.thumbnail} alt={p.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          <span className="absolute left-3 top-3 rounded-full bg-apex-obsidian/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{p.purpose === 'FOR_SALE' ? 'For Sale' : 'For Rent'}</span>
          {(p.isFeatured || unavailable) && (
            <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${unavailable ? 'bg-amber-500 text-black' : 'bg-apex-gold text-apex-obsidian'}`}>{unavailable ? humanize(p.availabilityStatus) : 'Featured'}</span>
          )}
        </div>
        <div className="space-y-3 p-5">
          <p className="font-display text-xl font-bold text-foreground">{formatPrice(p.price)}</p>
          <Heading className="truncate text-base font-semibold text-foreground">{p.title}</Heading>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0 text-apex-gold" aria-hidden /><span className="truncate">{p.location.society ? `${p.location.society}, ` : ''}{p.location.area}, {p.location.city}</span></p>
          <ul className="flex items-center gap-4 border-t border-border pt-3 text-sm text-muted-foreground">
            {p.bedrooms !== null && <li className="flex items-center gap-1.5"><BedDouble className="h-4 w-4" aria-hidden />{p.bedrooms}<span className="sr-only"> bedrooms</span></li>}
            {p.bathrooms !== null && <li className="flex items-center gap-1.5"><Bath className="h-4 w-4" aria-hidden />{p.bathrooms}<span className="sr-only"> bathrooms</span></li>}
            <li className="flex items-center gap-1.5"><Maximize className="h-4 w-4" aria-hidden />{formatArea(p.areaSize, p.areaUnit)}</li>
          </ul>
        </div>
      </Link>
    </article>
  );
}
