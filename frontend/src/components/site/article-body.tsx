import { Fragment } from 'react';

/**
 * Renders article text safely as React elements (never raw HTML).
 * Supported: blank-line paragraphs, "## " / "### " headings, and "- " bullet lists.
 */
export function ArticleBody({ content }: { content: string }) {
  const blocks = content.replace(/\r\n/g, '\n').split(/\n{2,}/);
  return (
    <div className="space-y-5 text-base leading-relaxed text-foreground/90">
      {blocks.map((block, i) => {
        const text = block.trim();
        if (!text) return null;
        if (text.startsWith('### ')) return <h3 key={i} className="pt-2 font-display text-xl font-semibold">{text.slice(4)}</h3>;
        if (text.startsWith('## ')) return <h2 key={i} className="pt-4 font-display text-2xl font-bold">{text.slice(3)}</h2>;
        const lines = text.split('\n');
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return <ul key={i} className="list-disc space-y-1.5 pl-6">{lines.map((l, j) => <li key={j}>{l.trim().slice(2)}</li>)}</ul>;
        }
        return (
          <p key={i}>
            {lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{l}</Fragment>)}
          </p>
        );
      })}
    </div>
  );
}
