import Link from 'next/link';
import { ArticleBody } from './article-body';

/** Admin-managed text page (About, Privacy, Terms). Shows a neutral notice when the owner has not published text yet. */
export function ContentPage({ title, content, emptyNotice }: { title: string; content?: string; emptyNotice: string }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / {title}</nav>
      <h1 className="mt-4 font-display text-3xl font-bold md:text-4xl">{title}</h1>
      <div className="mt-8">
        {content ? <ArticleBody content={content} /> : <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">{emptyNotice}</p>}
      </div>
    </article>
  );
}
