# PointSave 2.13.0 驗證報告

2027-01-02，Windows 11 Pro 10.0.26200，Google Chrome 159.0.8154.113，未封裝載入、全新設定檔、未登入。網站下載結果見 [網站相容性報告](site-compatibility.md)。

## 自動測試

| 測試 | 結果 |
|---|---|
| `tests/hls.cjs` 影音分離串流（fMP4、TS、純 AAC）、加密拒絕、正片與廣告判斷 | 通過 |
| `tests/convert.cjs` HLS 轉 MP4 | 通過 |
| `tests/remux.cjs` YouTube 影音合併 | 通過 |
| `tests/startup.cjs` 畫質查詢 | 通過 |
| `tests/locales.cjs` 五種語言共 194 則訊息 | 通過 |
| `tests/offline.py` | 通過 |

## Chrome 回歸測試（本機頁面）

- 右鍵下載 MP4、Blob 影片、PNG、Blob 圖片：成功，大小與來源一致。
- HLS：TS、75 段長片、fMP4 存成 MP4；AC-3 保留 TS；暫存檔都已清除。
- 影音分離串流三種格式：都存成有聲音的 MP4。
- 影片送出 `resize` 時選單保持開啟，視窗改變大小時才關閉。
- 批次下載影片與音樂、「可能是廣告」收合、來源網頁連結：正常。

## 已知問題

- 同一網頁短時間內連續儲存 Blob 影片，第二次可能等待約一分鐘後失敗。2.12.0 也會停在同一步，原因尚未確認。2.13.1 已修正，見 [2.13.1 驗證報告](verification-2.13.1.md)。

## 沒有驗證

- 下載中心的暫停、繼續和取消，錄影，批次存圖，框選截圖。
- xHamster 正片播放期間的下載、YouTube 長影片、MPEG-DASH。
- 點工具列圖示開啟面板後的網站下載；網站測試把同一個面板頁面開在分頁裡。
