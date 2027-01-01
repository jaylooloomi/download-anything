# PointSave 2.0.1｜交給 Claude 的實機驗證清單

請在能正常播放 YouTube 的桌面版 Google Chrome 上，實際載入 PointSave，分別測試下列兩支影片。目標是從外掛選擇畫質，直接下載完整、有聲、可播放的 MP4。請先驗證原版，保留結果。這次只做驗證和問題定位，暫不改程式或推送 GitHub。

## 1. 固定測試版本

- [ ] 從 [GitHub 指定版本 ZIP](https://github.com/jaylooloomi/download-anything/archive/0dba902537c302aff2d770d0c63c86eff3062b65.zip) 下載，或在 [專案](https://github.com/jaylooloomi/download-anything) 使用 commit `0dba902537c302aff2d770d0c63c86eff3062b65`。核對 manifest.json 版本為 2.0.1，並確認 vendor 目錄存在。
- [ ] 使用桌面版 Chrome 137 以上，記錄作業系統、Chrome 完整版本與登入狀態。建議使用獨立測試設定檔，停用重複的舊版外掛。
- [ ] 開啟 `chrome://extensions/` → 開發人員模式 → 載入未封裝項目 → 選含 manifest.json 的資料夾。釘選 PointSave，確認沒有載入錯誤，重新整理影片頁面。
- [ ] 只用 Chrome 外掛完成下載。不得以桌面版 yt-dlp、外部下載站、代理服務、螢幕錄製或模擬回應替代。FFmpeg 和 ffprobe 可用於事後檢驗檔案。只測有權下載的內容，遇到存取限制或 DRM 時記錄並停止該項。

## 2. 既有結果與缺口

- Google Chrome for Testing 159.0.8154.112 已實際載入外掛並從面板下載本機 HTTP 測試 MP4。下載檔與原檔完全相同，H.264 與 AAC 可解碼，平均音量 −21.1 dB。
- 離線測試已用自製影片與模擬來源回應驗證 360p、720p 合併。這些結果只證明本機處理流程。
- **兩支指定影片都尚未驗證成功。** 前次雲端環境開啟 YouTube 時出現 `net::ERR_TUNNEL_CONNECTION_FAILED`，連線通道回傳 HTTP 403，播放器沒有載入。無法據此認定影片失效或 YouTube 拒絕該帳號。

## 3. 必測案例

| 案例 | 指定影片 | 首次操作 |
|---|---|---|
| A | 請見委託者提供的對應網址 | 在播放畫面按右鍵 → 下載（.mp4） |
| B | 請見委託者提供的對應網址 | 點工具列 PointSave → 對應影片右側「下載」 |

對 A、B 各做一次完整流程。

- [ ] 先在網站確認影片能正常播放且原本有聲音，記錄片名和完整片長。若連網頁都無法開啟，將該案列為「環境阻擋」，附錯誤訊息。不要以其他影片代替。
- [ ] 兩個分頁同時開啟，核對面板縮圖、片名和下載目標，避免下載到另一分頁或廣告。
- [ ] 依表中入口開啟畫質頁，記錄到出現選項的秒數、可選畫質、估計大小與錯誤。若直接列出畫質，無需等待 yt-dlp。若有「查詢其他畫質」，另測一次，確認查詢失敗後仍可選原有畫質。
- [ ] 優先選 720p，如未提供或超過 512 MiB，選上限內可用畫質並記錄理由。按「下載 MP4」，保持畫質分頁開啟。確認進度、儲存完成訊息和 Chrome 下載清單。
- [ ] 存檔後暫停網頁播放，單獨開啟下載檔，跳到開頭、中段和接近結尾處。核對內容、片長、實際畫質、聲音及影音同步。記錄檔名、位元組數、下載耗時與實際片長。
- [ ] 另用另一入口開啟同一支影片的畫質頁，確認影片身分相同。測試「取消」與「重試」，確認未把取消或未完成的檔案標為成功。

## 4. 檔案檢驗

將下方 file.mp4 換成實際路徑，兩支影片分別保存結果。檢驗工具無法安裝時，請說明缺少的檢查。

```sh
ffprobe -v error -show_entries format=format_name,duration,size:stream=index,codec_type,codec_name,width,height,channels,duration -of json "file.mp4"
ffmpeg -hide_banner -v error -xerror -i "file.mp4" -map 0:v:0 -map 0:a:0 -f null -
ffmpeg -hide_banner -i "file.mp4" -map 0:a:0 -af volumedetect -f null -
```

- [ ] 確認檔案為 MP4 容器，有視訊及音訊流，解析度符合所選畫質，片長與網站一致。片長相差超過 2 秒時，先查明差異再判定。
- [ ] 完整解碼命令退出碼為 0。記錄 mean_volume、max_volume，並實際聽到與原片相符的聲音。僅有音軌或副檔名不足以判定成功。
- [ ] 每支都附畫質頁與下載完成的截圖，以及檢驗輸出摘要。不要上傳影片本體、Cookie、權杖、含簽名的媒體網址、完整 HAR 或個人路徑。

## 5. 失敗時的定位順序

| 卡住位置 | 優先檢查 |
|---|---|
| 網頁無法播放 | Chrome 網路錯誤、影片可用性、登入或地區限制。先區分環境問題和外掛問題 |
| 右鍵沒反應或選錯影片 | direct.js、picker.js、youtube-id.js、popup.js、worker.js。核對畫質頁網址末尾的影片 ID |
| 1/4 檢查影片頁面 | youtube.js 的 pageFormats、來源分頁是否還在、原頁面和目標影片 ID 是否一致 |
| 2/4 或 3/4 啟動元件 | extract.js、extract.py、vendor 內的 Pyodide、yt-dlp.zip，檢查資源載入或 CSP 錯誤 |
| 4/4 查詢失敗或沒有畫質 | 區分網路錯誤、無公開直連、缺少可配對音軌、超過大小上限。第 4 步逾時為 45 秒，前面各步為 60 秒 |
| 選到畫質後失敗 | youtube.js 的 read、merge 和 mux.js。記錄 HTTP 狀態、片段完整性、記憶體或 FFmpeg 錯誤 |
| 顯示完成但檔案異常 | Chrome 下載清單、實際檔案大小、ffprobe、完整解碼與播放結果 |

畫質頁按 F12 查看 Console、Network。外掛背景錯誤從 chrome://extensions/ 的 PointSave 服務工作處查看。僅提供遮蔽敏感資訊後的錯誤摘要。必要時可用 node tests/startup.cjs 和 python tests/offline.py 輔助定位，但不得計入實機驗收。

## 6. 請按此格式回報

- 測試環境、外掛版本、commit、是否登入
- A、B 各自判定「通過／失敗／環境阻擋／未測」
- 每支影片的入口、可選與選定畫質、原片及下載片長、檔案大小、影音編碼、完整解碼結果、音量與實際聽感
- 截圖、重現步驟、最後成功步驟、第一個錯誤，以及尚待確認的原因
- 若需修正，列出建議修改的檔案、理由和回歸測試項目

**兩支指定影片均經外掛下載，且各自通過完整播放和有聲檢查，才能回報整體通過。** 若只有一支成功，請分開列出，不要推論其餘影片也能成功。
