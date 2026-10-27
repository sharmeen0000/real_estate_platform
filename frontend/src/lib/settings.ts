import { serverGet } from './api';

/** Public site settings managed from the admin panel (only non-empty keys are present). */
export type Settings = Record<string, string | undefined>;

export async function getSettings(): Promise<Settings> {
  const res = await serverGet<Settings>('/public/settings');
  return res?.data ?? {};
}

export const telHref = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const whatsappHref = (phone: string): string => `https://wa.me/${phone.replace(/\D/g, '')}`;

/** Social links present in settings, in display order. */
export const socialLinks = (s: Settings): { label: string; url: string }[] =>
  [
    ['Facebook', s.facebook_url],
    ['Instagram', s.instagram_url],
    ['YouTube', s.youtube_url],
    ['LinkedIn', s.linkedin_url],
    ['X', s.x_url],
  ]
    .filter((x): x is [string, string] => !!x[1])
    .map(([label, url]) => ({ label, url }));
