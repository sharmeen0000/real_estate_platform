/**
 * Creates the FIRST super administrator on a fresh production database.
 * Never use the seed script in production: it creates demo accounts with a known password.
 *
 * Usage (from repo root, with .env loaded):
 *   ADMIN_EMAIL=owner@example.pk ADMIN_NAME="Owner Name" npm run db:create-admin
 * The password is typed at an interactive prompt (hidden) so it never appears in shell history,
 * or may be supplied via ADMIN_PASSWORD for non-interactive provisioning.
 */
import path from 'path';
import readline from 'readline';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prompt = (question: string): Promise<string> =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
    process.stdout.write(question);
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => undefined; // hide typing
    rl.question('', (answer) => {
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = write;
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });

const strong = (p: string): string | null => {
  if (p.length < 12) return 'at least 12 characters';
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p)) return 'upper case, lower case and a number';
  return null;
};

async function main(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const fullName = (process.env.ADMIN_NAME || '').trim();
  if (!/^\S+@\S+\.\S+$/.test(email) || fullName.length < 2) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_NAME environment variables.');
  }
  const prisma = new PrismaClient();
  try {
    if (await prisma.user.findUnique({ where: { email } })) throw new Error(`A user with ${email} already exists. Nothing changed.`);
    const password = process.env.ADMIN_PASSWORD || (await prompt('Password (hidden): '));
    const problem = strong(password);
    if (problem) throw new Error(`Password must contain ${problem}.`);
    if (!process.env.ADMIN_PASSWORD && (await prompt('Repeat password: ')) !== password) throw new Error('Passwords do not match.');
    const user = await prisma.user.create({
      data: { email, fullName, role: Role.SUPER_ADMIN, passwordHash: await bcrypt.hash(password, 12) },
      select: { id: true, email: true, role: true },
    });
    console.log(`Created ${user.role} ${user.email} (${user.id}).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: Error) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
