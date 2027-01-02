# Download Anything 2.16.0 驗證報告

測試日期：2027-01-02，Windows 11 的 Google Chrome 正式版，未登入。擴充功能的下載功能與 2.15.0 相同。

| 情境 | 結果 |
|---|---|
| `tests/skill.cjs`，20 項，真實 Chrome 與本機頁面 | 全部通過 |
| `images`：延遲載入的圖片、最小尺寸、重複檔名、沒有圖片的頁面 | 通過，檔案與原始檔相同 |
| 多個網址：其中一個失敗、時間用完 | 已完成的檔案保留，其餘逐一回報原因 |
| NASA 官網首頁，`images --min 300` | 存下 47 張，沒有失敗 |
| 一次下載 TikTok、Instagram、NASA 官網三支影片 | 全部可以播放 |
| Claude Code 2.1.138 從本機資料夾加入 marketplace 並安裝 | 成功，安裝後的指令可以執行 |

沒有驗證：agent 指令用於 YouTube 和 Facebook、macOS 與 Linux。
