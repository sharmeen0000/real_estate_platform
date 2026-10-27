import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { ContentPage } from '@/components/site/content-page';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: `Terms & conditions | ${s.site_name || 'ApnaProperty'}`,
    description: 'The terms that apply when you use our website and services.',
    alternates: { canonical: '/terms' },
    robots: s.terms_content ? undefined : { index: false, follow: true },
  };
}

export default async function TermsPage() {
  const s = await getSettings();
  return <ContentPage title="Terms & conditions" content={s.terms_content} emptyNotice="Our terms and conditions have not been published yet." />;
}
