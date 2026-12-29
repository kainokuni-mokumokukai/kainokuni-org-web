const WEEK = '日月火水木金土';

/** 2026-07-26 → 2026.07.26(日)。日付だけの値はUTCの0時として扱う */
export function formatDate(d: Date): string {
  const { year, day, week } = dateParts(d);
  return `${year}.${day}(${week})`;
}
export function dateParts(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  return { year: d.getUTCFullYear(), day: `${p(d.getUTCMonth() + 1)}.${p(d.getUTCDate())}`, week: WEEK[d.getUTCDay()] };
}
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
