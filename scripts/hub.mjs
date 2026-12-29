// 開催の情報をYamanashi Developer Hubから取る。スキルの event-report と next-event から使う
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const HUB = 'https://api.event.yamanashi.dev/events/year/';

export const folder = (number) => join(root, 'src/content/events', String(number).padStart(3, '0'));

export async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (kainokuni-org-web)' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`取得できませんでした (${res.status}): ${url}`);
  return res;
}

// 出張版などは題名に番号が無いので、開催日の順番を回番号とする。題名に番号がある回で検算する
export async function loadEvents() {
  const years = [];
  for (let y = 2024; y <= new Date().getFullYear() + 1; y++) years.push(y);
  const lists = await Promise.all(years.map(async (y) => (await get(HUB + y)).json()));
  const byUrl = new Map(lists.flat().filter((e) => e.event_url?.startsWith('https://kainokuni.connpass.com/')).map((e) => [e.event_url, e]));
  const events = [...byUrl.values()].sort((a, b) => a.started_at.localeCompare(b.started_at));
  events.forEach((e, i) => {
    const n = e.title.match(/#(\d+)/)?.[1];
    if (n && Number(n) !== i + 1) throw new Error(`回番号が合いません。「${e.title}」は開催順では${i + 1}回目です。中止や番外のイベントが無いか確認してください`);
  });
  return events;
}

/** 「題名 (甲府/オンライン)」を、題名、会場の地域、オンライン参加の可否に分ける */
export function splitTitle(full) {
  const suffix = full.match(/\s*\(([^()]*)\)\s*$/);
  const parts = (suffix?.[1] ?? '').split('/').map((a) => a.trim()).filter(Boolean);
  return { title: suffix ? full.slice(0, suffix.index) : full, areas: parts.filter((a) => a !== 'オンライン'), online: parts.includes('オンライン') };
}

/** その日の期。まだ無ければ、いちばん新しい期の続きの1年を src/data/terms.ts に足す */
export function termOf(date) {
  const file = join(root, 'src/data/terms.ts');
  const src = readFileSync(file, 'utf8');
  const ym = date.slice(0, 7).replace('-', '.');
  const terms = [...src.matchAll(/number: (\d+),\s*start: '([\d.]+)',\s*end: '([\d.]+)'/g)];
  const found = terms.find(([, , start, end]) => start <= ym && ym <= end);
  if (found) return Number(found[1]);

  const number = Number(terms[0][1]) + 1;
  const [year, month] = terms[0][3].split('.').map(Number);
  const format = (months) => `${Math.floor(months / 12)}.${String((months % 12) + 1).padStart(2, '0')}`;
  const [start, end] = [format(year * 12 + month), format(year * 12 + month + 11)];
  const head = 'export const terms: Term[] = [\n';
  if (ym < start || ym > end || !src.includes(head)) throw new Error(`${date} の期が src/data/terms.ts にありません。新しい期を足してください`);
  writeFileSync(file, src.replace(head, `${head}  { number: ${number}, start: '${start}', end: '${end}' },\n`));
  console.log(`src/data/terms.ts に${number}期（${start} - ${end}）を追加。${number - 1}期のふりかえり資料があれば、lookback に足せる`);
  return number;
}
