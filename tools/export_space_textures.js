// 1-4 (UFO ATTACK) 用の宇宙版の敵を、背景透過の PNG テクスチャとして書き出す。
//   node tools/export_space_textures.js
// 出力先: assets/space_enemies/
//   <name>_<frame>.png      … 原寸 (16x16 / ボスは 88x72)
//   <name>_<frame>_x8.png   … 8 倍 (ニアレストネイバー拡大)
//   sheet_x4.png            … 全キャラ一覧 (4 倍)
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  const root = path.resolve(__dirname, "..");
  const out = path.join(root, "assets", "space_enemies");
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("file://" + path.join(root, "index.html"));
  await page.waitForFunction(() => window.PopoShooter && window.PopoShooter.textures);
  const files = await page.evaluate(() => {
    const t = window.PopoShooter.textures();
    const names = { gumi: "gumi_astro", kara: "kara_saucer", toge: "toge_meteor", pata: "pata_jet" };
    const list = [];
    for (const k of Object.keys(names)) t.enemies[k].forEach((f, i) => list.push([`${names[k]}_${i + 1}`, f.r]));
    t.boss.forEach((c, i) => list.push([`king_meteo_${i + 1}`, c]));
    const scaled = (c, s) => {
      const o = document.createElement("canvas");
      o.width = c.width * s; o.height = c.height * s;
      const g = o.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(c, 0, 0, o.width, o.height);
      return o;
    };
    const res = {};
    for (const [n, c] of list) {
      res[`${n}.png`] = c.toDataURL();
      res[`${n}_x8.png`] = scaled(c, 8).toDataURL();
    }
    // 一覧シート (透過)
    const S = 4, pad = 8;
    const small = list.filter(([n]) => !n.startsWith("king"));
    const boss = list.filter(([n]) => n.startsWith("king"));
    const sheet = document.createElement("canvas");
    sheet.width = Math.max(small.length * (16 * S + pad), boss.length * (88 * S + pad)) + pad;
    sheet.height = 16 * S + 72 * S + pad * 3;
    const g = sheet.getContext("2d");
    g.imageSmoothingEnabled = false;
    small.forEach(([, c], i) => g.drawImage(c, pad + i * (16 * S + pad), pad, 16 * S, 16 * S));
    boss.forEach(([, c], i) => g.drawImage(c, pad + i * (88 * S + pad), pad * 2 + 16 * S, 88 * S, 72 * S));
    res["sheet_x4.png"] = sheet.toDataURL();
    return res;
  });
  for (const [name, url] of Object.entries(files)) {
    fs.writeFileSync(path.join(out, name), Buffer.from(url.split(",")[1], "base64"));
  }
  await browser.close();
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log(`wrote ${Object.keys(files).length} files to ${path.relative(root, out)}/`);
})();
