import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { ContentPage } from '@/components/site/content-page';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: `Privacy policy | ${s.site_name || 'ApnaProperty'}`,
    description: 'How we collect, use and protect your personal information.',
    alternates: { canonical: '/privacy' },
    robots: s.privacy_content ? undefined : { index: false, follow: true },
  };
}

export default async function PrivacyPage() {
  const s = await getSettings();
  return <ContentPage title="Privacy policy" content={s.privacy_content} emptyNotice="Our privacy policy has not been published yet." />;
}
