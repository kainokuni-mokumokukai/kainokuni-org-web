# Discordを読み取る準備（最初の1回だけ）

Discordサーバーの管理権限を持つ人が行います。

1. [Discord Developer Portal](https://discord.com/developers/applications) で「New Application」から作る。名前は「もくもく会 報告」など
2. 「Bot」の画面で「Message Content Intent」を有効にする
3. 同じ画面の「Reset Token」で、トークンを発行して控える
4. 「OAuth2」の URL Generator で `bot` を選び、権限は「View Channels」と「Read Message History」だけにする。できたURLを開いて、サーバーに追加する
5. Discordの設定の「詳細設定」で開発者モードを有効にし、サーバー名を右クリックして「サーバーIDをコピー」する
6. このリポジトリの直下に `.env` を作り、次の2行を書く

```
DISCORD_BOT_TOKEN=控えたトークン
DISCORD_GUILD_ID=サーバーのID
```

トークンはパスワードと同じです。`.env` はGitに入らない設定になっています。チャットやREADMEには貼らないでください。もれたときは、手順3でもう一度発行すると古いものは使えなくなります。

運営だけの非公開チャンネルは、ボットの役割に閲覧を許可しない限り読めません。
