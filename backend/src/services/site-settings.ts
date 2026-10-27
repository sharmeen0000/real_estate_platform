import { z } from 'zod';

/**
 * Whitelist of editable site settings (stored in the existing `site_settings` key/value table).
 * Only keys listed here can be read publicly or written by staff, so no internal key can leak or be injected.
 * Empty value = "not set": the row is removed and the public site simply omits that element.
 */
type Kind = 'text' | 'multiline' | 'long' | 'email' | 'phone' | 'url';

export interface SettingDef {
  key: string;
  label: string;
  group: 'Brand' | 'Homepage' | 'Contact' | 'Social' | 'Pages';
  kind: Kind;
  max: number;
  help?: string;
}

export const SETTINGS: SettingDef[] = [
  { key: 'site_name', label: 'Business name', group: 'Brand', kind: 'text', max: 60 },
  { key: 'site_tagline', label: 'Tagline', group: 'Brand', kind: 'text', max: 120 },
  { key: 'footer_text', label: 'Footer description', group: 'Brand', kind: 'multiline', max: 300 },
  { key: 'hero_title', label: 'Homepage headline', group: 'Homepage', kind: 'text', max: 120, help: 'Use | to mark where the gold highlighted part starts, e.g. "Find the place you will | call home."' },
  { key: 'hero_subtitle', label: 'Homepage sub-headline', group: 'Homepage', kind: 'multiline', max: 300 },
  { key: 'contact_phone', label: 'Phone number', group: 'Contact', kind: 'phone', max: 30 },
  { key: 'whatsapp_number', label: 'WhatsApp number', group: 'Contact', kind: 'phone', max: 30, help: 'International format, e.g. +92 300 1234567. Creates a click-to-chat link; no messaging API is used.' },
  { key: 'contact_email', label: 'Public email', group: 'Contact', kind: 'email', max: 120 },
  { key: 'office_address', label: 'Office address', group: 'Contact', kind: 'multiline', max: 250 },
  { key: 'business_hours', label: 'Business hours', group: 'Contact', kind: 'multiline', max: 300 },
  { key: 'facebook_url', label: 'Facebook page URL', group: 'Social', kind: 'url', max: 200 },
  { key: 'instagram_url', label: 'Instagram URL', group: 'Social', kind: 'url', max: 200 },
  { key: 'youtube_url', label: 'YouTube URL', group: 'Social', kind: 'url', max: 200 },
  { key: 'linkedin_url', label: 'LinkedIn URL', group: 'Social', kind: 'url', max: 200 },
  { key: 'x_url', label: 'X (Twitter) URL', group: 'Social', kind: 'url', max: 200 },
  { key: 'about_title', label: 'About page title', group: 'Pages', kind: 'text', max: 120 },
  { key: 'about_content', label: 'About page text', group: 'Pages', kind: 'long', max: 20000, help: 'Blank line = new paragraph; "## " heading; "- " bullet. Only publish facts about your business you can stand behind.' },
  { key: 'faq_content', label: 'FAQ (questions and answers)', group: 'Pages', kind: 'long', max: 20000, help: 'Start each question with "## " on its own line; the answer is the text below it until the next question. The FAQ page and footer link appear only when this is filled in.' },
  { key: 'privacy_content', label: 'Privacy policy text', group: 'Pages', kind: 'long', max: 40000, help: 'Have this reviewed by a lawyer before publishing. The page and footer link appear only when this is filled in.' },
  { key: 'terms_content', label: 'Terms & conditions text', group: 'Pages', kind: 'long', max: 40000, help: 'Have this reviewed by a lawyer before publishing. The page and footer link appear only when this is filled in.' },
];

export const SETTING_KEYS = SETTINGS.map((s) => s.key);

const validatorFor = (def: SettingDef): z.ZodType<string> => {
  const base = z.string().trim().max(def.max, `${def.label} must be at most ${def.max} characters`);
  switch (def.kind) {
    case 'email':
      return base.refine((v) => v === '' || z.string().email().safeParse(v).success, { message: 'Enter a valid email address' });
    case 'phone':
      return base.refine((v) => v === '' || (/^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15), { message: 'Enter a valid phone number (7–15 digits)' });
    case 'url':
      // https only: blocks javascript:/data:/http: links being published into the site footer
      return base.refine((v) => v === '' || /^https:\/\/[^\s<>"']+$/.test(v), { message: 'Must be a full https:// address' });
    default:
      return base;
  }
};

/** Partial object of known keys only. Unknown keys are rejected (strict) rather than silently stored. */
export const settingsUpdateSchema = z
  .object(Object.fromEntries(SETTINGS.map((d) => [d.key, validatorFor(d).optional()])) as Record<string, z.ZodType<string | undefined>>)
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one setting' });

export type SettingsUpdate = Record<string, string | undefined>;
