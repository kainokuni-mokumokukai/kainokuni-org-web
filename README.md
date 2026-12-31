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
| 次回の告知と開催報告 | `src/content/events/<3桁の回番号>/index.md`（画像も同じフォルダ） |
| 「これまでのもくもく会」の写真（人が写っているものがおすすめ） | 各回の `thumbnail`（省略時は `photos` の1枚目） |
| 当日の流れ | `src/data/flow.ts`（Instagramの投稿と同じ内容） |
| 期の定義 | `src/data/terms.ts` |
| 参加者アンケート（`/q` の移動先） | `src/data/survey.ts`。開催の回とは紐づけず、いまのURLを1つだけ持つ。フォームを新しく作ったら、GitHubの Actions →「アンケートを設定」→「Run workflow」でURLを入れる（公開まで自動） |
| サイト内URL | `src/lib/urls.ts` と `src/pages/` |

1回の開催につき1ファイルです。告知から報告まで同じファイルを使い、URLは `/events/<回番号>/` です。開催前にこのURLを開くとトップへ移り、開催後は報告が出ます。`status` で表示が切り替わります。

| 時期 | `status` | 表示 |
|---|---|---|
| 開催前 | `next`（1回だけ） | トップに次回として案内。各ページの申し込みボタンもこの回になる |
| 開催後、報告を書くまで | `pending` | 「開催報告を準備しています」のお知らせ |
| 報告を書いたら | 行を消す | 本文に書いた開催報告 |

`status: next` の回が無いときは「準備中」の表示になります。項目の一覧は `src/content.config.ts` にあります。

### 次回の告知を作る

connpassでイベントを公開したあと、Claude Codeで「#36を次回にして」と頼むと、`.claude/skills/next-event/` の手順で、日時、会場、画像の取り込みから確認まで進みます。前の回が終わってから使います。告知のあとで会場や時間が変わったときも、同じように頼めます。

### 開催報告を作る

Claude Codeで「#34の報告を作って」と頼むと、`.claude/skills/event-report/` の手順で、情報の取得から下書きまで進みます。Discordを読むには、最初に1回だけ[準備](.claude/skills/event-report/setup.md)が必要です。

## 公開

`main` に入ると、GitHub Actions の「Deploy to GitHub Pages」が動いて自動で公開されます。検査やビルドに失敗したときは公開されず、前の内容が残ります。同じものを手動で実行して公開し直すこともできます。事前にリポジトリ設定の Pages で Source を「GitHub Actions」にしてください。

`www.kainokuni.org` 以外のURLで公開したときは、検索結果に出ないように全ページへ `noindex` が入ります。独自ドメインで公開し直すと自動で外れます。

検索エンジン向けの `/sitemap.xml` は、ビルドのたびに自動で作られます。載るのは `src/lib/urls.ts` にあるページと各回のページで、`/q` などの転送用のURLは載りません。場所は `/robots.txt` で検索エンジンに知らせます。

アクセスの記録にはGoogleアナリティクスを使っています。記録するのは `www.kainokuni.org` で開かれたときだけで、手元で開いたときは記録しません。測定IDは `src/layouts/Base.astro` にあります。

## パッケージの更新

Dependabot がプルリクエストで知らせます。設定は `.github/dependabot.yml` にあります。

| 種類 | 届く時期 |
|---|---|
| 脆弱性の修正 | 見つかりしだい |
| 通常の更新（npm と GitHub Actions） | 毎月1日。公開から7日たったバージョンだけ |

プルリクエストでは「Check」が検査とビルドを行います。成功していればマージしてください。`main` に入るので、そのまま公開されます。メジャーアップデートは1つずつ別に届くので、変更点を読んでからマージします。
