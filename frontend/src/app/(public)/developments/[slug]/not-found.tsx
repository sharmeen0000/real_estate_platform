import Link from 'next/link';

export default function DevelopmentNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">Development not found</h1>
      <p className="mt-3 text-muted-foreground">It may have no properties available right now.</p>
      <Link href="/developments" className="mt-6 inline-flex h-10 items-center rounded-md bg-apex-gold px-5 text-sm font-semibold text-apex-obsidian">All developments</Link>
    </div>
  );
}
