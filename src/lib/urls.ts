import { terms } from '../data/terms';

// URL設計は検討中。サイト内リンクはすべてここを通し、変更箇所を1か所にまとめる。
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const path = (p: string) => `${base}${p}`;

export const urls = {
  home: path('/'),
  flow: path('/#flow'),
  past: path('/#past'),
  calendar: path('/calendar/'),
  archive: path('/archive/'),
  flyer: path('/flyer/'),
  discord: path('/discord/'),
  term: (slug: string) => path(`/archive/${slug}/`),
  report: (r: { number: number; term: number }) => {
    const term = terms.find((t) => t.number === r.term);
    if (!term) throw new Error(`#${r.number}: ${r.term}期が src/data/terms.ts にありません`);
    return path(`/archive/${term.slug}/#event-${r.number}`);
  },
};
