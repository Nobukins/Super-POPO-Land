// 全ステージの横長マップ画像 (1 ステージ = 1 枚の横スクロール全景) を書き出す。
//   node tools/export_stage_maps.js
// 出力先: assets/stage_maps/
//   stage_1-1.png 〜 stage_1-6.png … 各ステージの全景 (等倍。高さ 224px)
//   all_stages.png                  … 全ステージを縦に並べた一覧 (ステージ名つき)
// ゲーム本体は変えずに、読み込み時に game.js へ書き出し用のフックを差し込んで描画している。
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  const root = path.resolve(__dirname, "..");
  const out = path.join(root, "assets", "stage_maps");
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/js/game.js*", async (route) => {
    let body = fs.readFileSync(path.join(root, "js", "game.js"), "utf8");
    body = body.replace("window.PopoGame = { game,",
      "window.PopoGame = { _map: { backgrounds, drawWorld, setCam: (x) => { L.cam = x; } }, game,");
    await route.fulfill({ contentType: "text/javascript", body });
  });
  await page.goto("file://" + path.join(root, "index.html"));
  await page.waitForFunction(() => window.PopoGame && window.PopoGame._map);
  const result = await page.evaluate(async () => {
    const G = window.PopoGame;
    const M = G._map;
    const A = window.PopoArt;
    const cv = document.getElementById("game");
    const W = cv.width, H = cv.height;
    G.game.paused = true; // ゲームループを止めておく
    const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return [c, g]; };
    const maps = [];
    for (let i = 0; i < 6; i++) {
      G.newGame();
      G.game.levelIndex = i;
      G.game.checkpoint = null;
      G.loadLevel(i, false);
      G.game.paused = true;
      const L = G.level;
      if (L.kind === "shooter") {
        // UFO ステージは画面 1 枚。WAVE 1 の隊列とボス戦を横に並べる
        const [c, g] = mk(W * 2 + 8, H);
        g.fillStyle = "#000"; g.fillRect(0, 0, c.width, H);
        const run = (sec) => { for (let k = 0; k < sec * 60; k++) window.PopoShooter.update(1 / 60, "play"); };
        run(2.6);
        M.drawWorld();
        g.drawImage(cv, 0, 0);
        G.game.checkpoint = 2;
        G.loadLevel(i, true);
        G.game.paused = true;
        run(6);
        const S = window.PopoShooter.state;
        S.bombs.length = 0;
        M.drawWorld();
        g.drawImage(cv, W + 8, 0);
        maps.push({ name: L.name, title: L.title, c });
        continue;
      }
      const worldW = L.cols * 16;
      // 背景の視差スクロールを止めて、つなぎ目が出ないようにする
      const bg = M.backgrounds[L.theme];
      if (bg) bg.layers.forEach((l) => { l._par = l.par; l.par = 1; });
      for (const e of L.enemies) e.active = true;
      const [c, g] = mk(worldW, H);
      for (let x = 0; x < worldW; x += W) {
        const cam = Math.min(x, worldW - W);
        M.setCam(cam);
        M.drawWorld();
        g.drawImage(cv, 0, 0, W, H, cam, 0, W, H);
      }
      if (bg) bg.layers.forEach((l) => { l.par = l._par; });
      if (L.arena) {
        // ボス部屋にキングメテオを描いておく
        const img = A.meteorFrames("hot")[0].l;
        const bx = (L.arena.x0 + 12) * 16, by = 12 * 16 - 40;
        g.drawImage(img, bx - 3, by - 6, 48, 48);
        g.drawImage(A.crown(1), bx + 4, by - 12);
      }
      maps.push({ name: L.name, title: L.title, c });
    }
    await document.fonts.load('bold 28px "IPAGothic"');
    const JP = { "1-1": "ポポの丘", "1-2": "クリスタル洞窟", "1-3": "くものうえ", "1-4": "毒沼", "1-5": "溶岩城", "1-6": "UFO アタック" };
    const files = {};
    for (const m of maps) files[`stage_${m.name}.png`] = m.c.toDataURL();
    // 一覧
    const pad = 16, head = 44;
    const allW = Math.max(...maps.map((m) => m.c.width)) + pad * 2;
    const allH = maps.reduce((a, m) => a + head + m.c.height + pad, pad + 60);
    const [s, g] = mk(allW, allH);
    g.fillStyle = "#1a1430"; g.fillRect(0, 0, allW, allH);
    g.font = 'bold 34px "IPAGothic"'; g.fillStyle = "#ff69b4"; g.textBaseline = "middle";
    g.fillText("スーパーポポランド 全ステージマップ", pad, 38);
    let y = 60 + pad;
    for (const m of maps) {
      g.font = 'bold 26px "IPAGothic"'; g.fillStyle = "#ffd23a";
      g.fillText(`${m.name}  ${m.title}  (${JP[m.name]})`, pad, y + head / 2);
      y += head;
      g.fillStyle = "#000"; g.fillRect(pad - 2, y - 2, m.c.width + 4, m.c.height + 4);
      g.drawImage(m.c, pad, y);
      y += m.c.height + pad;
    }
    files["all_stages.png"] = s.toDataURL();
    return files;
  });
  for (const [name, url] of Object.entries(result)) fs.writeFileSync(path.join(out, name), Buffer.from(url.split(",")[1], "base64"));
  await browser.close();
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log(`wrote ${Object.keys(result).length} files to ${path.relative(root, out)}/`);
})();
