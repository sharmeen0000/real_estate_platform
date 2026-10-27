import Link from 'next/link';

export default function PropertyNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">Property not found</h1>
      <p className="mt-3 text-muted-foreground">This listing may have been sold, rented or removed.</p>
      <Link href="/properties" className="mt-6 inline-flex h-10 items-center rounded-md bg-apex-gold px-5 text-sm font-semibold text-apex-obsidian">Browse all properties</Link>
    </div>
  );
}
