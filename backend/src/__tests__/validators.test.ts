import test from 'node:test';
import assert from 'node:assert/strict';
import { createLeadSchema, createAppointmentSchema } from '../validators/lead.validator';
import { userCreateSchema, locationSchema } from '../validators/master.validator';
import { propertyBodySchema, propertyStatusSchema, leadActivitySchema } from '../validators/admin.validator';
import { propertyFilterSchema } from '../validators/public.validator';
import { loginSchema } from '../validators/auth.validator';

const validLead = { fullName: 'Ali Khan', email: 'ALI@Example.com ', phone: '+92 300 1234567', message: 'Interested in this home' };

test('lead: normalises email and applies default source', () => {
  const r = createLeadSchema.parse(validLead);
  assert.equal(r.email, 'ali@example.com');
  assert.equal(r.source, 'WEBSITE_INQUIRY');
});

test('lead: rejects short name, bad email, short phone, short message', () => {
  const r = createLeadSchema.safeParse({ fullName: 'A', email: 'nope', phone: '123', message: 'hi' });
  assert.equal(r.success, false);
  if (!r.success) assert.deepEqual(Object.keys(r.error.flatten().fieldErrors).sort(), ['email', 'fullName', 'message', 'phone']);
});

test('lead: honeypot field must stay empty', () => {
  assert.equal(createLeadSchema.safeParse({ ...validLead, website: 'http://spam' }).success, false);
  assert.equal(createLeadSchema.safeParse({ ...validLead, website: '' }).success, true);
});

test('lead: rejects unknown source values (no free-form injection)', () => {
  assert.equal(createLeadSchema.safeParse({ ...validLead, source: 'HACKED' }).success, false);
});

test('appointment: coerces ISO date and defaults type', () => {
  const r = createAppointmentSchema.parse({ ...validLead, scheduledDateTime: '2030-01-01T10:00:00Z' });
  assert.ok(r.scheduledDateTime instanceof Date);
  assert.equal(r.appointmentType, 'IN_PERSON');
});

test('appointment: rejects invalid date', () => {
  assert.equal(createAppointmentSchema.safeParse({ ...validLead, scheduledDateTime: 'not-a-date' }).success, false);
});

test('staff password policy: length, upper, lower, digit', () => {
  const base = { email: 'a@b.com', fullName: 'Agent One', role: 'AGENT' };
  assert.equal(userCreateSchema.safeParse({ ...base, password: 'short1A' }).success, false);
  assert.equal(userCreateSchema.safeParse({ ...base, password: 'alllowercase123' }).success, false);
  assert.equal(userCreateSchema.safeParse({ ...base, password: 'ALLUPPERCASE123' }).success, false);
  assert.equal(userCreateSchema.safeParse({ ...base, password: 'NoDigitsHereAtAll' }).success, false);
  assert.equal(userCreateSchema.safeParse({ ...base, password: 'GoodPassword123' }).success, true);
});

test('staff create: unknown role rejected', () => {
  assert.equal(userCreateSchema.safeParse({ email: 'a@b.com', fullName: 'X Y', role: 'ROOT', password: 'GoodPassword123' }).success, false);
});

test('location: latitude out of range rejected', () => {
  assert.equal(locationSchema.safeParse({ city: 'Lahore', area: 'DHA', latitude: 120 }).success, false);
});

const validProperty = {
  title: 'Spacious family home', description: 'A well kept family home near the park.', price: '25000000', purpose: 'FOR_SALE',
  areaSize: '10', address: 'Street 4', locationId: '11111111-1111-4111-8111-111111111111', categoryId: '22222222-2222-4222-8222-222222222222',
};

test('property: coerces numerics and strips unknown (mass-assignment) fields', () => {
  const r = propertyBodySchema.parse({ ...validProperty, publicationStatus: 'PUBLISHED', listingAgentId: 'x', slug: 'evil', id: 'evil' });
  assert.equal(r.price, 25000000);
  for (const k of ['publicationStatus', 'listingAgentId', 'slug', 'id']) assert.equal(k in r, false, `${k} must be stripped`);
});

test('property: rejects non-positive price and bad ids', () => {
  assert.equal(propertyBodySchema.safeParse({ ...validProperty, price: '0' }).success, false);
  assert.equal(propertyBodySchema.safeParse({ ...validProperty, locationId: 'abc' }).success, false);
});

test('property status: needs at least one field and valid enums', () => {
  assert.equal(propertyStatusSchema.safeParse({}).success, false);
  assert.equal(propertyStatusSchema.safeParse({ publicationStatus: 'LIVE' }).success, false);
  assert.equal(propertyStatusSchema.safeParse({ availabilityStatus: 'SOLD' }).success, true);
});

test('lead activity: system generated types cannot be created manually', () => {
  assert.equal(leadActivitySchema.safeParse({ activityType: 'STATUS_CHANGE', notes: 'forged' }).success, false);
  assert.equal(leadActivitySchema.safeParse({ activityType: 'CALL', notes: 'called client' }).success, true);
});

test('public filter: defaults, coercion, bounds', () => {
  const r = propertyFilterSchema.parse({});
  assert.equal(r.page, 1);
  assert.equal(r.limit, 12);
  assert.equal(r.sortBy, 'newest');
  assert.equal(propertyFilterSchema.safeParse({ limit: '500' }).success, false);
  assert.equal(propertyFilterSchema.safeParse({ minPrice: '10', maxPrice: '5' }).success, false);
});

test('login: trims and lowercases email', () => {
  assert.equal(loginSchema.parse({ email: '  Admin@X.com ', password: 'p' }).email, 'admin@x.com');
});

import { blogBodySchema, blogStatusSchema, publicBlogListSchema } from '../validators/blog.validator';

const validPost = { title: 'How to buy your first home', content: 'x'.repeat(60) };

test('blog: valid article passes, unknown fields (slug/status/authorId) are stripped', () => {
  const r = blogBodySchema.parse({ ...validPost, slug: 'evil', status: 'PUBLISHED', authorId: 'x' });
  for (const k of ['slug', 'status', 'authorId']) assert.equal(k in r, false, `${k} must be stripped`);
});

test('blog: cover image only accepts /uploads/ paths or https URLs', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html;base64,AAAA', 'http://insecure.example/x.png', '//evil.example/x.png']) {
    assert.equal(blogBodySchema.safeParse({ ...validPost, coverImage: bad }).success, false, bad);
  }
  assert.equal(blogBodySchema.safeParse({ ...validPost, coverImage: '/uploads/blog/a.webp' }).success, true);
  assert.equal(blogBodySchema.safeParse({ ...validPost, coverImage: 'https://cdn.example.com/a.jpg' }).success, true);
});

test('blog: rejects too-short title/content and bad status', () => {
  assert.equal(blogBodySchema.safeParse({ title: 'Hi', content: 'short' }).success, false);
  assert.equal(blogStatusSchema.safeParse({ status: 'LIVE' }).success, false);
});

test('blog: public list bounds', () => {
  assert.equal(publicBlogListSchema.parse({}).limit, 9);
  assert.equal(publicBlogListSchema.safeParse({ limit: '500' }).success, false);
});
