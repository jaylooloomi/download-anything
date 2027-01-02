# Download Anything

<p align="center">
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license: MIT"></a>
  <a href="../CHANGELOG.md"><img src="https://img.shields.io/badge/version-2.16.0-informational" alt="version: 2.16.0"></a>
  <img src="https://img.shields.io/badge/platform-Chrome%20137%2B%20desktop-lightgrey" alt="platform: Chrome 137+ desktop">
  <img src="https://img.shields.io/badge/JavaScript-Manifest%20V3-F7DF1E" alt="JavaScript: Manifest V3">
  <a href="../README.md"><img src="https://img.shields.io/badge/lang-English-green" alt="lang: English"></a>
  <a href="README.zh-TW.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-green" alt="lang: 繁體中文"></a>
  <a href="README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-green" alt="lang: 한국어"></a>
</p>

<img src="images/hero.webp" width="100%" alt="黒猫が見守るなか、写真と動画と音楽がブラウザーからフォルダーへ飛んでいく">

## 見えるものは、保存できる。

残しておきたい画像、動画、音楽を見つけたら、**右クリックして「ダウンロード」を選ぶだけ**。リンクを探したり、別のサイトに URL を貼り付けたりする必要はありません。

**[ZIP をダウンロード](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip)** · [インストール](#インストール) · [右クリックで保存](#右クリックで保存) · [全タブの動画](#全タブの動画) · [YouTube の画質](#youtube-の画質) · [ダウンロード センター](#ダウンロード-センター) · [黒猫](#黒猫)

[![黒猫が Download Anything の使い方を案内するアニメーション。右クリック、全タブ、画質選択、ダウンロード センター](demo/tour-en.gif)](demo/tour-en.mp4)

アニメーションをクリックすると [46 秒の高画質版](demo/tour-en.mp4)（英語）を見られます。

## 特長

- **右クリックで保存。** 一般的なウェブページの画像、動画、音楽に対応しています。
- **全タブをひとつのパネルに。** どのタブで何が再生中かがわかり、まとめて保存もできます。
- **画質を選べる。** 映像と音声は Chrome の中でひとつの MP4 になります。
- **自動で分類。** 保存したファイルは動画、画像、音楽、その他に分かれるので、長い一覧から探す必要がありません。
- **ファイルの壁で、すぐ見つかる。** 「ファイル」に切り替えると、保存したものがサムネイルで画面いっぱいに並びます。欲しい素材がひと目でわかります。
- **追加のインストールは不要。** 補助アプリも Python も FFmpeg も要りません。変換サイトへのアップロードもありません。

[![画像 8 枚と動画 4 本をまとめて保存し、ファイルの壁で一覧するアニメーション](demo/batch-en.gif)](demo/batch-en.mp4)

ページの画像も、各タブの動画もまとめて保存。ファイルの壁で一度に見渡せます。画像：NASA（アニメーションは英語）。

パソコン版 Chrome 137 以降で使えます。ダウンロードを制限しているサイトもあります。利用する権利のあるものだけを保存してください。

## インストール

1. [ZIP ファイル](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip) を**ダウンロードして展開**し、`download-anything-main` フォルダをずっと置いておける場所に移します。
2. **拡張機能のページを開きます。** アドレスバーに `chrome://extensions/` と入力して Enter を押します。
3. **Download Anything を読み込みます。** 右上の「デベロッパー モード」をオンにし、「パッケージ化されていない拡張機能を読み込む」を押して、`manifest.json` のあるフォルダを選びます。
4. **カードを確認します。** Download Anything が表示され、スイッチがオンになっていれば完了です。

   ![Download Anything が有効になった Chrome の拡張機能ページ](images/chrome-install.png)

5. **固定して再読み込みします。** ツールバーのパズルのアイコンから Download Anything を固定し、開いていたページを再読み込みします。

> **manifest.json が見つからないときは？** 先に ZIP を展開し、もう 1 階層中を開いてください。Chrome はこのフォルダから読み込むため、インストール後も残しておいてください。

<details>
<summary>更新するには？</summary>

新しいファイルを読み込み済みのフォルダに上書きし、`chrome://extensions/` で Download Anything のカードの丸い矢印を押してから、ページを再読み込みします。新しいフォルダを読み込む場合は、先に古い版をオフにしてください。

</details>

## 右クリックで保存

画像を右クリックして **「ダウンロード（.jpg）」** を選びます。動画や音声も同じです。形式がわかるときは、ボタンに拡張子が表示されます。

![NASA の写真を右クリックすると Download Anything のボタンが表示される](images/right-click.png)

- **ボタンが出ないときは？** `Alt + Shift + S` を押すか、パネルの「選択ツール」を押します。対象にマウスを合わせ、緑の枠が出たらクリックします。
- **Chrome 本来のメニューを使うには？** Shift を押しながら右クリックします。Esc で Download Anything のメニューを閉じられます。

## 全タブの動画

ツールバーの **Download Anything** を押し、サムネイルとタイトルから動画を見つけて、右側のボタンで保存します。サムネイルを押すとそのタブに移動します。

![動画と操作ボタン、保存ボタンが並ぶ Download Anything のパネル](images/popup.png)

15 秒以内の動画は広告やプレビューのことが多いため、**「広告の可能性」** にまとめられます。見つからないときは、数秒再生してからパネルを開き直してください。休止中のタブ、制限されたページ、一部の埋め込みプレーヤーは表示されないことがあります。

### まとめて保存

1. 右下の **「選択」** を押し、動画にチェックを入れるか **「すべて選択」** を押します。
2. YouTube やストリーミング動画があれば **「画質の上限」** を決め、**「ダウンロード」** を押します。
3. 作業中はダウンロード センターを開いたままにします。終わらなかった項目は再試行できます。

1 回ごとに「ダウンロード」内の新しいフォルダに保存されます。ほかの拡張機能が保存先を管理している場合は「ダウンロード」に直接保存され、Download Anything がお知らせします。

### 音楽

曲を再生してからパネルを開き、保存します。ストリーミングの音楽は M4A、もともと MP3 のものは MP3 のままです。暗号化または DRM で保護された音楽には対応していません。

## YouTube の画質

1. 動画やショートを開き、パネルまたは右クリックから保存します。
2. タイトルを確かめ、画質を選んで **「MP4 をダウンロード」** を押します。

   ![1080p を選択した画面。右側に予想サイズが表示される](images/b-quality.png)

3. 「MP4 を保存しました」と出るまで、そのタブは開いたままにします。ほかのタブは使えます。

<details>
<summary>制限と詳細</summary>

- 1080p までは H.264 を優先し、それより高い画質は AV1 です。Chrome や VLC で再生できます。再エンコードはしません。
- 保存中はファイルの約 2 倍の空き容量が必要です。
- 最初の照会に失敗すると、内蔵の yt-dlp でもう一度調べます。10 秒ほどかかります。
- ログインが必要、年齢制限あり、子ども向け、ライブ配信、暗号化された動画は保存できないことがあります。

</details>

## ダウンロード センター

パネルから **「ダウンロード センター」** を開くと、進行状況の確認、一時停止、再開、キャンセルができます。接続が切れても、サーバーが対応していれば **「再開」** で続きから保存できます。

![サムネイル、名前、サイズ、形式、保存元が並ぶダウンロード センター](images/center-2.9.0.png)

### ファイルをすばやく見つける

- **種類で分類。** 左のメニューで、すべて、動画、画像、音楽、その他を切り替えます。
- **ファイルの壁。** 右上の **「ファイル」** を押すと、サムネイルが一面に並びます。スライダーで小さくすると、一度に多く見られます。
- **検索。** 上の欄にファイル名の一部を入力します。

![サムネイルが一面に並ぶファイル表示](images/wall.png)

### ファイルの操作

各ファイルには、開く、フォルダを開く、元のページを開く、削除のボタンがあります。**削除は元に戻せません。** ごみ箱には入らず、パソコンから直接消えます。**「すべて削除」** は、今の絞り込みと検索に当てはまるファイルをすべて削除します。

一覧に出るのは、Chrome の直近 200 件のうち Download Anything で保存したファイルです。移動または削除したファイルは表示されません。

## 黒猫

小さな黒猫がページめぐりにつきあってくれます。ダウンロード センターに住んでいて、ウェブページの下のほうも散歩します。

![歩く、ロープを登る、魚を食べる、居眠りする黒猫](images/cat.png)

- **気ままに暮らしています。** 歩いたり、座ったり、居眠りしたり。画面の両端のロープを登り、すべり降りてきます。
- **魚をあげられます。** 猫をクリックすると魚が落ちてきて、歩いていって食べます。
- **じゃまをしません。** スクリーンショットと録画の間は隠れます。システムで動きを減らす設定にしていると、座ったまま動きません。

ダウンロード センターの左下に 2 つのスイッチがあります。

| アイコン | スイッチ | はたらき |
|---|---|---|
| 足あと | ペット | 猫を表示、または隠す |
| 地球 | 全ページにペット | オフにすると、ダウンロード センターだけに出る |

## その他のツール

`Alt + Shift + S` を押すか、パネルの **「選択ツール」** を押します。

| やりたいこと | 操作 |
|---|---|
| ページの画像をすべて保存 | **「画像を一括保存」** を押す |
| ストリーミング動画を保存 | 再生してから右クリックし、**「ダウンロード（.mp4）」** を選んで画質を決める |
| 一部をスクリーンショット | 範囲をドラッグし、**「ダウンロード（.png）」** を押す |
| この先の場面を録画 | **「録画」** を押し、範囲を選んで**現在のタブ**を共有。Esc で WebM に保存 |

<details>
<summary>ストリーミング、Blob、録画の制限</summary>

- **プレビュー。** 動画サイトのサムネイルは数秒の映像のことがあります。先に動画のページを開いてください。
- **ストリーミング（HLS）。** 暗号化されていない動画は、再エンコードせず MP4 で保存します。合計 1 GiB までです。ライブ配信、暗号化、DRM には対応していません。一部の形式は TS のまま残り、VLC で再生できます。
- **Blob。** 大きなファイルは準備に数秒かかるので、ページを開いたままにしてください。広告の再生中は、より長い本編を探します。
- **録画。** 開始後の内容だけが、タブ全体の音声とともに入ります。タブを表示したままにしてください。短い映像向きです。

</details>

## 対応サイト

| サイト | 状態 | 備考 |
|---|---|---|
| YouTube | ✅ | 画質を選べる |
| X | ✅ | 画質を選べる |
| Facebook、Instagram | ✅ | 公開動画、テストでは 720p |
| Threads、TikTok | ✅ | 公開動画 |
| Twitch のクリップ | ✅ | MP4 で保存 |
| XVideos、XNXX、xHamster | ✅ | 画質を選べる |
| Pornhub | ✅ | プレーヤーの現在の画質で保存 |
| Vimeo | 🟡 | 暗号化されていない動画のみ |
| ニコニコ動画 | 🔴 | テストした動画は暗号化されていた |

テストした動画での結果です。サイトの変更で変わることがあります。[サイト対応レポート](site-compatibility.md) と最新の [テスト結果](verification-2.14.0.md)（どちらも中国語）もご覧ください。

## 言語

English、繁體中文、简体中文、日本語、한국어 に対応しています。Chrome の言語に合わせて切り替わり、それ以外の言語では英語になります。

## プライバシー

処理はすべてパソコンの中で行われます。Download Anything にサーバーはなく、何もアップロードしません。

<details>
<summary>権限の使い道</summary>

- **サイトへのアクセス**：メニューの表示とメディアの検索。タブを調べるのはパネルを開いている間だけです。
- **ダウンロード**：ファイルの保存、一時停止、再開、表示、削除。
- **Offscreen**：ウェブページの中にしかないファイルの保存。
- **通信ルール**：Download Anything 自身の通信だけを調整します。たとえば、ストリームがどのサイトのものかを伝えます。
- **ストレージ**：最大 200 件の小さなプレビュー、保存元のサイト、ページの URL をパソコンに保存します。シークレット ウィンドウのページの URL は残しません。

</details>

## AI エージェントで使う

パソコン上のエージェントも同じダウンロード機能を使えます。Claude Code では次の 2 行でインストールし、あとは保存したいものを言葉で伝えるだけです。

```
/plugin marketplace add jaylooloomi/download-anything
/plugin install download-anything@download-anything
```

ほかのエージェントには [SKILL.md](../skills/download-anything/SKILL.md) を読ませてください。コマンドを直接実行することもできます。

```
node skills/download-anything/scripts/download-anything.mjs list "https://www.nasa.gov/"
node skills/download-anything/scripts/download-anything.mjs save "https://www.nasa.gov/" --quality 1080
node skills/download-anything/scripts/download-anything.mjs images "https://www.nasa.gov/"
```

`list` はページの動画、音楽、画像を一覧し、`save` は 1 つを保存して場所を報告し、`images` はページの画像をすべて新しいフォルダに保存します。どれも複数の URL を一度に渡せます。Node.js 20 以降が必要で、ログインしていない別の Chrome を起動します。X など一部のサイトでは `--show` も必要です。

## 開発者向け

| 場所 | 内容 |
|---|---|
| `manifest.json`、`_locales/` | 設定と 5 つの言語 |
| `src/background/` | Service worker と Blob の保存 |
| `src/content/` | 右クリック メニュー、選択ツール、猫 |
| `src/popup/`、`src/center/`、`src/youtube/` | パネル、ダウンロード センター、YouTube のページ |
| `src/shared/` | 共通のコードとスタイル |
| `skills/download-anything/` | AI エージェント用のスキルとコマンド |
| `tests/`、`tools/`、`docs/` | テスト、ビルドとアニメーションのスクリプト、文書 |

フォルダはそのまま読み込めます。固定したバージョンのパッケージから ZIP を作るには、Python 3.11 以降と Node.js 20 以降で `python tools/build.py` を実行します。テストは `node tests/<名前>.cjs` と `python tests/offline.py` です。FFmpeg が必要で、後者には Playwright も必要です。第三者のライセンスは [NOTICE.md](../NOTICE.md)、変更履歴は [CHANGELOG.md](../CHANGELOG.md)（中国語）にあります。

## ライセンス

Download Anything 独自のコードは [MIT ライセンス](../LICENSE) です。作者名とこのプロジェクトへのリンクを残せば、自由に使用、改変、商用利用できます。

MIT が適用されるのは Download Anything 独自のコードだけです。同梱の yt-dlp、Mediabunny、Pyodide と CPython、フォント、NASA の画像はそれぞれのライセンスと条件に従います。[NOTICE.md](../NOTICE.md) と [licenses](../licenses) をご覧ください。
