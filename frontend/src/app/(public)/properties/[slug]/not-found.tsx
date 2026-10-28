import Link from 'next/link';
import { Home, Search } from 'lucide-react';
import { FullscreenMedia } from '@/components/site/fullscreen-media';

// Shown when a property address does not exist, or the listing was sold, rented, unpublished or archived.
// The video already says "Searching property..." on screen, so the page adds NO repeated text or search box:
// only the two actions. The heading below is visually hidden but kept for screen readers and search engines.
const landscape = {
  sources: [
    { src: '/animations/property-404-desktop.webm', type: 'video/webm' },
    { src: '/animations/property-404-desktop.mp4', type: 'video/mp4' },
  ],
  poster: '/animations/property-404-desktop-poster.webp',
};
const portrait = {
  sources: [
    { src: '/animations/property-404-mobile.webm', type: 'video/webm' },
    { src: '/animations/property-404-mobile.mp4', type: 'video/mp4' },
  ],
  poster: '/animations/property-404-mobile-poster.webp',
};

export default function PropertyNotFound() {
  return (
    // 4rem = the sticky site header, so the media fills exactly the visible screen under it
    <section className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden bg-apex-obsidian text-white" aria-labelledby="nf-title">
      <FullscreenMedia
        landscape={landscape}
        portrait={portrait}
        fit="cover"
        controlClassName="right-4 top-4 sm:right-6 sm:top-6"
        // Only visible if the private animation files are not installed (fresh clone / not yet uploaded to the server)
        fallback={<div className="max-w-md"><p className="font-display text-4xl font-extrabold sm:text-5xl">Property not found</p><p className="mt-3 text-lg text-white/80">This listing may have been sold, rented or removed.</p></div>}
      />

      <h1 id="nf-title" className="sr-only">Property not found. This listing may have been sold, rented or removed.</h1>

      {/* Soft darkening at the bottom so the buttons stay readable on every frame */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent to-35%" />

      <div className="relative z-10 flex min-h-[calc(100dvh-4rem)] items-end justify-center">
        {/* Phones: stacked full-width buttons. Tablet: centred row. Desktop: bottom-right, clear of the character */}
        <div className="flex w-full max-w-md flex-col gap-3 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-none sm:flex-row sm:justify-center sm:pb-10 lg:justify-end lg:px-12">
          <Link href="/properties" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-apex-gold px-8 text-base font-semibold text-apex-obsidian shadow-lg shadow-black/30 transition hover:bg-apex-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black">
            <Search className="h-4 w-4" aria-hidden />Browse properties
          </Link>
          <Link href="/" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/70 bg-black/45 px-8 text-base font-semibold text-white shadow-lg shadow-black/30 backdrop-blur-md transition hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <Home className="h-4 w-4" aria-hidden />Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
