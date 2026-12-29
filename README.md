# kainokuni-org-web

甲斐国もくもく会のWebサイト（Astro / GitHub Pages）。

## 開発

Node.js 22.23.4 以上が必要です。

```sh
npm ci
npm run dev      # 開発サーバー
npm run check    # 型とコンテンツの検査
npm run build    # dist/ に出力
```

## コンテンツの更新

| 内容 | 場所 |
|---|---|
| 次回案内 | `src/content/next-event/index.yaml`（サムネイルも同じフォルダ。書き方はファイル内のコメント参照） |
| 開催レポート | `src/content/reports/<3桁の回番号>/index.md`（画像も同じフォルダ） |
| 「これまでのもくもく会」の写真（人が写っているものがおすすめ） | レポートの `thumbnail`（省略時は `photos` の1枚目） |
| 当日の流れ | `src/data/flow.ts`（Instagramの投稿と同じ内容） |
| 期の定義 | `src/data/terms.ts` |
| サイト内URL | `src/lib/urls.ts` と `src/pages/` |

レポートの項目は `src/content.config.ts` で定義しています。本文がまだ無い回は `reportPending: true` にします。

## 公開

GitHub Actions の「Deploy to GitHub Pages」を手動で実行します。事前にリポジトリ設定の Pages で Source を「GitHub Actions」にしてください。
