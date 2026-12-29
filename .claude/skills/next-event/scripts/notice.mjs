// 使い方: node notice.mjs [回番号]
// 次回の告知を、Yamanashi Developer Hubにあるconnpassの内容から src/content/events/<3桁>/index.md に作る。
// 番号を省くと、まだ終わっていないいちばん近い回。それまで次回だった回は「報告の準備中」に変える。
// すでに告知がある回では、記事は書き換えずにconnpassとの違いを知らせ、画像だけを新しくする。
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { folder, get, loadEvents, splitTitle, termOf } from '../../../../scripts/hub.mjs';
import { flow } from '../../../../src/data/flow.ts';

const stop = (message) => { console.error(message); process.exit(1); };
const input = process.argv[2]?.replace(/^#/, '');
if (input && !/^[1-9]\d*$/.test(input)) stop('回番号は 36 のように数字で指定してください');

const events = await loadEvents();
const ended = (e) => new Date(e.ended_at) <= new Date();
const number = input ? Number(input) : events.findIndex((e) => !ended(e)) + 1;
const e = events[number - 1];
if (!e) stop(`${input ? `#${number} ` : '次の回'}がYamanashi Developer Hubにありません（いまは#${events.length}まで）。connpassで公開済みなら、反映されてからもう一度実行してください`);
if (ended(e)) stop(`#${number} (${e.started_at.slice(0, 10)}) はもう終わっています。報告は event-report で作ります`);

const read = (n) => (existsSync(join(folder(n), 'index.md')) ? readFileSync(join(folder(n), 'index.md'), 'utf8') : undefined);
const isNext = (n) => /^status: next\b/m.test(read(n) ?? '');
const file = join(folder(number), 'index.md');
const current = read(number);
if (current && !isNext(number)) stop(`#${number} の記事は次回の告知ではありません。${file} を確認してください`);
const before = readdirSync(join(folder(number), '..')).map(Number).filter((n) => n && n !== number && isNext(n));
for (const n of before) if (events[n - 1] && !ended(events[n - 1])) stop(`いまの次回の #${n} がまだ終わっていません。終わってから #${number} に切り替えます`);

// connpassの説明文を、1項目1行の文字にする
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
const lines = e.description
  .replace(/<\/?(p|br|li|ul|ol|h\d|t[dhr]|div|table)\b[^>]*>/g, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => (name ? (entities[name] ?? all) : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16))))
  .split('\n').map((l) => l.trim()).filter(Boolean);
const notes = [];

// 「【甲府会場】山梨県立図書館」から次の見出しまでが、1つの会場の説明
const sections = [];
for (const line of lines) {
  const head = line.match(/^▼?\s*【([^】]*会場)】\s*(.+)$/);
  if (head) sections.push({ label: head[1], name: head[2], lines: [] });
  else if (/^▼/.test(line)) sections.push({ lines: [] });
  else sections.at(-1)?.lines.push(line);
}
const item = (s, key) => s.lines.map((l) => l.match(new RegExp(`^${key}[:：]\\s*(.+)$`))?.[1]).find(Boolean);
const places = sections.filter((s) => s.name && !s.label.includes('懇親会'));
const named = splitTitle(e.title);
const { title } = named;
let { areas, online } = named;
if (!areas.length && !online) {
  areas = places.map((s) => s.label.replace(/会場$/, ''));
  online = lines.some((l) => /^▼?\s*オンライン参加/.test(l));
  notes.push(`要確認: 題名の最後に (甲府/オンライン) のような記載がないので、説明文から「${[...areas, ...(online ? ['オンライン'] : [])].join('/') || '会場なし'}」としました`);
}
const plain = (s) => s.replace(/\s/g, '');
const venues = areas.map((area, i) => {
  const s = areas.length === places.length ? places[i] : undefined;
  if (!s) {
    notes.push(`要確認: ${area}会場の説明をconnpassから読み取れません。会場名、部屋、公式サイトを確認してください`);
    return { area, name: (i === 0 && e.place) || '要確認' };
  }
  const facility = item(s, '施設') ?? '';
  const at = facility.indexOf(s.name);
  const room = at < 0 ? '' : facility.slice(at + s.name.length).replace(/^\s*[（(].*?[）)]/, '').trim();
  // Hubの会場は1つだけなので、最初の会場で検算する
  if (i === 0 && plain(e.place ?? '') !== plain(s.name + room)) notes.push(`要確認: 会場の書き方がconnpassの中で違います。会場欄「${e.place}」/ 説明文「${facility || s.name}」`);
  if (s.lines.some((l) => /中止|キャンセル/.test(l))) notes.push(`要確認: ${area}会場の説明に、中止やキャンセルの記載があります`);
  const host = item(s, '会場運営');
  if (host && host !== '甲斐国もくもく会') notes.push(`${area}会場の運営は「${host}」。venues の host に、名前とURLを書く`);
  const fee = item(s, '参加費');
  if (fee !== '無料') notes.push(`要確認: ${area}会場の参加費は「${fee ?? '記載なし'}」です。無料でなければ fee に書いてください`);
  return { area, name: s.name, room, url: item(s, 'Webサイト')?.match(/^https?:\/\/\S+/)?.[0], map: i === 0 && e.lat && e.lon ? `${Number(e.lat)},${Number(e.lon)}` : undefined };
});

