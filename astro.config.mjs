import { defineConfig } from 'astro/config';

// 独自ドメイン以外（GitHub Pages のプロジェクトURLなど）に置くときは環境変数で上書きする
export default defineConfig({
  site: process.env.SITE_URL || 'https://www.kainokuni.org',
  base: process.env.BASE_PATH || '/',
});
