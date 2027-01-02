# Download Anything

<p align="center">
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license: MIT"></a>
  <a href="../CHANGELOG.md"><img src="https://img.shields.io/badge/version-2.16.0-informational" alt="version: 2.16.0"></a>
  <img src="https://img.shields.io/badge/platform-Chrome%20137%2B%20desktop-lightgrey" alt="platform: Chrome 137+ desktop">
  <img src="https://img.shields.io/badge/JavaScript-Manifest%20V3-F7DF1E" alt="JavaScript: Manifest V3">
  <a href="../README.md"><img src="https://img.shields.io/badge/lang-English-green" alt="lang: English"></a>
  <a href="README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-green" alt="lang: 日本語"></a>
  <a href="README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-green" alt="lang: 한국어"></a>
</p>

<img src="images/hero.webp" width="100%" alt="小黑貓看著照片、影片和音樂從瀏覽器視窗飛進資料夾">

## 看得到，就能下載。

看到想收藏的圖片、影片或音樂，**按右鍵，選「下載」**。不用找原始連結，也不用把網址貼到其他網站。

**[下載安裝檔（ZIP）](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip)** · [安裝](#安裝) · [右鍵下載](#右鍵下載) · [各分頁影片](#各分頁影片) · [YouTube 畫質](#youtube-畫質) · [下載中心](#下載中心) · [小貓](#小貓)

[![小黑貓帶路的 Download Anything 教學動畫，示範右鍵下載、各分頁影片、選擇畫質和下載中心](demo/tour.gif)](demo/tour.mp4)

點動畫可以看 [46 秒的高畫質版本](demo/tour.mp4)。

## 產品特點

- **按右鍵就存。** 一般網頁上的圖片、影片、音樂都可以。
- **所有分頁，一個面板。** 哪個分頁在播什麼，一看就知道，也能一次下載多個。
- **畫質自己選。** 畫面和聲音直接在 Chrome 裡合成一個 MP4。
- **自動分類。** 下載的檔案自動分成影片、圖片、音樂和其他，不用在一長串清單裡翻找。
- **檔案牆，一眼找到素材。** 切換到「檔案」，存過的內容以縮圖鋪滿整面，想要的那一個一眼就能認出來。
- **不用另外安裝。** 不需要 Windows 助手、Python 或 FFmpeg，檔案也不會上傳到轉檔網站。

[![批次下載八張圖片和四支影片，再到檔案牆一次看完](demo/batch.gif)](demo/batch.mp4)

整頁的圖片、各分頁的影片，各按一次就存好，再到檔案牆一起看。畫面素材：NASA。

適用於電腦版 Chrome 137 以上。部分網站會限制下載，請只儲存有權使用的內容。

## 安裝

1. **下載並解壓縮** [ZIP 檔](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip)，把 `download-anything-main` 資料夾移到打算長期保留的位置。
2. **開啟擴充功能頁面。** 在網址列輸入 `chrome://extensions/`，按 Enter。
3. **載入 Download Anything。** 開啟右上角的「開發人員模式」，按「載入未封裝項目」，選擇含有 `manifest.json` 的資料夾。
4. **確認安裝成功。** 看到 Download Anything 卡片，而且開關已開啟。

   ![Chrome 擴充功能頁面，Download Anything 已啟用](images/chrome-install.png)

5. **釘選並重新整理。** 點工具列的拼圖圖示，把 Download Anything 釘上去，再重新整理原本開著的網頁。

> **找不到 manifest.json？** 請先解壓縮，再往內開一層。安裝後請保留資料夾，Chrome 會從這裡載入 Download Anything。

<details>
<summary>如何更新？</summary>

把新版檔案覆蓋到原本載入的資料夾，前往 `chrome://extensions/`，按 Download Anything 卡片上的圓形箭頭，再重新整理網頁。如果改用新資料夾載入，請先停用舊版。

</details>

## 右鍵下載

對著圖片按右鍵，選 **「下載（.jpg）」**。影片和音訊也一樣。能判斷格式時，按鈕會顯示副檔名。

![在 NASA 的照片上按右鍵，出現 Download Anything 下載按鈕](images/right-click.png)

- **沒有出現下載按鈕？** 按 `Alt + Shift + S`，或點面板裡的「選擇器」。把滑鼠移到目標上，看到綠框後點一下。
- **想用 Chrome 原本的選單？** 按住 Shift 再按右鍵。按 Esc 可以關閉 Download Anything 選單。

## 各分頁影片

點工具列上的 **Download Anything**，從縮圖和標題找到影片，按右側的按鈕就能下載。點縮圖可以切到那個分頁。

![Download Anything 面板顯示影片、播放控制和下載按鈕](images/popup.png)

15 秒以內的影片常是廣告或預覽，會收在 **「可能是廣告」** 裡。找不到影片時，先播放幾秒再打開面板。休眠分頁、受限網頁和部分嵌入式播放器可能不會列出。

### 一次下載多個

1. 按右下方的 **「選取」**，勾選影片或按 **「全選」**。
2. 有 YouTube 或串流影片時，可以設定 **「畫質上限」**，再按 **「下載」**。
3. 下載期間請保持下載中心開啟。沒有完成的項目可以重試。

每一批會存進「下載」裡的新資料夾。如果其他擴充功能控制了下載位置，檔案會直接存在「下載」，Download Anything 會提示您。

### 音樂

先播放音樂，再打開面板下載。串流音樂存成 M4A，原本是 MP3 的保留 MP3。加密或有 DRM 保護的音樂不支援。

## YouTube 畫質

1. 開啟影片或 Shorts，從面板或按右鍵下載。
2. 核對片名，選擇畫質，按 **「下載 MP4」**。

   ![選擇 1080p，右側顯示預估檔案大小](images/b-quality.png)

3. 看到「MP4 已儲存」之前，請保持那個分頁開啟，可以先去用其他分頁。

<details>
<summary>限制與細節</summary>

- 1080p 以下優先使用 H.264，更高畫質使用 AV1，可用 Chrome 或 VLC 播放。過程不重新編碼。
- 下載時請預留約檔案兩倍大小的磁碟空間。
- 第一次查詢失敗時，會改用內建的 yt-dlp 再查一次，約需 10 秒。
- 需要登入、有年齡限制、兒童專屬、直播或加密的影片可能無法下載。

</details>

## 下載中心

從面板開啟 **「下載中心」**，可以查看進度、暫停、繼續或取消。連線中斷時，只要伺服器支援，按 **「繼續」** 就會從中斷的地方接著下載。

![下載中心列出縮圖、檔名、大小、格式和來源](images/center-2.9.0.png)

### 快速找到檔案

- **依類型分類。** 左側選單可以切換全部、影片、圖片、音樂、其他。
- **檔案牆。** 按右上角的 **「檔案」**，用整面縮圖瀏覽。拖動拉桿把縮圖縮小，一次能看到更多。
- **搜尋。** 在上方輸入檔名的一部分。

![檔案牆：整面縮圖](images/wall.png)

### 檔案操作

每個檔案都有按鈕，可以開啟、顯示所在資料夾、開啟來源網頁或刪除。**刪除無法復原**：檔案會直接從電腦移除，不會進資源回收筒。**「全部刪除」** 會刪除目前分類和搜尋結果裡的所有檔案。

清單來自 Chrome 最近 200 筆下載中由 Download Anything 儲存的檔案。已移走或刪除的檔案不會列出。

## 小貓

一隻小黑貓會陪您逛網頁。牠住在下載中心，也會在一般網頁的底部散步。

![小貓走來走去、爬繩子、吃小魚、打瞌睡](images/cat.png)

- **自己過生活。** 牠會走動、坐下、打瞌睡，也會爬上畫面兩側的繩子，再滑下來。
- **餵小魚。** 點一下小貓，會掉下一條小魚，牠會走過去吃掉。
- **不擋畫面。** 截圖和錄影時牠會躲開。系統設定為減少動態效果時，牠會坐著不動。

下載中心左下方有兩個開關：

| 圖示 | 開關 | 作用 |
|---|---|---|
| 腳印 | 小寵物 | 顯示或隱藏小貓 |
| 地球 | 寵物常駐網頁 | 關閉後，小貓只留在下載中心 |

## 更多工具

按 `Alt + Shift + S`，或點面板裡的 **「選擇器」**。

| 想做什麼 | 怎麼操作 |
|---|---|
| 儲存整頁圖片 | 點 **「批次存圖」** |
| 儲存串流影片 | 先播放，對影片按右鍵選 **「下載（.mp4）」**，再選畫質 |
| 擷取部分畫面 | 拖曳框選範圍，再點 **「下載（.png）」** |
| 錄下接下來的片段 | 點 **「錄影」**，選擇區域並分享**目前分頁**。按 Esc 儲存 WebM |

<details>
<summary>串流、Blob 和錄影的限制</summary>

- **預覽片段。** 影片網站的縮圖常是幾秒的片段，請先進入影片頁面。
- **串流（HLS）。** 未加密的影片會存成 MP4，不重新編碼，總量上限 1 GiB。直播、加密和 DRM 串流不支援。少數格式會保留為 TS，可用 VLC 播放。
- **Blob。** 較大的檔案要準備幾秒，期間請保持網頁開啟。播放廣告時，Download Anything 會尋找較長的正片。
- **錄影。** 只包含開始之後的內容，聲音來自整個分頁。請保持分頁可見，適合短片。

</details>

## 支援的網站

| 網站 | 狀態 | 說明 |
|---|---|---|
| YouTube | ✅ | 可選畫質 |
| X | ✅ | 可選畫質 |
| Facebook、Instagram | ✅ | 公開影片，測試為 720p |
| Threads、TikTok | ✅ | 公開影片 |
| Twitch 剪輯 | ✅ | 存成 MP4 |
| XVideos、XNXX、xHamster | ✅ | 可選畫質 |
| Pornhub | ✅ | 儲存播放器目前的畫質 |
| Vimeo | 🟡 | 僅限未加密的影片 |
| Niconico | 🔴 | 測試的影片有加密 |

以上只代表測試過的影片，網站改版後結果可能不同。詳見 [網站相容性報告](site-compatibility.md) 和最新的 [驗證報告](verification-2.14.0.md)。

## 語言

介面支援繁體中文、简体中文、English、日本語、한국어，依 Chrome 的語言自動切換，其他語言顯示英文。

## 隱私

所有處理都在您的電腦上完成。Download Anything 沒有伺服器，也不會上傳任何內容。

<details>
<summary>各項權限的用途</summary>

- **網站存取**：顯示下載選單、尋找媒體。只有面板開啟時才會檢查各分頁。
- **下載**：儲存、暫停、繼續、開啟和刪除檔案。
- **Offscreen**：儲存只存在網頁裡的檔案。
- **網路規則**：只調整 Download Anything 自己的請求，例如標明串流屬於哪個網站。
- **儲存空間**：最多 200 筆下載的預覽小圖、來源網站和網頁網址，只存在您的電腦。無痕視窗的網頁網址不會保留。

</details>

## 給 AI agent 使用

在您電腦上執行的 agent 也能用同一套下載功能。在 Claude Code 輸入這兩行安裝，之後直接說想下載什麼就好：

```
/plugin marketplace add jaylooloomi/download-anything
/plugin install download-anything@download-anything
```

其他 agent 請讀 [SKILL.md](../skills/download-anything/SKILL.md)。您也可以自己執行指令：

```
node skills/download-anything/scripts/download-anything.mjs list "https://www.nasa.gov/"
node skills/download-anything/scripts/download-anything.mjs save "https://www.nasa.gov/" --quality 1080
node skills/download-anything/scripts/download-anything.mjs images "https://www.nasa.gov/"
```

`list` 列出頁面上的影片、音樂和圖片，`save` 下載其中一個並回報檔案位置，`images` 把整頁圖片存進新資料夾。三個指令都可以一次給多個網址。需要 Node.js 20 以上，會另外開一個未登入的 Chrome。X 等部分網站要加上 `--show`。

## 開發者資訊

| 位置 | 內容 |
|---|---|
| `manifest.json`、`_locales/` | 設定與五種語言 |
| `src/background/` | 背景程式與 Blob 儲存 |
| `src/content/` | 右鍵選單、選擇器、小貓 |
| `src/popup/`、`src/center/`、`src/youtube/` | 面板、下載中心、YouTube 頁面 |
| `src/shared/` | 共用程式與樣式 |
| `skills/download-anything/` | 給 AI agent 的 skill 與指令 |
| `tests/`、`tools/`、`docs/` | 測試、打包與動畫腳本、文件 |

資料夾可以直接載入使用。要從鎖定版本的套件建立 ZIP，請用 Python 3.11 和 Node.js 20 以上執行 `python tools/build.py`。測試為 `node tests/<名稱>.cjs` 和 `python tests/offline.py`，需要 FFmpeg，後者另需 Playwright。第三方授權見 [NOTICE.md](../NOTICE.md)，更新內容見 [CHANGELOG.md](../CHANGELOG.md)。

## 授權

Download Anything 自有的程式碼採用 [MIT 授權](../LICENSE)：可自由使用、修改、商用，只要附上作者與來源連結即可。

MIT 只適用 Download Anything 自有的程式碼。內附的 yt-dlp、Mediabunny、Pyodide 與 CPython、字型和 NASA 圖片維持各自的授權與條件，詳見 [NOTICE.md](../NOTICE.md) 和 [licenses](../licenses)。
