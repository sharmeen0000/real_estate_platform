import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-apex-obsidian px-4 text-center text-white">
      <p className="text-sm font-semibold uppercase tracking-widest text-apex-gold">404</p>
      <h1 className="mt-3 font-display text-4xl font-bold">Page not found</h1>
      <p className="mt-3 max-w-md text-white/70">The page you are looking for does not exist or has moved.</p>
      <Link href="/" className="mt-8 inline-flex h-10 items-center rounded-md bg-apex-gold px-6 text-sm font-semibold text-apex-obsidian">Back to home</Link>
    </div>
  );
}
