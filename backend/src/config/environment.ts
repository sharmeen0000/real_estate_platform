import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';
import { productionProblems } from './production-checks';

// Load environment variables from project root .env first, then fallback to local
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000').transform((val) => parseInt(val, 10)),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  API_BASE_URL: z.string().default('http://localhost:5000/api/v1'),
  DATABASE_URL: z.string().default('mysql://realestate_user:realestate_pass@localhost:3307/realestate_db'),
  JWT_SECRET: z.string().default('dev-insecure-jwt-secret-replace-in-production-64-characters-min'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().default('dev-insecure-refresh-jwt-secret-replace-in-production-64-chars'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z.string().default('dev-insecure-cookie-secret'),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('./uploads'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:', JSON.stringify(parsed.error.format(), null, 2));
  process.exit(1);
}

export const env = parsed.data;

// Refuse to boot in production with insecure or development configuration
const problems = productionProblems(env);
if (problems.length > 0) {
  console.error(`❌ Unsafe production configuration:\n - ${problems.join('\n - ')}`);
  process.exit(1);
}
