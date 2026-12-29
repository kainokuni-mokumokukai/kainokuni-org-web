import { getCollection } from 'astro:content';

/** 開催レポートを新しい順に返す */
export async function getReports() {
  const all = await getCollection('reports');
  return all.sort((a, b) => b.data.number - a.data.number);
}
