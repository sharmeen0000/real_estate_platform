import type { MetadataRoute } from 'next';
import { serverGet } from '@/lib/api';
import { SITE_URL } from '@/lib/site';
import type { PropertyCardData, BlogCard, DevelopmentCard } from '@/lib/types';
import { getSettings } from '@/lib/settings';
import { parseFaq } from '@/lib/faq';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/properties`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/blog`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'yearly', priority: 0.4 },
  ];
  // Only published properties are ever returned by the public API
  for (let page = 1; page <= 50; page++) {
    const res = await serverGet<PropertyCardData[]>('/public/properties', { page: String(page), limit: '48' });
    if (!res) break;
    res.data.forEach((p) => entries.push({ url: `${SITE_URL}/properties/${p.slug}`, lastModified: new Date(p.createdAt), changeFrequency: 'weekly', priority: 0.7 }));
    if (!res.meta?.hasNextPage) break;
  }
  for (let page = 1; page <= 50; page++) {
    const res = await serverGet<BlogCard[]>('/public/blog', { page: String(page), limit: '24' });
    if (!res) break;
    res.data.forEach((a) => entries.push({ url: `${SITE_URL}/blog/${a.slug}`, lastModified: a.publishedAt ? new Date(a.publishedAt) : undefined, changeFrequency: 'monthly', priority: 0.5 }));
    if (!res.meta?.hasNextPage) break;
  }
  // Developments with available properties
  const devs = await serverGet<DevelopmentCard[]>('/public/developments');
  entries.push({ url: `${SITE_URL}/developments`, changeFrequency: 'weekly', priority: 0.6 });
  devs?.data.forEach((d) => entries.push({ url: `${SITE_URL}/developments/${d.slug}`, changeFrequency: 'weekly', priority: 0.6 }));
  // Text pages are listed only once the owner has actually published text (empty pages are noindex)
  const s = await getSettings();
  if (s.about_content) entries.push({ url: `${SITE_URL}/about`, changeFrequency: 'yearly', priority: 0.4 });
  if (parseFaq(s.faq_content).length) entries.push({ url: SITE_URL + '/faq', changeFrequency: 'monthly', priority: 0.4 });
  if (s.privacy_content) entries.push({ url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 });
  if (s.terms_content) entries.push({ url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 });
  return entries;
}
