import test from 'node:test';
import assert from 'node:assert/strict';
import { settingsUpdateSchema, SETTINGS, SETTING_KEYS } from '../services/site-settings';
import { developmentSchema } from '../validators/master.validator';

test('settings: accepts valid values and trims them', () => {
  const r = settingsUpdateSchema.parse({ contact_phone: ' +92 300 1234567 ', contact_email: 'info@agency.pk', facebook_url: 'https://facebook.com/agency' });
  assert.equal(r.contact_phone, '+92 300 1234567');
});

test('settings: rejects unknown keys (cannot write arbitrary settings)', () => {
  assert.equal(settingsUpdateSchema.safeParse({ jwt_secret: 'x' }).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ contact_phone: '+92 300 1234567', __proto__x: '1' }).success, false);
});

test('settings: empty object rejected, empty string allowed (means "unset")', () => {
  assert.equal(settingsUpdateSchema.safeParse({}).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ about_content: '' }).success, true);
});

test('settings: social links must be https (blocks javascript:/data:/http: links in the footer)', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'http://insecure.example', 'facebook.com/page', 'https://a b.com']) {
    assert.equal(settingsUpdateSchema.safeParse({ facebook_url: bad }).success, false, bad);
  }
  assert.equal(settingsUpdateSchema.safeParse({ instagram_url: 'https://instagram.com/agency' }).success, true);
});

test('settings: email and phone validation', () => {
  assert.equal(settingsUpdateSchema.safeParse({ contact_email: 'not-an-email' }).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ contact_phone: 'call me maybe' }).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ whatsapp_number: '123' }).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ whatsapp_number: '+923001234567' }).success, true);
});

test('settings: length limits are enforced per key', () => {
  assert.equal(settingsUpdateSchema.safeParse({ hero_title: 'x'.repeat(121) }).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ privacy_content: 'x'.repeat(40001) }).success, false);
  assert.equal(settingsUpdateSchema.safeParse({ privacy_content: 'x'.repeat(40000) }).success, true);
});

test('settings: registry has no secret-looking keys and unique keys', () => {
  assert.equal(new Set(SETTING_KEYS).size, SETTING_KEYS.length);
  for (const k of SETTING_KEYS) assert.doesNotMatch(k, /secret|password|token|key$|smtp/i, k);
  assert.ok(SETTINGS.every((s) => s.label && s.group));
});

test('development: banner image only https or /uploads/', () => {
  assert.equal(developmentSchema.safeParse({ name: 'Bahria Town', bannerImage: 'javascript:alert(1)' }).success, false);
  assert.equal(developmentSchema.safeParse({ name: 'Bahria Town', bannerImage: 'https://cdn.example.com/b.jpg' }).success, true);
  assert.equal(developmentSchema.safeParse({ name: 'Bahria Town', bannerImage: '/uploads/dev/b.webp' }).success, true);
});

import { slugify, isAdminRole } from '../utils/helpers';

test('helpers: slugify makes URL-safe slugs (single shared implementation)', () => {
  assert.equal(slugify('  8 Marla Corner Plot — DHA Phase 6!! '), '8-marla-corner-plot-dha-phase-6');
  assert.equal(slugify('QA TEST Modern Villa'), 'qa-test-modern-villa');
  assert.equal(slugify('a'.repeat(200)).length, 80);
  assert.equal(slugify('###'), '');
});

test('helpers: isAdminRole', () => {
  assert.equal(isAdminRole('SUPER_ADMIN' as never), true);
  assert.equal(isAdminRole('ADMIN' as never), true);
  assert.equal(isAdminRole('AGENT' as never), false);
});
