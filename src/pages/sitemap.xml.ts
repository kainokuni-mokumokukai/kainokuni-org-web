// 検索エンジンに渡すページの一覧。urls.ts のページと、終わった回のページを、ビルドのたびに書き出す
import type { APIRoute } from 'astro';
import { getEvents } from '../lib/events';
import { urls } from '../lib/urls';

export const GET: APIRoute = async ({ site }) => {
  // 「#」付きはページ内の見出しなので載せない
  const pages = Object.values(urls).filter((u) => typeof u === 'string').filter((u) => !u.includes('#'));
  const events = (await getEvents()).past.map((e) => urls.event(e.data.number));
  const lines = [...pages, ...events].map((u) => `  <url><loc>${new URL(u, site)}</loc></url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
