// 参加者アンケートのURLを、その回のファイルに書き込む。GitHub Actionsの「アンケートを設定」から使う。
// 環境変数 SURVEY_URL（必須）と EVENT_NUMBER（省略すると次回）を受け取る
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(import.meta.dirname, '../src/content/events');
const stop = (message) => {
  console.error(process.env.GITHUB_ACTIONS ? `::error::${message}` : message);
  process.exit(1);
};
const url = (process.env.SURVEY_URL ?? '').trim();
const input = (process.env.EVENT_NUMBER ?? '').trim().replace(/^#/, '');

if (!/^https:\/\/(docs\.google\.com\/forms\/|forms\.gle\/)[\w\-./?=&]+$/.test(url)) stop('GoogleフォームのURLを入れてください（https://docs.google.com/forms/… か https://forms.gle/…）');
if (/\/edit\b/.test(url)) stop('編集用のURLです。フォームの「送信」や「公開」から、回答用のURLをコピーしてください');
if (input && !/^\d+$/.test(input)) stop('回番号は 35 のように数字で入れてください');

const fileOf = (id) => join(dir, id, 'index.md');
const id = input ? input.padStart(3, '0') : readdirSync(dir).find((d) => existsSync(fileOf(d)) && /^status: next\b/m.test(readFileSync(fileOf(d), 'utf8')));
if (!id) stop('次回の告知がまだありません。回番号を入れるか、先に次回の告知を作ってください');
if (!existsSync(fileOf(id))) stop(`#${Number(id)} のファイルがまだありません`);
const number = Number(id);

// 前の回のフォームを貼る間違いを防ぐ。題名に番号が無いフォームは、そのまま受け付ける
const res = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
if (!res?.ok) stop(`フォームを開けませんでした（${res?.status ?? '接続できません'}）。URLと、誰でも回答できる設定かを確認してください`);
const title = (await res.text()).match(/<title>([^<]*)/)?.[1] ?? '';
const found = title.match(/#(\d+)/)?.[1];
if (found && Number(found) !== number) stop(`フォームの題名が「${title}」です。#${number} のフォームか確認してください`);

const file = fileOf(id);
const text = readFileSync(file, 'utf8');
const line = `survey: ${url}`;
const next = /^(# )?survey: .*$/m.test(text) ? text.replace(/^(# )?survey: .*$/m, () => line) : text.replace(/^connpass: .*$/m, (c) => `${c}\n${line}`);
if (!next.includes(line)) stop(`#${number} のファイルに書き込めませんでした`);
writeFileSync(file, next);
console.log(`#${number} のアンケートを「${title}」に設定しました`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `number=${number}\n`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `#${number} のアンケートを設定しました: ${url}\n`);
