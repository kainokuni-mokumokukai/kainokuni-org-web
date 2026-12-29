// 検索エンジンにサイトマップの場所を知らせる。
// 載せたくないページは noindex で外している。ここで Disallow にすると noindex が読まれなくなるので、すべて許可する
import type { APIRoute } from 'astro';
import { path } from '../lib/urls';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *
Allow: /

Sitemap: ${new URL(path('/sitemap.xml'), site)}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
