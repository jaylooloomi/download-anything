# PointSave 2.14.0 驗證報告

測試日期：2027-01-02，Windows 11 的 Google Chrome 正式版，未登入。

## 真實網站

Facebook、Instagram、Threads、TikTok、X 的公開影片都能用右鍵和面板下載，檔案完整、有聲音。數字與限制見 [網站相容性報告](site-compatibility.md)。

Threads 同一頁的三支影片、TikTok 和 Instagram 各一支，也用批次下載完成。Threads 批次的檔名以修正後的版本重測，正確使用標題。Instagram 的檔名使用貼文內容。多次開啟 Instagram 後會出現註冊視窗，關閉後可以照常下載。

## 本機頁面

| 情境 | 結果 |
|---|---|
| 同一頁有兩支資料流影片 | 各自對到自己的檔案 |
| 播放器換成另一支影片 | 對到新影片，不會存到上一支 |
| 頁面沒有提供檔案位址 | 維持原本的錄影選項 |
| 攝影機畫面 | 不會誤認為影片檔 |
| 回歸：Blob、HLS、音樂、錄影、截圖、廣告收合、批次存圖、批次下載、來源連結、右鍵選單 | 通過 |

自動測試 `blob`、`convert`、`hls`、`locales`、`remux`、`startup` 全部通過。

## 沒有驗證

- 登入後的頁面，以及在 TikTok、Instagram 網站上連續滑到下一支影片（自動化環境無法切換）。
- 這一版沒有連線重測 YouTube、Twitch、Vimeo 和成人網站。

## 已知限制

- 如果另外裝了會改下載檔名的擴充功能，Chrome 會忽略 PointSave 給的名稱，Facebook、Instagram、Threads 的影片會保留網站原本的長檔名。
