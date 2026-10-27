import Link from 'next/link';
import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { parseFaq } from '@/lib/faq';
import { SITE_URL } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: `Frequently asked questions | ${s.site_name || 'ApnaProperty'}`,
    description: 'Answers to common questions about buying, renting and selling property with us.',
    alternates: { canonical: '/faq' },
    robots: parseFaq(s.faq_content).length ? undefined : { index: false, follow: true },
  };
}

export default async function FaqPage() {
  const s = await getSettings();
  const items = parseFaq(s.faq_content);
  // FAQPage structured data mirrors exactly the questions and answers visible on the page (as search guidelines require)
  const jsonLd = items.length
    ? { '@context': 'https://schema.org', '@type': 'FAQPage', url: `${SITE_URL}/faq`, mainEntity: items.map((i) => ({ '@type': 'Question', name: i.question, acceptedAnswer: { '@type': 'Answer', text: i.answer } })) }
    : null;
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> / FAQ</nav>
      <h1 className="mt-4 font-display text-3xl font-bold md:text-4xl">Frequently asked questions</h1>
      {items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed p-8 text-center text-muted-foreground">Answers to common questions will be published here soon.</p>
      ) : (
        <div className="mt-8 divide-y rounded-2xl border bg-card">
          {items.map((i, idx) => (
            <details key={idx} className="group px-5 py-4">
              <summary className="cursor-pointer list-none font-semibold marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">{i.question}</summary>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{i.answer}</p>
            </details>
          ))}
        </div>
      )}
    </article>
  );
}
