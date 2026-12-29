// 使い方: node facts.mjs <回番号>...
// 題名・日付・会場・connpassのURLをYamanashi Developer Hubから、資料をDocswellから取り込み、
// src/content/events/<3桁>/index.md を「報告の準備中」で作る。すでにある記事では、資料と status だけを補う。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../../../..');
const HUB = 'https://api.event.yamanashi.dev/events/year/';
const DOCSWELL = 'https://www.docswell.com';
const USER = 'kainokuni_org';

const numbers = process.argv.slice(2).map(Number);
if (!numbers.length || numbers.some((n) => !Number.isInteger(n) || n < 1)) {
  console.error('回番号を指定してください。例: node facts.mjs 31');
  process.exit(1);
}

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (event-report)' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`取得できませんでした (${res.status}): ${url}`);
  return res;
}

// 出張版などは題名に番号が無いので、開催日の順番を回番号とする。題名に番号がある回で検算する
async function loadEvents() {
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

async function loadSlides() {
  const slugs = new Set();
  for (let page = 1; page <= 20; page++) {
    const html = await (await get(`${DOCSWELL}/user/${USER}?page=${page}`)).text();
    const before = slugs.size;
    for (const [, slug] of html.matchAll(new RegExp(`/s/${USER}/([\\w-]+)`, 'g'))) slugs.add(slug);
    if (slugs.size === before) break;
  }
  return [...slugs];
}

function termOf(date) {
  const ym = date.slice(0, 7).replace('-', '.');
  const src = readFileSync(join(root, 'src/data/terms.ts'), 'utf8');
  for (const [, n, start, end] of src.matchAll(/number: (\d+),\s*start: '([\d.]+)',\s*end: '([\d.]+)'/g)) if (start <= ym && ym <= end) return n;
  throw new Error(`${date} の期が src/data/terms.ts にありません。新しい期を足してください`);
}

const [events, slides] = await Promise.all([loadEvents(), loadSlides()]);
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });

for (const number of numbers) {
  const e = events[number - 1];
  if (!e) throw new Error(`#${number} がYamanashi Developer Hubに見つかりません`);
  const date = e.started_at.slice(0, 10);
  if (date > today) throw new Error(`#${number} (${date}) はまだ開催前です`);

  const dir = join(root, 'src/content/events', String(number).padStart(3, '0'));
  const file = join(dir, 'index.md');
  const notes = [];
  let text;
  if (existsSync(file)) {
    text = readFileSync(file, 'utf8');
    if (/^status: next\b/m.test(text)) {
      text = text.replace(/^status: next\b.*$/m, 'status: pending');
      notes.push('status を next から pending に変更');
    } else if (!/^status: pending\b/m.test(text) && /^slides:/m.test(text)) {
      console.log(`#${number}: 報告も資料もすでにあるので、何も変えていません`);
      continue;
    }
    const url = text.match(/^connpass: (\S+)/m)?.[1];
    if (url !== e.event_url) notes.push(`要確認: connpassのURLが違います。記事 ${url} / Hub ${e.event_url}`);
  } else {
    const suffix = e.title.match(/\s*\(([^()]*)\)\s*$/);
    const title = suffix ? e.title.slice(0, suffix.index) : e.title;
    const areas = (suffix?.[1] ?? '').split('/').filter((a) => a && a !== 'オンライン');
    if (areas.length !== 1) notes.push(`要確認: 会場の地域が${areas.length}件です（${areas.join('、') || 'なし'}）。venues を直してください`);
    text = ['---', `number: ${number}`, 'status: pending', `title: ${JSON.stringify(title)}`, `date: ${date}`, `term: ${termOf(date)}`,
      ...(/#\d+/.test(title) ? [] : ['special: 特別企画']),
      ...(e.place ? ['venues:', `  - area: ${JSON.stringify(areas[0] ?? '要確認')}`, `    name: ${JSON.stringify(e.place)}`] : []),
      `connpass: ${e.event_url}`, '---', ''].join('\n');
  }

  if (!/^slides:/m.test(text)) {
    const found = slides.filter((s) => s.endsWith(`-${date.replaceAll('-', '')}`));
    if (found.length === 1) {
      const url = `${DOCSWELL}/s/${USER}/${found[0]}`;
      const cover = (await (await get(url)).text()).match(/property="og:image" content="([^"?]+)/)?.[1];
      if (!cover) throw new Error(`資料の表紙が見つかりません: ${url}`);
      const image = Buffer.from(await (await get(`${cover}?width=1280`)).arrayBuffer());
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'slides.jpg'), image);
      text = text.replace(/^connpass: .*$/m, (line) => `${line}\nslides:\n  url: ${url}\n  cover: ./slides.jpg`);
      notes.push('資料を追加');
    } else notes.push(found.length ? `要確認: 資料の候補が複数あります（${found.join('、')}）` : `Docswellに ${date} の資料が見つかりません`);
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, text);
  console.log(`#${number}: ${date} ${e.title} / ${e.place || 'オンライン'} / connpassの申込 ${e.accepted}名（実際の参加人数とは違うことがある）`);
  for (const n of notes) console.log(`  - ${n}`);
}
