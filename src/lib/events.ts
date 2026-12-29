import { getCollection, type CollectionEntry } from 'astro:content';
import { terms } from '../data/terms';

export type Event = CollectionEntry<'events'>;
export type EventData = Event['data'];

/** 次回（未定なら undefined）と、これまでの回（新しい順） */
export async function getEvents() {
  const all = (await getCollection('events')).sort((a, b) => b.data.number - a.data.number);
  const upcoming = all.filter((e) => e.data.status === 'next');
  if (upcoming.length > 1) throw new Error(`status: next は1回だけにしてください（${upcoming.map((e) => `#${e.data.number}`).join('、')}）`);
  all.forEach(({ data: e }, i) => {
    if (e.number === all[i + 1]?.data.number) throw new Error(`#${e.number} のファイルが2つあります`);
    if (!terms.some((t) => t.number === e.term)) throw new Error(`#${e.number}: ${e.term}期が src/data/terms.ts にありません`);
  });
  return { all, next: upcoming[0], past: all.filter((e) => e.data.status !== 'next') };
}

export const eventPhoto = (e: EventData) => e.thumbnail ?? e.photos[0] ?? e.slides?.cover;
