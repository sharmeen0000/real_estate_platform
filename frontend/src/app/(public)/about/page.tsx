import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { ContentPage } from '@/components/site/content-page';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: `${s.about_title || 'About us'} | ${s.site_name || 'ApnaProperty'}`,
    description: (s.about_content || 'Learn about our real estate team.').replace(/\s+/g, ' ').slice(0, 155),
    alternates: { canonical: '/about' },
    robots: s.about_content ? undefined : { index: false, follow: true }, // do not index an empty placeholder page
  };
}

export default async function AboutPage() {
  const s = await getSettings();
  return <ContentPage title={s.about_title || 'About us'} content={s.about_content} emptyNotice="Information about our team will be published here soon." />;
}
