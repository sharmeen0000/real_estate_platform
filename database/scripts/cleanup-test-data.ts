/**
 * Removes records created by automated tests / manual QA from a LOCAL development database.
 * SAFE BY DEFAULT: prints what it would delete and changes nothing. Add --apply to actually delete.
 *
 *   npm run db:cleanup-test              # dry run
 *   npm run db:cleanup-test -- --apply   # delete
 *
 * Only records whose names start with "E2E " or "QA " (and the QA staff accounts) are matched, plus leads/appointments
 * that belong to matched properties. Seeded demo data is never matched. Refuses to run against non-local hosts,
 * port 3306 (XAMPP) or NODE_ENV=production.
 */
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const apply = process.argv.includes('--apply');
const url = new URL(process.env.DATABASE_URL || 'mysql://x@invalid/x');
if (process.env.NODE_ENV === 'production') { console.error('Refusing: NODE_ENV=production.'); process.exit(1); }
if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname)) { console.error(`Refusing: database host "${url.hostname}" is not local.`); process.exit(1); }
if (url.port === '3306') { console.error('Refusing: port 3306 is XAMPP/MariaDB, not the ApnaProperty Docker database (3307).'); process.exit(1); }

const prisma = new PrismaClient();
const testName = (field: string) => [{ [field]: { startsWith: 'E2E ' } }, { [field]: { startsWith: 'QA ' } }];

async function main(): Promise<void> {
  console.log(`Target database: ${url.hostname}:${url.port}/${url.pathname.slice(1)}  |  mode: ${apply ? 'APPLY (deleting)' : 'dry run (no changes)'}\n`);

  const properties = await prisma.property.findMany({ where: { OR: testName('title') }, select: { id: true, title: true } });
  const propertyIds = properties.map((p) => p.id);
  const leads = await prisma.lead.findMany({
    where: { OR: [...testName('fullName'), ...(propertyIds.length ? [{ propertyId: { in: propertyIds } }] : [])] },
    select: { id: true, fullName: true },
  });
  const leadIds = leads.map((l) => l.id);
  const appointments = await prisma.appointment.findMany({
    where: { OR: [...(leadIds.length ? [{ leadId: { in: leadIds } }] : []), ...(propertyIds.length ? [{ propertyId: { in: propertyIds } }] : [])] },
    select: { id: true },
  });
  const posts = await prisma.blogPost.findMany({ where: { OR: [...testName('title'), { title: { startsWith: 'QA Test Article' } }] }, select: { id: true, title: true } });
  const developments = await prisma.development.findMany({ where: { OR: testName('name') }, select: { id: true, name: true } });
  const users = await prisma.user.findMany({ where: { OR: [{ email: { startsWith: 'qa.' } }, { email: { startsWith: 'e2e.' } }] }, select: { id: true, email: true } });

  const show = (label: string, rows: string[]) => console.log(`${label.padEnd(14)} ${String(rows.length).padStart(3)}  ${rows.slice(0, 4).join(' | ')}${rows.length > 4 ? ' | …' : ''}`);
  show('properties', properties.map((p) => p.title));
  show('leads', leads.map((l) => l.fullName));
  show('appointments', appointments.map((a) => a.id.slice(0, 8)));
  show('blog posts', posts.map((p) => p.title));
  show('developments', developments.map((d) => d.name));
  show('staff accounts', users.map((u) => u.email));

  if (!apply) { console.log('\nDry run only. Re-run with --apply to delete the records listed above.'); return; }

  await prisma.$transaction(async (tx) => {
    const apptIds = appointments.map((a) => a.id);
    if (apptIds.length) await tx.appointment.deleteMany({ where: { id: { in: apptIds } } });
    if (leadIds.length) {
      await tx.notification.deleteMany({ where: { OR: leadIds.map((id) => ({ actionUrl: { contains: id } })) } });
      await tx.lead.deleteMany({ where: { id: { in: leadIds } } }); // lead activities cascade
    }
    if (propertyIds.length) await tx.property.deleteMany({ where: { id: { in: propertyIds } } }); // images + amenity links cascade
    if (posts.length) await tx.blogPost.deleteMany({ where: { id: { in: posts.map((p) => p.id) } } });
    if (developments.length) await tx.development.deleteMany({ where: { id: { in: developments.map((d) => d.id) } } });
    if (users.length) await tx.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } }); // sessions + their notifications cascade
    await tx.notification.deleteMany({ where: { OR: [{ message: { contains: 'E2E' } }, { message: { contains: 'QA ' } }] } });
  });

  // Remove the uploaded image folders of the deleted properties (only inside the uploads directory)
  const uploadsRoot = path.resolve(__dirname, '../../backend', process.env.UPLOAD_DIR || './uploads', 'properties');
  let folders = 0;
  for (const id of propertyIds) {
    const dir = path.join(uploadsRoot, id);
    if (dir.startsWith(uploadsRoot + path.sep) && fs.existsSync(dir)) { fs.rmSync(dir, { recursive: true, force: true }); folders++; }
  }
  console.log(`\nDeleted. Removed ${folders} uploaded image folder(s). Seeded demo data was not touched.`);
}

main()
  .catch((err: Error) => { console.error(`Error: ${err.message}`); process.exit(1); })
  .finally(() => prisma.$disconnect());
