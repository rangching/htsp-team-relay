# 四個人，一根接力棒

健康台灣深耕計畫的四種職務（社區專員、資訊工程師、執行祕書、採購專員）怎麼把一件事交清楚。個人自學整理，非營新醫院官方網站。

- 網站：https://rangching.github.io/htsp-team-relay/
- 接力順序、交接物、案例與天數都是虛構的教學示意，非院方實際流程。
- 學習進度與交接卡只存在使用者自己的瀏覽器（localStorage），不會上傳。請勿輸入病人資料。

| 檔案 | 內容 |
|---|---|
| `index.html`、`site.css` | 版面與路由 |
| `content.js` | 6 個單元的文字、練習、測驗與出處 |
| `relay.js` | 示範模型：6 段工作、6 次交接、3 種掉棒，關係圖與模擬器共用 |
| `map.js` | 首頁互動關係圖 |
| `card.js` | 可填寫、可列印的交接卡 |
| `labs/`、`labs.js` | 接力模擬器 |
| `videos.js` | 影片連結 |

本機預覽：`python3 -m http.server 8298`

原創文字與程式以 CC BY-NC-SA 4.0 授權；`vendor/katex/` 依 MIT 授權。
