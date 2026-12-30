# 題庫池儀表板

網址：https://zhouyihuaxue-wq.github.io/qbank/dashboard/ （noindex，不從 qbank 首頁連過去）

- `index.html`：靜態頁，讀同目錄 `data.json` 只顯示題庫統計與網站份數（2026-11-03 Eason 決定：公開頁不放待辦、校名、試算表連結、同步明細）。
- `data.json`：公開資料，只含 updated／banks／sites（name,url,count,updated）。
- 已停止更新（2026-12-30）：資料原本由控制板試算表產生，控制板停用後 `data.json` 不再重產，頁面標示「已停止更新」。`build_dashboard_data.py` 保留備查，不要再執行。
- 網頁版控制台（含內部資料、需登入）見 ../console/README.md。
