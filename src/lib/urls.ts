// サイト内リンクはすべてここを通し、変更箇所を1か所にまとめる。
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const path = (p: string) => `${base}${p}`;

export const urls = {
  home: path('/'),
  flow: path('/#flow'),
  past: path('/#past'),
  events: path('/events/'),
  /** 開催一覧の中の、その期の見出し */
  term: (number: number) => path(`/events/#term-${number}`),
  event: (number: number) => path(`/events/${number}/`),
  calendar: path('/calendar/'),
  flyer: path('/flyer/'),
  discord: path('/discord/'),
};
