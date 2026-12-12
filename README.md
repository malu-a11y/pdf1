# PaperView

Android Chrome向けの、端末内PDFをオフラインで読むPWAです。PDFの読み込みと表示は端末内で行い、ファイルを外部へ送信しません。

公開版: [PaperViewを開く](https://malu-a11y.github.io/pdf1/)

## 開発

```sh
npm install
npm run dev
```

## ビルドと公開

```sh
npm run build
npm run preview
```

`main`へのpushでGitHub ActionsからGitHub Pagesへ自動公開されます。公開先は `https://malu-a11y.github.io/pdf1/` です。PWAのインストールとService Workerによるオフライン利用にはHTTPSが必要です。初回アクセス後、アプリ本体とPDF.jsがキャッシュされ、次回からオフラインでも利用できます。

Android Chromeではメニューの「ホーム画面に追加」からインストールできます。対応ブラウザーでは画面上部にもインストールボタンが表示されます。
