// 敵キャラを背景透過の PNG テクスチャとして書き出す。
//   node tools/export_enemy_textures.js
// 出力先: assets/enemy_textures/<テーマ>/
//   <name>_<frame>.png     … 原寸
//   <name>_<frame>_x8.png  … 8 倍 (ニアレストネイバー拡大。ボスは 4 倍)
//   ../sheet_x4.png        … 全キャラ一覧 (4 倍)
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  const root = path.resolve(__dirname, "..");
  const out = path.join(root, "assets", "enemy_textures");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("file://" + path.join(root, "index.html"));
  await page.waitForFunction(() => window.PopoArt && window.PopoArt.ringedBoss);
  const files = await page.evaluate(() => {
    const A = window.PopoArt;
    const groups = [
      ["swamp", A.buildEnemies("swamp"), { gumi: "doku_gumi", kara: "koke_kara", toge: "doku_toge", pata: "ka_pata" }],
      ["lava", A.buildEnemies("lava"), { gumi: "magma_gumi", kara: "yogan_kara", toge: "honoo_toge", pata: "hi_pata" }],
      ["space", A.buildSpaceEnemies(), { gumi: "gumi_astro", kara: "kara_saucer", toge: "toge_meteor", pata: "pata_jet" }],
    ];
    const list = []; // [dir, name, canvas, scale]
    for (const [dir, set, names] of groups) {
      for (const k of Object.keys(names)) set[k].forEach((f, i) => list.push([dir, `${names[k]}_${i + 1}`, f.r, 8]));
    }
    const canvas = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; fn(g); return c; };
    // キングメテオ (1-5): 48x48 + 王冠。燃えている / 冷えている
    for (const kind of ["hot", "cool"]) {
      A.meteorFrames(kind).forEach((f, i) => {
        list.push(["boss", `king_meteo_${kind}_${i + 1}`, canvas(48, 56, (g) => {
          g.drawImage(f.l, 0, 8, 48, 48);
          g.drawImage(A.crown(1), 7, 2);
        }), 4]);
      });
    }
    // メカキングメテオ (1-6)
    A.ringedBoss(A.mechaMeteorFrames(), 96, "#4ad8ff", "#e0fbff").forEach((c, i) => {
      list.push(["boss", `mecha_king_meteo_${i + 1}`, canvas(c.width, c.height + 16, (g) => {
        g.drawImage(c, 0, 16);
        g.drawImage(A.crown(2), c.ox + 14, 10);
      }), 4]);
    });
    const scaled = (c, s) => canvas(c.width * s, c.height * s, (g) => g.drawImage(c, 0, 0, c.width * s, c.height * s));
    const res = {};
    for (const [dir, n, c, s] of list) {
      res[`${dir}/${n}.png`] = c.toDataURL();
      res[`${dir}/${n}_x${s}.png`] = scaled(c, s).toDataURL();
    }
    // 一覧シート: 1 行目〜3 行目が雑魚 (毒沼 / 溶岩 / 宇宙), 4 行目がボス
    const S = 4, pad = 8;
    const rowsOf = ["swamp", "lava", "space"].map((d) => list.filter((x) => x[0] === d));
    const bosses = list.filter((x) => x[0] === "boss" && /_1$/.test(x[1]));
    const bw = bosses.reduce((a, x) => a + x[2].width * 2 + pad, pad);
    const sheet = canvas(Math.max(8 * (16 * S + pad) + pad, bw), 3 * (16 * S + pad) + pad + 140 * 2 + pad, (g) => {
      rowsOf.forEach((row, r) => row.forEach((x, i) => g.drawImage(x[2], pad + i * (16 * S + pad), pad + r * (16 * S + pad), 16 * S, 16 * S)));
      let bx = pad;
      const by = pad + 3 * (16 * S + pad);
      for (const x of bosses) { g.drawImage(x[2], bx, by, x[2].width * 2, x[2].height * 2); bx += x[2].width * 2 + pad; }
    });
    res["sheet_x4.png"] = sheet.toDataURL();
    return res;
  });
  for (const [name, url] of Object.entries(files)) {
    const f = path.join(out, name);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64"));
  }
  await browser.close();
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log(`wrote ${Object.keys(files).length} files to ${path.relative(root, out)}/`);
})();
