export const formatPrice = (value: string | number): string => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'PKR —';
  const trim = (x: number) => String(Math.round(x * 100) / 100);
  if (n >= 10_000_000) return `PKR ${trim(n / 10_000_000)} Crore`;
  if (n >= 100_000) return `PKR ${trim(n / 100_000)} Lakh`;
  return `PKR ${n.toLocaleString('en-PK')}`;
};

export const AREA_UNIT_LABEL: Record<string, string> = { MARLA: 'Marla', SQFT: 'Sq Ft', SQYD: 'Sq Yd', KANAL: 'Kanal' };

export const formatArea = (size: string | number, unit: string): string =>
  `${Number(size).toLocaleString('en-PK')} ${AREA_UNIT_LABEL[unit] ?? unit}`;

export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (iso: string): string => new Date(iso).toLocaleDateString('en-PK', { dateStyle: 'medium' });

export const humanize = (value: string): string => value.replace(/_/g, ' ').toLowerCase().replace(/^\w|\s\w/g, (c) => c.toUpperCase());
