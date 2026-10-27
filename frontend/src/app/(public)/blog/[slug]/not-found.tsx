import Link from 'next/link';

export default function ArticleNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">Article not found</h1>
      <p className="mt-3 text-muted-foreground">This article may have been unpublished or moved.</p>
      <Link href="/blog" className="mt-6 inline-flex h-10 items-center rounded-md bg-apex-gold px-5 text-sm font-semibold text-apex-obsidian">All articles</Link>
    </div>
  );
}
