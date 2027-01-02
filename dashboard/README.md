# 題庫池儀表板

網址：https://zhouyihuaxue-wq.github.io/qbank/dashboard/ （noindex，不從 qbank 首頁連過去）

- `index.html`：靜態頁，讀同目錄 `data.json` 只顯示題庫統計與網站份數（2026-11-03 Eason 決定：公開頁不放待辦、校名、試算表連結、同步明細）。
- `data.json`：公開資料，只含 updated／banks／sites（name,url,count,updated）。
- 更新方式（2027-01-02 起）：`data.json` 由 03_JSON 與網站實際份數產生，不從控制板。題數以 `難度.json` 的逐題鍵計（題組小題分開計），尚未列入 `難度.json` 的卷直接數題目 JSON。`build_dashboard_data.py` 讀的是已停用的控制板，保留備查，不要再執行。
- 網頁版控制台（含內部資料、需登入）見 ../console/README.md。
