// 参加者アンケートのURLを src/data/survey.ts に書き込む。GitHub Actionsの「アンケートを設定」から使う。
// 環境変数 SURVEY_URL を受け取る
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const file = join(import.meta.dirname, '../src/data/survey.ts');
const stop = (message) => {
  console.error(process.env.GITHUB_ACTIONS ? `::error::${message}` : message);
  process.exit(1);
};
const url = (process.env.SURVEY_URL ?? '').trim();

if (!/^https:\/\/(docs\.google\.com\/forms\/|forms\.gle\/)[\w\-./?=&]+$/.test(url)) stop('GoogleフォームのURLを入れてください（https://docs.google.com/forms/… か https://forms.gle/…）');
if (/\/edit\b/.test(url)) stop('編集用のURLです。フォームの「送信」や「公開」から、回答用のURLをコピーしてください');

// 開けないフォームを公開しないように、書き込む前に確かめる
const res = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
if (!res?.ok) stop(`フォームを開けませんでした（${res?.status ?? '接続できません'}）。URLと、誰でも回答できる設定かを確認してください`);
const title = (await res.text()).match(/<title>([^<]*)/)?.[1] ?? '';

const line = `export const survey = '${url}';`;
const next = readFileSync(file, 'utf8').replace(/^export const survey = .*$/m, () => line);
if (!next.includes(line)) stop('src/data/survey.ts に書き込めませんでした');
writeFileSync(file, next);
console.log(`アンケートを「${title}」に設定しました`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `アンケートを設定しました: ${url}\n`);
