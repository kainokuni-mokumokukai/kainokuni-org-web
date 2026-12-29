// 使い方: node photos.mjs <回番号> <写真>...
// 渡した順に photo-1.jpg, photo-2.jpg … として記事のフォルダに保存し、photos に書き込む。
// 長辺1280pxに縮小し、位置情報などの撮影データはすべて取り除く。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [number, ...files] = process.argv.slice(2);
const dir = join(import.meta.dirname, '../../../../src/content/events', String(number).padStart(3, '0'));
const md = join(dir, 'index.md');
const stop = (message) => { console.error(message); process.exit(1); };
if (!files.length) stop('回番号と写真を指定してください。例: node photos.mjs 31 a.jpg b.jpg');
if (!existsSync(md)) stop(`${md} がありません。先に facts.mjs を実行してください`);
const text = readFileSync(md, 'utf8');
if (/^photos:/m.test(text) || existsSync(join(dir, 'photo-1.jpg'))) stop('この回にはすでに写真があります。入れ替えるときは、前の写真と photos の行をどうするか確認してから消してください');

const images = await Promise.all(files.map(async (f) => {
  try {
    return await sharp(f).rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  } catch (e) {
    return stop(`${f} を読めません（${e.message}）。HEICや動画は使えないので、JPEGにして渡してください`);
  }
}));
images.forEach((b, i) => writeFileSync(join(dir, `photo-${i + 1}.jpg`), b));
const list = images.map((_, i) => `  - ./photo-${i + 1}.jpg`).join('\n');
// 書き出し部分の終わり（2つ目の ---）の直前に足す
writeFileSync(md, text.replace(/^(---\n[\s\S]*?\n)---(\n|$)/, (_, head, end) => `${head}photos:\n${list}\n---${end}`));
images.forEach((b, i) => console.log(`photo-${i + 1}.jpg ← ${files[i]} (${Math.round(b.length / 1024)}KB)`));
