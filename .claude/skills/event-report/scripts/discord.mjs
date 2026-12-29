// 使い方: node discord.mjs <開催日 YYYY-MM-DD>
// その日のチャンネル（#YYYYMMDD_もくもく会）の書き込みと、個人ごとのスレッドを読んで表示する。
// 読むだけで、投稿やファイルへの保存はしない。
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const env = join(import.meta.dirname, '../../../../.env');
if (existsSync(env)) process.loadEnvFile(env);
const { DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guild, DISCORD_API = 'https://discord.com/api/v10' } = process.env;
const stop = (message) => { console.error(message); process.exit(1); };
const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) stop('開催日を指定してください。例: node discord.mjs 2026-12-27');
if (!token || !guild) stop('.env に DISCORD_BOT_TOKEN と DISCORD_GUILD_ID がありません。.claude/skills/event-report/setup.md を見て設定してください');

async function api(path) {
  for (let i = 0; i < 6; i++) {
    const res = await fetch(DISCORD_API + path, { headers: { Authorization: `Bot ${token}`, 'User-Agent': 'DiscordBot (https://www.kainokuni.org, 1.0)' }, signal: AbortSignal.timeout(30_000) });
    if (res.status === 429) {
      const { retry_after } = await res.json();
      await new Promise((r) => setTimeout(r, retry_after * 1000 + 100));
      continue;
    }
    if (res.status === 401) stop('Discordのトークンが正しくありません（401）');
    if (res.status === 403) stop(`ボットに見る権限がありません（403）: ${path}`);
    if (!res.ok) stop(`Discordから取得できませんでした（${res.status}）: ${path}`);
    return res.json();
  }
  return stop('Discordの回数制限が続いたので中止しました');
}

async function messages(channel) {
  const all = [];
  for (let before = ''; ; ) {
    const page = await api(`/channels/${channel}/messages?limit=100${before && `&before=${before}`}`);
    all.push(...page);
    if (page.length < 100) break;
    before = page.at(-1).id;
  }
  // 0: ふつうの投稿、19: 返信。入室などの通知とボットの投稿は除く
  return all.reverse().filter((m) => (m.type === 0 || m.type === 19) && !m.author.bot);
}

async function archived(channel) {
  const all = [];
  for (let before = ''; ; ) {
    const page = await api(`/channels/${channel}/threads/archived/public?limit=100${before && `&before=${encodeURIComponent(before)}`}`);
    all.push(...page.threads);
    if (!page.has_more || !page.threads.length) break;
    before = page.threads.at(-1).thread_metadata.archive_timestamp;
  }
  return all;
}

const prefix = date.replaceAll('-', '');
const channels = (await api(`/guilds/${guild}/channels`)).filter((c) => c.name.startsWith(prefix) && [0, 5, 15].includes(c.type));
if (channels.length !== 1) stop(channels.length ? `候補が複数あります: ${channels.map((c) => c.name).join('、')}` : `${prefix} で始まるチャンネルが見つかりません。ボットに見える設定か確認してください`);
const [channel] = channels;
const active = (await api(`/guilds/${guild}/threads/active`)).threads.filter((t) => t.parent_id === channel.id);
const threads = [...new Map([...active, ...(await archived(channel.id))].map((t) => [t.id, t])).values()].sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));

const time = (m) => new Date(m.timestamp).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const print = (list) => {
  for (const m of list) {
    const files = m.attachments?.length ? ` [添付: ${m.attachments.map((a) => a.filename).join('、')}]` : '';
    console.log(`[${time(m)}] ${m.author.global_name ?? m.author.username}: ${m.content}${files}`);
  }
};
const main = channel.type === 15 ? [] : await messages(channel.id);
const inThreads = [];
for (const t of threads) inThreads.push([t, await messages(t.id)]);
const all = [...main, ...inThreads.flatMap(([, list]) => list)];
if (all.length && all.every((m) => !m.content)) stop('本文がすべて空です。Discordの開発者画面で、ボットの「Message Content Intent」を有効にしてください');

console.log(`# ${channel.name}（書き込み ${main.length}件、スレッド ${threads.length}件、書き込んだ人 ${new Set(all.map((m) => m.author.id)).size}人）\n`);
print(main);
for (const [t, list] of inThreads) {
  console.log(`\n## スレッド: ${t.name}`);
  print(list);
}
