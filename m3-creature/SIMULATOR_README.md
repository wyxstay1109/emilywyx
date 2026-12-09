# 白蜃蠕蛇動態模擬器 (VS Code 模組化專案版)

> 說明：原本桌面的 `白蜃蠕蛇動態模擬器.html` 已由早期的 `p5.js` 2D 版升級為 **Three.js 3D + Rust WebAssembly**（已無使用 `p5.js`）。本資料夾將該模擬器拆分為適合在 **VS Code** 開發與除錯的模組化結構，並徹底重寫了生物 3D 幾何建模，消除原本一段一段分塊切割的感覺。

## 專案結構
- `index.html` — 主頁面與互動控制面板
- `css/style.css` — 介面樣式
- `js/state.js` — 全域生態與運動狀態
- `js/wasm-bridge.js` — Rust WebAssembly 微分生長與運動學模組
- `js/textures.js` — 微血管與石膏甲程序化紋理
- `js/environment.js` — 鹽漠地形、地層剖面、綠藻席、暴雨與微粒
- `js/wyrm-anatomy.js` — **連續脊椎曲線 + 無扭轉平行傳輸框架**（消除分塊接縫）
- `js/wyrm.js` — `Wyrm3D` 連續無縫肉體、儲水囊、螺旋石膏甲與進食動態
- `js/main.js` — 場景初始化、鏡頭視角、UI 事件與動畫循環
- `lib/` — `three.min.js`、`OrbitControls.js`

## 如何在 VS Code 開啟與執行
1. 在 VS Code 選擇「開啟資料夾」→ 選取 `白蜃蠕蛇動態模擬器_VSCode`。
2. 推薦安裝擴充功能 **Live Server**（`.vscode/extensions.json` 已列入建議），對 `index.html` 按右鍵選 **Open with Live Server**；或直接按 `F5` 使用內建 Chrome 啟動設定（`.vscode/launch.json`）。
3. 亦可直接雙擊 `index.html` 以瀏覽器開啟。
