/** Pure validation of production configuration; returns a list of problems (empty = OK). */
export interface ProdConfig {
  NODE_ENV: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  COOKIE_SECRET: string;
  FRONTEND_URL: string;
  DATABASE_URL: string;
}

const isWeak = (secret: string): boolean => secret.length < 32 || /dev-insecure|changeme|replace/i.test(secret);

export const productionProblems = (cfg: ProdConfig): string[] => {
  if (cfg.NODE_ENV !== 'production') return [];
  const problems: string[] = [];
  if (isWeak(cfg.JWT_SECRET)) problems.push('JWT_SECRET is missing, too short (<32 chars) or still a development default');
  if (isWeak(cfg.JWT_REFRESH_SECRET)) problems.push('JWT_REFRESH_SECRET is missing, too short (<32 chars) or still a development default');
  if (isWeak(cfg.COOKIE_SECRET)) problems.push('COOKIE_SECRET is missing, too short (<32 chars) or still a development default');
  if (new Set([cfg.JWT_SECRET, cfg.JWT_REFRESH_SECRET, cfg.COOKIE_SECRET]).size < 3) problems.push('JWT_SECRET, JWT_REFRESH_SECRET and COOKIE_SECRET must all be different');
  if (!/^https:\/\//.test(cfg.FRONTEND_URL)) problems.push('FRONTEND_URL must be an https:// URL in production (cookies are Secure)');
  if (/localhost|127\.0\.0\.1/.test(cfg.DATABASE_URL) && /:3307\b/.test(cfg.DATABASE_URL)) problems.push('DATABASE_URL points at the local Docker development database (port 3307)');
  return problems;
};