const time = (iso) => iso.slice(11, 16);
const [date, start, end] = [e.started_at.slice(0, 10), time(e.started_at), time(e.ended_at)];
const open = lines[lines.findIndex((l) => /開場/.test(l)) - 1]?.match(/^(\d{1,2}:\d{2})\b/)?.[1];
if (!open) notes.push('要確認: 開場時間をconnpassから読み取れません。open を確認してください');
const usual = [flow[0][0].split('〜')[0], flow[1][0]];
if (open !== usual[0] || start !== usual[1]) notes.push(`要確認: サイトの「当日の流れ」は${usual[0]}開場・${usual[1]}開始です。この回（${open ?? '?'}開場・${start}開始）と合いません`);
const party = lines.filter((l) => /懇親会/.test(l));
if (party.length) notes.push(`懇親会の記載あり: ${[...new Set(party)].join(' / ')}。サイトにも載せるなら note に書く`);
if (!read(number - 1)) notes.push(`#${number - 1} の記事がありません。event-report で作ってください`);

const image = e.image_url ? Buffer.from(await (await get(e.image_url)).arrayBuffer()) : undefined;
if (!image) notes.push('connpassにイベント画像がありません。サイト共通の画像で表示します');
const format = image && (await sharp(image).metadata()).format;
const picture = `notice.${format === 'jpeg' ? 'jpg' : format}`;
const pixels = (data) => sharp(data).removeAlpha().resize(64, 36, { fit: 'fill' }).raw().toBuffer();
// 保存のしかたが違うだけの同じ絵を、変更と数えない
async function same(a, b) {
  const [x, y] = await Promise.all([pixels(a), pixels(b)]);
  return x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length < 1;
}

if (current) {
  const written = current.split('\n').map((l) => l.match(/^\s*(?:- )?(\w+): (.*)$/)).filter(Boolean).map(([, key, v]) => `${key}=${v.match(/^"((?:[^"\\]|\\.)*)"/)?.[1] ?? v.replace(/\s+#.*$/, '')}`);
  const expect = [['題名', 'title', title], ['日付', 'date', date], ['開場', 'open', open], ['開始', 'start', start], ['終了', 'end', end], ['connpass', 'connpass', e.event_url],
    ...venues.flatMap((v) => [['地域', 'area', v.area], ['会場', 'name', v.name], ['部屋', 'room', v.room]])];
  const diff = expect.filter(([, key, v]) => v && !written.includes(`${key}=${v}`));
  for (const [label, key, v] of diff) notes.unshift(`要確認: connpassの${label}は「${v}」ですが、記事の ${key} と違います`);
  if (!diff.length) notes.unshift('題名、日時、会場はconnpassと同じ');
  const old = current.match(/^noticeImage: \.\/(\S+)/m)?.[1];
  if (image && !(old && (await same(image, join(folder(number), old))))) {
    writeFileSync(join(folder(number), picture), image);
    if (old !== picture) writeFileSync(file, old ? current.replace(/^noticeImage: .*$/m, `noticeImage: ./${picture}`) : current.replace(/^connpass: /m, `noticeImage: ./${picture}\nconnpass: `));
    notes.unshift(`告知画像をconnpassの画像に差し替え${old && old !== picture ? `（使わなくなった ${old} が残っています）` : ''}`);
  }
} else {
  const q = JSON.stringify;
  const text = ['---', `number: ${number}`, 'status: next', `title: ${q(title)}`, ...(/#\d+/.test(title) ? [] : ['special: 特別企画']),
    `date: ${date}`, `term: ${termOf(date)}`, ...(open ? [`open: ${q(open)}`] : []), `start: ${q(start)}`, `end: ${q(end)}`,
    ...(venues.length ? ['venues:'] : []),
    ...venues.flatMap((v) => [`  - area: ${q(v.area)}`, ...['name', 'room', 'url', 'map'].filter((k) => v[k]).map((k) => `    ${k}: ${q(v[k])}`)]),
    ...(online || !venues.length ? [] : ['online: false']),
    ...(image ? [`noticeImage: ./${picture}`] : []), `connpass: ${e.event_url}`, '---', ''].join('\n');
  mkdirSync(folder(number), { recursive: true });
  if (image) writeFileSync(join(folder(number), picture), image);
  writeFileSync(file, text);
}
for (const n of before) {
  writeFileSync(join(folder(n), 'index.md'), read(n).replace(/^status: next\b.*$/m, 'status: pending'));
  notes.push(`#${n} を「報告の準備中」に変更`);
}
console.log(`#${number}: ${date} ${start}-${end} ${e.title} ${current ? '（告知は作成済み）' : 'の告知を作成'}`);
for (const v of venues) console.log(`  会場: ${[v.area, v.name, v.room, v.url].filter(Boolean).join(' / ')}`);
for (const n of notes) console.log(`  - ${n}`);
