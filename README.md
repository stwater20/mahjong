# [台灣麻將算台](https://mahjong.sectools.tw/)

點選手牌，自動拆牌並列出每一台怎麼來。沒胡之前能看聽哪幾張、各值幾台，也能練習算台、記四家輸贏。

[台數說明與各家規則](guide.html)

- `shape.js`：牌的編號、拆牌、聽牌。
- `engine.js`：台數規則、選項、付款與記帳。瀏覽器與 Node 共用，沒有相依套件。
- `tiles.js`：牌面圖案。
- `app.js`：畫面、分享連結與本機儲存。

台灣麻將沒有全國統一的台數。預設值取多數來源採用的數字，接近各半的項目做成選項，來源列在說明頁。

`tests/cases.json` 有 77 手查證過的牌，其中 51 手取自公開來源，並用該來源自己的規則核對台數。說明頁的台數表、範例牌和付款金額由 `tests/guide.test.cjs` 對照引擎，改規則時兩邊要一起改。

手牌、規則和帳目只存在訪客的瀏覽器。分享連結只有牌面和胡牌情況。

## 測試

```sh
node --test tests/*.test.cjs
python3 -m http.server 8080 --bind 127.0.0.1
PW_CHANNEL=chrome node tests/journey.cjs
```

第三行需要先安裝 Playwright。GitHub Actions 驗證後發布靜態檔案。

程式碼以 [MIT License](LICENSE) 釋出。`assets/work-sans.woff2` 字型依 SIL Open Font License 使用，授權檔在 `assets/work-license.txt`，不在 MIT 範圍內。
