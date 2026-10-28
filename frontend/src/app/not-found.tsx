import Link from 'next/link';
import { Home, Search } from 'lucide-react';
import { FullscreenMedia } from '@/components/site/fullscreen-media';

// 404 for any unknown address. Full-screen on a white canvas that matches the animation's own white background,
// so the artwork stays pixel-sharp (it is shown at its natural aspect ratio, never cropped or stretched).
const animation = {
  sources: [
    { src: '/animations/page-404.webm', type: 'video/webm' },
    { src: '/animations/page-404.mp4', type: 'video/mp4' },
  ],
  poster: '/animations/page-404-poster.webp',
};

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col bg-white text-apex-obsidian">
      <div className="relative min-h-[40dvh] flex-1">
        <FullscreenMedia
          landscape={animation}
          fit="contain"
          controlTone="dark"
          controlClassName="right-4 top-4 sm:right-6 sm:top-6"
          // Only visible if the private animation files are not installed (fresh clone / not yet uploaded to the server)
          fallback={<span className="font-display text-8xl font-black tracking-tight text-slate-200 sm:text-9xl">404</span>}
        />
      </div>
      <section className="px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-2 text-center sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-apex-gold-dark">Error 404</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-balance text-base text-slate-600 sm:text-lg">The page you are looking for does not exist or has moved.</p>
        <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link href="/" className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-apex-gold px-7 text-base font-semibold text-apex-obsidian transition hover:bg-apex-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-obsidian focus-visible:ring-offset-2">
            <Home className="h-4 w-4" aria-hidden />Back to home
          </Link>
          <Link href="/properties" className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-7 text-base font-semibold transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold focus-visible:ring-offset-2">
            <Search className="h-4 w-4" aria-hidden />Browse properties
          </Link>
        </div>
      </section>
    </main>
  );
}
