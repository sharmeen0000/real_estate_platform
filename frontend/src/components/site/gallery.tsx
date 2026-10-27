'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Media } from './media';

interface Img { id: string; originalUrl: string; mediumUrl: string | null; thumbnailUrl: string | null; caption: string | null }

export function Gallery({ images, title }: { images: Img[]; title: string }) {
  const [active, setActive] = useState(0);
  if (images.length === 0) return <Media src={null} alt={title} className="aspect-[16/9] w-full rounded-2xl" />;
  const go = (d: number) => setActive((a) => (a + d + images.length) % images.length);
  const current = images[active];
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-apex-midnight" role="group" aria-roledescription="carousel" aria-label={`${title} photos`}>
        <Media key={current.id} src={current.originalUrl} alt={current.caption || `${title} – photo ${active + 1}`} eager className="aspect-[16/9] w-full object-cover" />
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold"><ChevronRight className="h-5 w-5" /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white" aria-live="polite">{active + 1} / {images.length}</span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <li key={img.id} className="shrink-0">
              <button type="button" onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === active} className={`overflow-hidden rounded-lg border-2 ${i === active ? 'border-apex-gold' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                <Media src={img.thumbnailUrl || img.mediumUrl || img.originalUrl} alt="" className="h-16 w-24 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
