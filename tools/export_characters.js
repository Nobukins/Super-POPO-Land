// 登場キャラクター一覧 (名前つき) を assets/characters.png に書き出す。
//   node tools/export_characters.js
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on("pageerror", e => errs.push(String(e.stack)));
  await p.goto("file://" + path.join(ROOT, "index.html")); await p.waitForTimeout(300);
  const url = await p.evaluate(async () => {
    await document.fonts.load('16px "IPAGothic"');
    const A = PopoArt;
    const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; fn && fn(g); return c; };
    const N = A.buildEnemies(), SW = A.buildEnemies("swamp"), LV = A.buildEnemies("lava"), SP = A.buildSpaceEnemies();
    const set4 = (E, names) => [["gumi", names[0]], ["kara", names[1]], ["toge", names[2]], ["pata", names[3]]].map(([k, n]) => [E[k][0].r, n, 4]);
    const kingHot = A.meteorFrames("hot")[0].l, kingCool = A.meteorFrames("cool")[0].l;
    const withCrown = (img) => mk(48, 56, (g) => { g.drawImage(img, 0, 8, 48, 48); g.drawImage(A.crown(1), 7, 2); });
    const mecha = A.ringedBoss(A.mechaMeteorFrames(), 96, "#4ad8ff", "#e0fbff")[0];
    const mechaC = mk(mecha.width, mecha.height + 16, (g) => { g.drawImage(mecha, 0, 16); g.drawImage(A.crown(2), mecha.ox + 14, 10); });
    const sections = [
      ["主人公", [[A.popoFrame("idle"), "ポポ", 3], [A.popoFrame("right1"), "ダッシュ", 3], [A.popoFrame("jump"), "ジャンプ", 3], [A.popoFrame("crouch"), "しゃがみ", 3]]],
      ["アイテム", [[A.berry(), "ポポベリー", 4], [A.stars()[0], "スター", 4]]],
      ["1-1〜1-3 ふつうの敵", [[N.gumi[0].r, "グミ", 4], [N.kara[0].r, "カラ", 4], [N.shell.l, "カラのこうら", 4], [N.toge[0].r, "トゲ", 4], [N.pata[0].r, "パタ", 4]]],
      ["1-4 毒沼", set4(SW, ["ドクグミ", "コケカラ", "ドクトゲ", "カパタ"])],
      ["1-5 溶岩城", set4(LV, ["マグマグミ", "ヨウガンカラ", "ホノオトゲ", "ヒパタ"])],
      ["1-6 宇宙", set4(SP, ["グミ・アストロ", "カラ・ソーサー", "トゲ・メテオ", "パタ・ジェット"])],
      ["ボス", [[withCrown(kingHot), "キングメテオ", 2], [withCrown(kingCool), "（冷えた状態）", 2], [mechaC, "メカキングメテオ", 2]]],
    ];
    const W = 1100, pad = 24, cellGap = 28;
    // layout pass
    let y = 90; const placed = [];
    for (const [title, items] of sections) {
      y += 34;
      let x = pad + 10, rowH = 0;
      for (const [img, name, s] of items) {
        const w = img.width * s, h = img.height * s;
        const cw = Math.max(w, 120);
        if (x + cw > W - pad) { x = pad + 10; y += rowH + 40; rowH = 0; }
        placed.push({ img, name, x: x + (cw - w) / 2, y, w, h, cx: x + cw / 2 });
        x += cw + cellGap; rowH = Math.max(rowH, h);
      }
      placed.push({ title, ty: y - 34 + 2 });
      y += rowH + 56;
    }
    const H = y + 10;
    return mk(W, H, (g) => {
      g.fillStyle = "#1a1430"; g.fillRect(0, 0, W, H);
      g.font = 'bold 34px "IPAGothic"'; g.fillStyle = "#ff69b4"; g.textAlign = "center";
      g.fillText("スーパーポポランド キャラクター大集合", W / 2, 56);
      for (const it of placed) {
        if (it.title) {
          g.textAlign = "left"; g.font = 'bold 20px "IPAGothic"'; g.fillStyle = "#ffd23a";
          g.fillText(it.title, pad, it.ty + 20);
          g.fillStyle = "#3a3060"; g.fillRect(pad, it.ty + 28, W - pad * 2, 2);
          continue;
        }
        g.drawImage(it.img, it.x, it.y, it.w, it.h);
        g.textAlign = "center"; g.font = '16px "IPAGothic"'; g.fillStyle = "#ffffff";
        g.fillText(it.name, it.cx, it.y + it.h + 22);
      }
    }).toDataURL();
  });
  require("fs").writeFileSync(path.join(ROOT, "assets", "characters.png"), Buffer.from(url.split(",")[1], "base64"));
  if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
  console.log("wrote assets/characters.png");
  await b.close();
})();
