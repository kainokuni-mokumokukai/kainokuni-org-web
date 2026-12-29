import { path, urls } from '../../lib/urls';

// 別パターン(B)の中を行き来するためのリンク。まだ作っていないページは今のデザインへ飛ぶ
const toB = (url: string) => path('/b' + url.slice(path('').length));
export const bUrls = {
  ...urls,
  home: path('/b/'),
  next: path('/b/#next'),
  wall: path('/b/#wall'),
  term: (slug: string) => toB(urls.term(slug)),
  report: (r: { number: number; term: number }) => toB(urls.report(r)),
};

export const nav = [
  ['次回', bUrls.next],
  ['これまで', bUrls.wall],
  ['カレンダー', bUrls.calendar],
  ['チラシ', bUrls.flyer],
  ['Discord', bUrls.discord],
];
