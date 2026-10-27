import type { MetadataRoute } from 'next';
import { serverGet } from '@/lib/api';
import { SITE_URL } from '@/lib/site';
import type { PropertyCardData, BlogCard } from '@/lib/types';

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
  return entries;
}
