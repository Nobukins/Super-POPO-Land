// ドット絵アセット: タイル・敵・アイテム・背景・フォントをすべてコードで 8bit 風に生成する
(() => {
  "use strict";

  const TILE = 16;
  const OUTLINE = "#18141c";

  // タイル番号
  const T = {
    EMPTY: 0, GROUND: 1, BRICK: 2, QCOIN: 3, QPOWER: 4, QSTAR: 5, USED: 6, HARD: 7,
    PIPE_TL: 8, PIPE_TR: 9, PIPE_L: 10, PIPE_R: 11, CLOUD: 12, SPIKE: 13, LAVA: 14,
    MULTI: 15, COIN: 16,
  };
  const SOLID = new Set([T.GROUND, T.BRICK, T.QCOIN, T.QPOWER, T.QSTAR, T.USED, T.HARD,
    T.PIPE_TL, T.PIPE_TR, T.PIPE_L, T.PIPE_R, T.MULTI]);

  // ---------------------------------------------------------------- helpers
  function canvasOf(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function paint(w, h, fn) {
    const c = canvasOf(w, h);
    const g = c.getContext("2d");
    const p = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const r = (x, y, rw, rh, col) => { g.fillStyle = col; g.fillRect(x, y, rw, rh); };
    fn(g, p, r);
    return c;
  }

  // 文字列のドット絵 → canvas (行の長さが足りなくても '.' 扱いで安全に描く)
  function fromRows(rows, palette, w = 16, h = 16) {
    return paint(w, h, (g, p) => {
      for (let y = 0; y < Math.min(h, rows.length); y++) {
        for (let x = 0; x < w; x++) {
          const col = palette[rows[y][x]];
          if (col) p(x, y, col);
        }
      }
    });
  }

  function flipped(c) {
    const f = canvasOf(c.width, c.height);
    const g = f.getContext("2d");
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    return f;
  }

  const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

  // ---------------------------------------------------------------- themes
  const THEMES = {
    grass: {
      bands: ["#5cb8ff", "#72c4ff", "#8ad0ff", "#a4dcff", "#bfe8ff"],
      ground: "#c8743a", groundDark: "#8a4a22", groundLight: "#e8a060",
      top: "#5ad04a", topDark: "#2f9a2f", topLight: "#a6f07a",
      brick: "#d0603a", brickDark: "#5a2a14", brickLight: "#f4a070",
      hard: "#c09a70", hardDark: "#6a5038", hardLight: "#ecd2a8",
      pipe: "#c8884a", pipeDark: "#6a3e1a", pipeLight: "#f0c890",
      lift: "#f0a040", liftDark: "#8a4a10",
    },
    cave: {
      bands: ["#0c0818", "#120c22", "#18102c", "#1e1436", "#241a40"],
      ground: "#5a5a8a", groundDark: "#363660", groundLight: "#8a8ab8",
      top: "#9a7ae0", topDark: "#5a40a0", topLight: "#d8c0ff",
      brick: "#4a6ab0", brickDark: "#1a2a50", brickLight: "#8aaae8",
      hard: "#6a6a7a", hardDark: "#34343e", hardLight: "#a8a8b8",
      pipe: "#3ab0b0", pipeDark: "#146060", pipeLight: "#a0f0f0",
      lift: "#d0b060", liftDark: "#6a5020",
    },
    sky: {
      bands: ["#78c8ff", "#90d4ff", "#a8deff", "#c0e8ff", "#d8f2ff"],
      ground: "#f0d8a8", groundDark: "#c0a070", groundLight: "#fff0d0",
      top: "#7ae0a0", topDark: "#3aa86a", topLight: "#c8ffd8",
      brick: "#e88aa8", brickDark: "#8a3a58", brickLight: "#ffc8da",
      hard: "#c8c8e0", hardDark: "#7a7a9a", hardLight: "#f4f4ff",
      pipe: "#5ac8f0", pipeDark: "#1a6a9a", pipeLight: "#c0f0ff",
      lift: "#ffffff", liftDark: "#8aa8d0",
    },
    castle: {
      bands: ["#100408", "#1a060c", "#240a10", "#2e0e14", "#3a1218"],
      ground: "#7a7a8a", groundDark: "#3e3e4a", groundLight: "#a8a8b8",
      top: "#9a9aaa", topDark: "#4a4a5a", topLight: "#d0d0e0",
      brick: "#8a3a3a", brickDark: "#3a1010", brickLight: "#c86a5a",
      hard: "#5a5a6a", hardDark: "#2a2a34", hardLight: "#9a9aaa",
      pipe: "#7a5ac0", pipeDark: "#3a2070", pipeLight: "#c8b0ff",
      lift: "#c0c0c8", liftDark: "#5a5a68",
    },
    swamp: {
      bands: ["#2a2440", "#31304a", "#363e4c", "#3a4a4a", "#3e5446"],
      ground: "#5a4a3a", groundDark: "#3a2e24", groundLight: "#7a6a50",
      top: "#4a7a3a", topDark: "#2a4a22", topLight: "#8ab05a",
      brick: "#5a6a4a", brickDark: "#26301e", brickLight: "#8a9a6a",
      hard: "#6a6458", hardDark: "#36322a", hardLight: "#a09a88",
      pipe: "#7a5aa0", pipeDark: "#3a2a5a", pipeLight: "#c8a8f0",
      lift: "#8a6a4a", liftDark: "#4a3420",
      // 毒の沼 (溶岩タイルの色違い)
      liquid: { base: "#3a8a2a", spot: "#b070e0", fill: "#6ad040", crest: "#d0ff8a" },
    },
    space: {
      bands: ["#05030f", "#080520", "#0c072a", "#120a36", "#180e40"],
      ground: "#5a5a8a", groundDark: "#363660", groundLight: "#8a8ab8",
      top: "#9a7ae0", topDark: "#5a40a0", topLight: "#d8c0ff",
      brick: "#5a4a9a", brickDark: "#1a1440", brickLight: "#9a8ad8",
      hard: "#6a6a7a", hardDark: "#34343e", hardLight: "#a8a8b8",
      pipe: "#3ab0b0", pipeDark: "#146060", pipeLight: "#a0f0f0",
      lift: "#c0c0c8", liftDark: "#5a5a68",
    },
  };

  // ---------------------------------------------------------------- tiles
  function groundTile(th, top) {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 16, th.ground);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const h = hash(x, y);
          if (h % 17 === 0) p(x, y, th.groundDark);
          else if (h % 29 === 0) p(x, y, th.groundLight);
        }
      }
      // 石のつなぎ目
      r(0, 15, 16, 1, th.groundDark);
      r(7, 8, 1, 7, th.groundDark);
      r(0, 7, 16, 1, th.groundDark);
      r(15, 0, 1, 7, th.groundDark);
      r(1, 8, 5, 1, th.groundLight);
      r(8, 8, 6, 1, th.groundLight);
      if (top) {
        r(0, 0, 16, 5, th.top);
        r(0, 0, 16, 1, th.topLight);
        for (let x = 0; x < 16; x++) {
          const d = 5 + ((x * 5) % 3 === 0 ? 1 : 0) + (x % 7 === 3 ? 1 : 0);
          r(x, 5, 1, d - 5, th.top);
          p(x, d, th.topDark);
        }
        p(3, 2, th.topLight); p(10, 1, th.topLight); p(13, 3, th.topDark); p(6, 3, th.topDark);
      }
    });
  }

  function brickTile(th, shine) {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 16, th.brick);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        r(0, y + 3, 16, 1, th.brickDark);
        const off = row % 2 === 0 ? 7 : 15;
        r(off, y, 1, 3, th.brickDark);
        r(row % 2 === 0 ? 0 : 8, y, row % 2 === 0 ? 7 : 7, 1, th.brickLight);
      }
      if (shine) { p(2, 1, "#fff"); p(3, 1, "#fff"); p(2, 2, "#fff"); }
    });
  }

  // ポポブロック: ポポの ひとつ目と アンテナの しるし。たたくと コインや アイテムが 出る
  // (1 = ふち, 2 = しろめ, 3 = くろめ)
  const EYEMARK = [
    "..1111..",
    ".122221.",
    "12233221",
    "12233221",
    ".122221.",
    "..1111..",
  ];

  function qTile(fill) {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 16, OUTLINE);
      r(1, 1, 14, 14, fill);
      r(2, 1, 12, 1, "#ffe0f0");
      r(1, 2, 1, 12, "#ffe0f0");
      r(2, 14, 12, 1, "#b0407a");
      r(14, 2, 1, 12, "#b0407a");
      // かどを まるく (ぷにっと した ポポブロック)
      [[1, 1], [14, 1], [1, 14], [14, 14]].forEach(([x, y]) => p(x, y, OUTLINE));
      // アンテナ 2 本
      p(5, 2, "#7a2a5a"); p(5, 3, "#7a2a5a"); p(4, 2, "#ffd23a");
      p(10, 2, "#7a2a5a"); p(10, 3, "#7a2a5a"); p(11, 2, "#ffd23a");
      EYEMARK.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const c = row[x] === "1" ? "#7a2a5a" : row[x] === "2" ? "#ffffff" : row[x] === "3" ? OUTLINE : null;
          if (c) p(4 + x, 5 + y, c);
        }
      });
      p(8, 7, "#ffffff"); // くろめの ひかり
    });
  }

  function usedTile() {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 16, OUTLINE);
      r(1, 1, 14, 14, "#a0703a");
      r(1, 1, 14, 1, "#c8945a");
      r(2, 14, 13, 1, "#6a4420");
      [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => p(x, y, "#4a2a10"));
    });
  }

  function hardTile(th) {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 16, th.hardDark);
      r(0, 0, 15, 15, th.hardLight);
      r(1, 1, 14, 14, th.hard);
      r(3, 3, 10, 10, th.hardLight);
      r(4, 4, 9, 9, th.hardDark);
      r(4, 4, 8, 8, th.hard);
    });
  }

  function pipeTile(th, kind) {
    return paint(TILE, TILE, (g, p, r) => {
      const lip = kind === "TL" || kind === "TR";
      const left = kind === "TL" || kind === "L";
      const x0 = lip ? 0 : left ? 2 : 0;
      const x1 = lip ? 16 : left ? 16 : 14;
      r(x0, 0, x1 - x0, 16, th.pipe);
      if (left) {
        r(x0, 0, 1, 16, OUTLINE);
        r(x0 + 2, 0, 2, 16, th.pipeLight);
        r(x0 + 5, 0, 1, 16, th.pipeLight);
      } else {
        r(x1 - 1, 0, 1, 16, OUTLINE);
        r(x1 - 5, 0, 4, 16, th.pipeDark);
        r(0, 0, 2, 16, th.pipe);
      }
      if (lip) {
        r(0, 0, 16, 1, OUTLINE);
        r(0, 15, 16, 1, OUTLINE);
        // ふちに まるい もよう (木の つつの きりくち)
        r(left ? 4 : 2, 6, 10, 1, th.pipeDark);
        r(left ? 4 : 2, 9, 10, 1, th.pipeDark);
      } else {
        // わっかの すじ (つつを しばる ひも)
        r(x0, 5, x1 - x0, 2, th.pipeDark);
        r(x0, 7, x1 - x0, 1, th.pipeLight);
      }
    });
  }

  // 乗れる雲 (背景の雲と見分けやすいように濃い縁取り付き)
  function cloudTile() {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 10, "#3a5a9a");
      r(0, 1, 16, 8, "#ffffff");
      r(0, 6, 16, 3, "#c8dcff");
      r(0, 8, 16, 1, "#8aaee8");
      p(3, 2, "#eaf4ff"); p(4, 2, "#eaf4ff"); p(11, 3, "#eaf4ff");
      g.clearRect(5, 9, 6, 1);
      p(5, 9, "#3a5a9a"); p(10, 9, "#3a5a9a");
    });
  }

  function spikeTile() {
    return paint(TILE, TILE, (g, p, r) => {
      for (let s = 0; s < 2; s++) {
        const bx = s * 8;
        for (let y = 0; y < 8; y++) {
          const half = Math.floor((y + 1) / 2);
          r(bx + 4 - half, 8 + y, half * 2, 1, y === 7 ? "#5a5a6a" : "#c8c8d8");
          p(bx + 4 - half, 8 + y, OUTLINE);
          p(bx + 3 + half, 8 + y, OUTLINE);
        }
        p(bx + 3, 8, "#ffffff");
      }
      r(0, 15, 16, 1, OUTLINE);
    });
  }

  const LAVA_COLORS = { base: "#d02a10", spot: "#ff7a20", fill: "#ff9a30", crest: "#ffe070" };
  function lavaTile(frame, top, col = LAVA_COLORS) {
    return paint(TILE, TILE, (g, p, r) => {
      r(0, 0, 16, 16, col.base);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if ((hash(x + frame * 5, y) % 11) === 0) p(x, y, col.spot);
        }
      }
      if (top) {
        r(0, 0, 16, 4, "rgba(0,0,0,0)");
        g.clearRect(0, 0, 16, 4);
        for (let x = 0; x < 16; x++) {
          const wave = Math.round(1.5 + 1.5 * Math.sin((x + frame * 4) * Math.PI / 4));
          r(x, wave, 1, 4 - wave, col.fill);
          p(x, wave, col.crest);
        }
      }
    });
  }

  function coinTile(frame) {
    const rx = [5, 3, 1, 3][frame];
    return paint(TILE, TILE, (g, p) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const dx = (x + 0.5 - 8) / (rx + 0.6);
          const dy = (y + 0.5 - 8) / 7;
          const d = dx * dx + dy * dy;
          if (d <= 1) {
            const edge = ((x + 0.5 - 8) / (rx - 0.4)) ** 2 + ((y + 0.5 - 8) / 6) ** 2 > 1;
            p(x, y, edge ? "#8a5a00" : "#ffd23a");
          }
        }
      }
      if (rx >= 3) {
        p(8 - rx + 2, 5, "#fff6c0"); p(8 - rx + 2, 6, "#fff6c0");
        for (let y = 5; y <= 10; y++) p(8, y, "#d8a010");
      }
    });
  }

  function liftCanvas(th, w) {
    return paint(w, 8, (g, p, r) => {
      r(0, 0, w, 8, OUTLINE);
      r(1, 1, w - 2, 6, th.lift);
      r(1, 1, w - 2, 1, "#ffffff");
      r(1, 6, w - 2, 1, th.liftDark);
      for (let x = 4; x < w - 2; x += 8) p(x, 3, th.liftDark);
    });
  }

  function buildTileset(themeName) {
    const th = THEMES[themeName];
    return {
      theme: th,
      groundTop: groundTile(th, true),
      ground: groundTile(th, false),
      brick: brickTile(th, false),
      q: [qTile("#ff7ab8"), qTile("#ff9cca"), qTile("#f064a8")],
      used: usedTile(),
      hard: hardTile(th),
      pipe: { TL: pipeTile(th, "TL"), TR: pipeTile(th, "TR"), L: pipeTile(th, "L"), R: pipeTile(th, "R") },
      cloud: cloudTile(),
      spike: spikeTile(),
      lava: [0, 1, 2, 3].map((f) => lavaTile(f, false, th.liquid)),
      lavaTop: [0, 1, 2, 3].map((f) => lavaTile(f, true, th.liquid)),
      coin: [0, 1, 2, 1].map(coinTile),
      lift: (w) => liftCanvas(th, w),
    };
  }

  // ---------------------------------------------------------------- backgrounds
  function hillsLayer(th) {
    return paint(512, 120, (g, p, r) => {
      const hills = [[90, 120, 70, "#3fae50"], [260, 120, 50, "#4cbc5c"], [420, 120, 80, "#3fae50"]];
      for (const [cx, cy, rad, col] of hills) {
        for (let y = 0; y < 120; y++) {
          for (let x = -rad; x <= rad; x++) {
            const xx = (cx + x + 512) % 512;
            const d = Math.hypot(x, (y - cy) * 1.3);
            if (d <= rad) p(xx, y, d > rad - 2 ? "#1f6a2c" : col);
          }
        }
        // 模様
        for (let k = 0; k < 4; k++) {
          const xx = (cx - 20 + k * 13 + 512) % 512;
          r(xx, cy - rad * 0.55 + (k % 2) * 10, 3, 6, "#2a8a3a");
        }
      }
    });
  }

  function cloudsLayer(color, shade, count, seed, h = 80) {
    return paint(512, h, (g, p, r) => {
      for (let i = 0; i < count; i++) {
        const cx = (hash(i, seed) * 7) % 512;
        const cy = 14 + (hash(seed, i) % (h - 34));
        const puffs = [[0, 6, 10], [12, 0, 12], [26, 4, 10], [36, 8, 7]];
        for (const [ox, oy, rad] of puffs) {
          for (let y = -rad; y <= rad; y++) {
            for (let x = -rad; x <= rad; x++) {
              if (x * x + y * y <= rad * rad) {
                const px = (cx + ox + x + 512) % 512;
                const py = cy + oy + y;
                if (py >= 0 && py < h) p(px, py, y > rad * 0.45 ? shade : color);
              }
            }
          }
        }
      }
    });
  }

  function caveLayer() {
    return paint(512, 224, (g, p, r) => {
      for (let x = 0; x < 512; x += 16) {
        const len = 10 + (hash(x, 3) % 50);
        for (let y = 0; y < len; y++) {
          const w = Math.max(1, Math.round(8 * (1 - y / len)));
          r(x + 8 - w, y, w * 2, 1, "#241c3c");
        }
        const hgt = 8 + (hash(x, 9) % 40);
        for (let y = 0; y < hgt; y++) {
          const w = Math.max(1, Math.round(9 * (y / hgt)));
          r(x + 8 - w, 224 - hgt + y, w * 2, 1, "#20182e");
        }
      }
      for (let i = 0; i < 40; i++) {
        const x = (hash(i, 77) * 13) % 512;
        const y = 40 + (hash(77, i) % 140);
        const col = i % 3 === 0 ? "#ff8ad0" : i % 3 === 1 ? "#8ae0ff" : "#c8a0ff";
        p(x, y, col); p(x + 1, y, col); p(x, y + 1, col);
        if (i % 4 === 0) { p(x, y - 1, col); p(x - 1, y, col); }
      }
    });
  }

  function castleLayer() {
    return paint(512, 224, (g, p, r) => {
      for (let y = 0; y < 224; y += 8) {
        for (let x = (y / 8) % 2 ? 0 : 8; x < 512; x += 16) {
          r(x, y, 15, 7, "#2a0e14");
        }
      }
      for (let i = 0; i < 6; i++) {
        const x = 30 + i * 85;
        r(x, 60, 18, 30, "#120408");
        r(x + 2, 62, 14, 26, "#ff7a30");
        r(x + 4, 64, 4, 10, "#ffd070");
        r(x + 8, 62, 2, 26, "#120408");
        r(x + 2, 74, 14, 2, "#120408");
      }
    });
  }

  // 毒沼: 枯れ木のシルエットとホタル
  function swampLayer() {
    return paint(512, 224, (g, p, r) => {
      for (let i = 0; i < 7; i++) {
        const x = 20 + i * 74 + (hash(i, 5) % 20);
        const top = 70 + (hash(i, 8) % 50);
        const col = i % 2 ? "#1c2418" : "#222c1e";
        r(x, top, 6, 224 - top, col);
        // 枝
        for (let k = 0; k < 3; k++) {
          const by = top + 10 + k * 18;
          const dir = (k + i) % 2 ? 1 : -1;
          for (let j = 0; j < 14; j++) r(dir > 0 ? x + 6 + j : x - j - 1, by - Math.floor(j / 2), 1, 2, col);
        }
        // 垂れ下がるコケ
        for (let j = 0; j < 4; j++) r(x - 4 + j * 4, top + 4, 1, 8 + (hash(i, j) % 10), "#3a5a2a");
      }
      for (let i = 0; i < 30; i++) {
        const x = (hash(i, 31) * 11) % 512;
        const y = 60 + (hash(31, i) % 120);
        p(x, y, "#d0ff6a");
        if (i % 3 === 0) { p(x + 1, y, "#8ac040"); p(x, y + 1, "#8ac040"); }
      }
    });
  }

  // 溶岩城: 奥を流れ落ちる溶岩の滝
  function lavaFallLayer() {
    return paint(512, 224, (g, p, r) => {
      for (let i = 0; i < 4; i++) {
        const x = 50 + i * 128;
        for (let y = 0; y < 224; y++) {
          const wob = Math.round(Math.sin(y / 9 + i) * 1.5);
          r(x + wob - 1, y, 12, 1, "#5a1206");
          r(x + wob, y, 10, 1, y % 7 < 2 ? "#ff9a30" : "#d8401a");
          if (hash(i, y) % 9 === 0) p(x + wob + 3, y, "#ffe070");
        }
      }
    });
  }

  function islandsLayer() {
    return paint(512, 120, (g, p, r) => {
      const isl = [[60, 70, 40], [230, 50, 28], [380, 80, 50]];
      for (const [cx, cy, w] of isl) {
        r(cx - w, cy, w * 2, 4, "#8ad0a0");
        for (let y = 4; y < 22; y++) {
          const hw = Math.round(w * (1 - y / 22));
          r(cx - hw, cy + y, hw * 2, 1, "#b8c8e8");
        }
      }
    });
  }

  function buildBackground(themeName) {
    const th = THEMES[themeName];
    const layers = [];
    if (themeName === "grass") {
      layers.push({ c: cloudsLayer("#ffffff", "#d8ecff", 6, 1), par: 0.15, y: 8 });
      layers.push({ c: hillsLayer(th), par: 0.35, y: 104 });
    } else if (themeName === "cave") {
      layers.push({ c: caveLayer(), par: 0.3, y: 0 });
    } else if (themeName === "sky") {
      layers.push({ c: islandsLayer(), par: 0.1, y: 60 });
      layers.push({ c: cloudsLayer("#ffffff", "#e0f0ff", 7, 5, 100), par: 0.25, y: 100 });
      layers.push({ c: cloudsLayer("#f4faff", "#d0e6ff", 4, 9), par: 0.45, y: 10 });
    } else if (themeName === "castle") {
      layers.push({ c: castleLayer(), par: 0.4, y: 0 });
      layers.push({ c: lavaFallLayer(), par: 0.25, y: 0 });
    } else if (themeName === "swamp") {
      layers.push({ c: cloudsLayer("#4a5a58", "#3e4c4a", 5, 3, 70), par: 0.1, y: 6 });
      layers.push({ c: swampLayer(), par: 0.35, y: 0 });
    }
    return { bands: th.bands, layers };
  }

  // ---------------------------------------------------------------- enemies & items
  const ENEMY_ROWS = {
    gumiA: [
      "................",
      "................",
      "......1111......",
      "....11222211....",
      "...1233222221...",
      "..123222222221..",
      "..122442244221..",
      ".12224522452221.",
      ".12224522452221.",
      ".12222222222221.",
      ".12222111122221.",
      ".12222222222221.",
      "..122222222221..",
      "..112222222211..",
      "...11......11...",
      "................",
    ],
    gumiB: [
      "................",
      "................",
      "................",
      "......1111......",
      "....11222211....",
      "...1233222221...",
      "..123222222221..",
      ".12224422442221.",
      ".12224522452221.",
      ".12222222222221.",
      ".12222111122221.",
      ".12222222222221.",
      "..122222222221..",
      "..121111111121..",
      ".11..........11.",
      "................",
    ],
    gumiFlat: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "....11111111....",
      "..112222222211..",
      ".12244222244221.",
      ".12222222222221.",
      "..111111111111..",
    ],
    karaA: [
      "................",
      "................",
      "................",
      "........11111...",
      ".......1222221..",
      "......122333221.",
      "..11..123222321.",
      ".1441.123232321.",
      ".1561.123222321.",
      ".1441.122333221.",
      ".14411122222221.",
      ".14444411111111.",
      "..1444444444441.",
      "..1111111111111.",
      "...11..11..11...",
      "................",
    ],
    karaB: [
      "................",
      "................",
      "................",
      "........11111...",
      ".......1222221..",
      "......122333221.",
      "..11..123222321.",
      ".1441.123232321.",
      ".1561.123222321.",
      ".1441.122333221.",
      ".14411122222221.",
      ".14444411111111.",
      "..1444444444441.",
      "..1111111111111.",
      "..11..11..11....",
      "................",
    ],
    shell: [
      "................",
      "................",
      "................",
      "....1111111.....",
      "...122222221....",
      "..12223332221...",
      "..12232223221...",
      "..12232323221...",
      "..12232223221...",
      "..12223332221...",
      "..12222222221...",
      "...122222221....",
      "..11111111111...",
      "................",
      "................",
      "................",
    ],
    togeA: [
      "................",
      "....3..3..3.....",
      "...313313313....",
      "..31222222221...",
      ".3122222222221..",
      "31224422222221..",
      ".1224522222221.3",
      ".12222222222213.",
      "312222222222221.",
      ".1222222222221.3",
      "..122222222221..",
      "...1111111111...",
      "...16611..1661..",
      "...1111...1111..",
      "................",
      "................",
    ],
    togeB: [
      "................",
      "....3..3..3.....",
      "...313313313....",
      "..31222222221...",
      ".3122222222221..",
      "31224422222221..",
      ".1224522222221.3",
      ".12222222222213.",
      "312222222222221.",
      ".1222222222221.3",
      "..122222222221..",
      "...1111111111...",
      "..16611..16611..",
      "..1111....1111..",
      "................",
      "................",
    ],
    pataA: [
      "................",
      "11............11",
      "131..........131",
      "1331..1111..1331",
      ".13311222211331.",
      ".13332222223331.",
      "..133244224331..",
      "..113245224311..",
      "....12222221....",
      "....12211221....",
      ".....122221.....",
      "......1111......",
      "................",
      "................",
      "................",
      "................",
    ],
    pataB: [
      "................",
      "................",
      "................",
      "......1111......",
      ".....122221.....",
      "....12222221....",
      "...1244224421...",
      "..112452245211..",
      ".13312222221331.",
      "1333112112113331",
      "1331..1221..1331",
      "131....11....131",
      "11............11",
      "................",
      "................",
      "................",
    ],
  };

  const ENEMY_PAL = {
    gumi: { 1: OUTLINE, 2: "#2fc0a8", 3: "#a8fff0", 4: "#ffffff", 5: OUTLINE },
    kara: { 1: OUTLINE, 2: "#f0902a", 3: "#a85010", 4: "#ffe08a", 5: "#ffffff", 6: OUTLINE },
    toge: { 1: OUTLINE, 2: "#e8403a", 3: "#f4f4f4", 4: "#ffffff", 5: OUTLINE, 6: "#ffb040" },
    pata: { 1: OUTLINE, 2: "#5a3a8a", 3: "#8a6ac8", 4: "#ffe040", 5: OUTLINE },
  };

  // ステージのテーマごとの敵のアレンジ (色替え + ちょっとした飾り)
  //  swamp (毒沼): ドクグミ / コケカラ / ドクトゲ / カパタ
  //  lava  (溶岩城): マグマグミ / ヨウガンカラ / ホノオトゲ / ヒパタ
  const setPx = (rows, x, y, ch, onlyOn) => {
    if (y < 0 || y >= rows.length) return;
    const row = rows[y];
    if (onlyOn !== undefined && !onlyOn.includes(row[x])) return;
    rows[y] = row.slice(0, x) + ch + row.slice(x + 1);
  };
  const topRow = (rows) => rows.findIndex((r) => r.includes("1"));
  const ENEMY_VARIANTS = {
    swamp: {
      pal: {
        gumi: { 2: "#9a4ad0", 3: "#d8a8ff", 7: "#8aff4a" },
        kara: { 2: "#5a8a3a", 3: "#2e5a1e", 4: "#d8c8a8", 7: "#e84a8a", 8: "#fff0f6" },
        toge: { 2: "#6a2a9a", 3: "#9aff4a", 6: "#8aff4a" },
        pata: { 2: "#2e5a3a", 3: "#7ac86a", 4: "#ff4a4a" },
      },
      deco(kind, rows) {
        if (kind === "gumi") {
          // 毒の斑点
          for (const [x, y] of [[4, 9], [11, 10], [9, 12], [5, 12], [10, 5]]) setPx(rows, x, y, "7", "2");
        } else if (kind === "kara") {
          // 殻の上に毒キノコ
          const t = topRow(rows);
          setPx(rows, 10, t - 3, "1");
          for (const x of [9, 11]) setPx(rows, x, t - 2, "1");
          setPx(rows, 10, t - 2, "7");
          for (const x of [8, 12]) setPx(rows, x, t - 1, "1");
          for (const x of [9, 10, 11]) setPx(rows, x, t - 1, x === 10 ? "8" : "7");
        }
        return rows;
      },
    },
    lava: {
      pal: {
        gumi: { 2: "#e8501a", 3: "#ffd040", 7: "#ff9a20", 8: "#ffe880" },
        kara: { 2: "#3a3040", 3: "#ff6a20", 4: "#ffb070" },
        toge: { 2: "#ff6a1a", 3: "#ffe050", 6: "#8a2a10" },
        pata: { 2: "#a0201a", 3: "#ff8a2a", 4: "#ffe040" },
      },
      deco(kind, rows) {
        if (kind === "gumi") {
          // 頭の上でメラメラ燃える炎
          const t = topRow(rows);
          for (const x of [6, 7, 8, 9]) setPx(rows, x, t - 1, x === 7 || x === 8 ? "8" : "7");
          for (const x of [7, 9]) setPx(rows, x, t - 2, "7");
          setPx(rows, 8, t - 3, "7");
        }
        return rows;
      },
    },
  };

  function buildEnemies(variant) {
    const v = ENEMY_VARIANTS[variant];
    const make = (kind, rowsName) => {
      let rows = ENEMY_ROWS[rowsName].slice();
      const pal = { ...ENEMY_PAL[kind], ...(v ? v.pal[kind] : {}) };
      if (v && !/Flat|shell/.test(rowsName)) rows = v.deco(kind, rows);
      const c = fromRows(rows, pal);
      return { l: c, r: flipped(c) };
    };
    return {
      gumi: [make("gumi", "gumiA"), make("gumi", "gumiB")],
      gumiFlat: make("gumi", "gumiFlat"),
      kara: [make("kara", "karaA"), make("kara", "karaB")],
      shell: make("kara", "shell"),
      toge: [make("toge", "togeA"), make("toge", "togeB")],
      pata: [make("pata", "pataA"), make("pata", "pataB")],
    };
  }

  // ---------------------------------------------------------------- 宇宙版の敵
  // 1-4 専用の「宇宙バージョン」。通常ステージの敵を宇宙仕様にアレンジ。
  //  gumi → グミ・アストロ (ガラスのヘルメットをかぶった宇宙ゼリー)
  //  kara → カラ・ソーサー (殻が小さな UFO になったカタツムリ)
  //  toge → トゲ・メテオ  (炎の尾を引くトゲトゲ隕石)
  //  pata → パタ・ジェット (ジェット噴射で飛ぶメカコウモリ)
  const SPACE_ROWS = {
    gumiA: [
      "....gggggggg....",
      "...g7666666g....",
      "..g7666666666g..",
      ".g766622226666g.",
      ".g666233322266g.",
      ".g666322222226g.",
      ".g662452245226g.",
      ".g662452245226g.",
      ".g662222222226g.",
      ".g662221122226g.",
      "..g6222222226g..",
      "..199999999991..",
      "..189898989891..",
      "...1111111111...",
      "...121.121.121..",
      "....1...1...1...",
    ],
    pataA: [
      ".......88.......",
      ".......11.......",
      "1....113311....1",
      "21..13333331..12",
      "3211333333331123",
      "3221144444411223",
      "3222145445412223",
      "1322133333312231",
      ".13212222221231.",
      "..11.122221.11..",
      ".....122221.....",
      "......1661......",
      "......6776......",
      ".......77.......",
      ".......66.......",
      "................",
    ],
    pataB: [
      ".......88.......",
      ".......11.......",
      ".....113311.....",
      "....13333331....",
      "...1333333331...",
      "...1144444411...",
      ".12214544541221.",
      "1322133333312231",
      "3222122222212223",
      "3221.122221.1223",
      "321..122221..123",
      "31....1661....13",
      "1.....6776.....1",
      "......6..6......",
      "................",
      "................",
    ],
    karaA: [
      "................",
      "................",
      ".........1111...",
      "11.11...145441..",
      "151151.14544441.",
      ".1..1..14444441.",
      ".1..111111111111",
      "1881122222222221",
      "1888126272627261",
      "1888133333333331",
      "188881111111111.",
      "188888888888881.",
      ".1111111111111..",
      "......6..6..6...",
      "................",
      "................",
    ],
    togeA: [
      "................",
      "....8...8.......",
      "...81111111..6..",
      "...122233221.76.",
      ".812333322221776",
      ".122552255221776",
      "8122152215221766",
      ".122222222221766",
      ".124111142221766",
      "8122242222421.6.",
      "..1222244221....",
      "..8122222221....",
      "....1111111.....",
      "....8...8.......",
      "................",
      "................",
    ],
  };
  // 2 コマ目を 1 コマ目から作る (光の点滅・炎のゆらぎ)
  const swapChars = (rows, a, b) => rows.map((r) => r.replace(/./g, (c) => (c === a ? b : c === b ? a : c)));
  SPACE_ROWS.gumiB = SPACE_ROWS.gumiA.slice(0, 12).concat([
    "..198989898981..",
    "...1111111111...",
    "..121.121.121...",
    "...1...1...1....",
  ]);
  SPACE_ROWS.karaB = swapChars(SPACE_ROWS.karaA, "6", "7").map((r, i) =>
    i === 12 ? ".11111111111111." : i === 13 ? "....6..6..6....." : r);
  SPACE_ROWS.togeB = swapChars(SPACE_ROWS.togeA, "6", "7").map((r, i) => {
    // 側面のトゲを少しずらしてゴロゴロ転がっている感じに
    if (i === 6 || i === 9) return "." + r.slice(1);
    if (i === 5) return "8" + r.slice(1);
    if (i === 10) return ".8" + r.slice(2);
    return r;
  });
  const SPACE_PAL = {
    gumi: { 1: OUTLINE, 2: "#7ae05a", 3: "#d0ffa0", 4: "#ffffff", 5: OUTLINE, 6: "rgba(150,220,255,0.28)",
      7: "#f0fcff", 8: "#ff4ad0", 9: "#8890b0", g: "#8ad8ff" },
    kara: { 1: OUTLINE, 2: "#c8d0e8", 3: "#6a7090", 4: "#7af0ff", 5: "#ffffff", 6: "#ffe040", 7: "#ff4a6a", 8: "#ffc890" },
    toge: { 1: OUTLINE, 2: "#8a4a3a", 3: "#c87a4a", 4: "#5a2a22", 5: "#ffffff", 6: "#ff8a2a", 7: "#ffe85a", 8: "#f4f4f4" },
    pata: { 1: OUTLINE, 2: "#4a5678", 3: "#a8b8d8", 4: "#ff3a4a", 5: "#ffd0d0", 6: "#ff9a2a", 7: "#ffe85a", 8: "#5aff9a" },
  };

  function buildSpaceEnemies(over = {}) {
    const make = (rows, pal) => {
      const c = fromRows(rows, pal);
      return { l: c, r: flipped(c) };
    };
    const out = {};
    for (const k of ["gumi", "kara", "toge", "pata"]) {
      const pal = { ...SPACE_PAL[k], ...(over[k] || {}) };
      out[k] = [make(SPACE_ROWS[k + "A"], pal), make(SPACE_ROWS[k + "B"], pal)];
    }
    return out;
  }

  // 土星の輪つきのボス絵。frames = 本体 2 コマ, size = 本体の表示サイズ
  //  キングメテオ: size 64 → 88x72 / メカキングメテオ: size 96
  function ringedBoss(frames, size, ringCol = "#ffd23a", ringLit = "#fff6c0") {
    const pad = Math.round(size / 4);
    const w = size + pad * 2 - 8;
    const h = size + 8;
    const cx = w / 2 - 1, cy = Math.round(size * 0.65), rx = w / 2 - 3, ry = Math.round(size / 7);
    const bx = Math.round(cx - size * 0.41); // 隕石の芯が輪の中心に来る位置
    return frames.map((img, f) => Object.assign(paint(w, h, (g, p, r) => {
      g.imageSmoothingEnabled = false;
      const ring = (front) => {
        for (const pass of [0, 1]) {
          for (let a = 0; a < Math.PI * 2; a += 0.015) {
            const s = Math.sin(a);
            if (front ? s < 0 : s >= 0) continue;
            const x = Math.round(cx + Math.cos(a) * rx);
            const y = Math.round(cy - s * ry);
            if (pass === 0) r(x - 1, y - 1, 4, 4, OUTLINE);
            else r(x, y, 2, 2, Math.floor((a * 180) / Math.PI / 12 + f) % 4 === 0 ? ringLit : ringCol);
          }
        }
      };
      ring(false);
      g.drawImage(img.l || img, bx, 4, size, size);
      ring(true);
    }), { ox: bx, oy: 4 }));
  }

  function crown(s = 1) {
    return paint(28 * s, 14 * s, (g, p, R) => {
      const r = (x, y, w, h, c) => R(x * s, y * s, w * s, h * s, c);
      r(2, 6, 24, 8, OUTLINE);
      r(3, 7, 22, 6, "#ffd23a");
      for (const x of [2, 12, 22]) {
        r(x, 0, 4, 7, OUTLINE);
        r(x + 1, 1, 2, 6, "#ffd23a");
      }
      r(6, 9, 3, 2, "#ff4a6a"); r(13, 9, 3, 2, "#6af0ff"); r(20, 9, 3, 2, "#9aff6a");
      r(3, 7, 22, 1, "#fff2b0");
    });
  }

  // キングメテオの色違い
  const METEOR_PAL = {
    // 地面に落ちて冷えた状態 (このときだけ踏める)
    cool: { toge: { 2: "#5a5a66", 3: "#8a8a96", 4: "#34343e", 6: null, 7: null, 8: "#c8c8d0" } },
  };
  // メカキングメテオ (1-6 のボス): 半分が岩、半分が機械のサイボーグ隕石。32x32 / 左向き
  //  左半分 = 岩 (怒った目) / 右半分 = 金属装甲 (赤いサイボーグアイ・リベット・アンテナ)
  //  後ろは青いジェット噴射、トゲは鋼のボルト
  function mechaMeteorFrames() {
    const cx = 14, cy = 16, R = 11;
    return [0, 1].map((f) => {
      const c = paint(32, 32, (g, p, r) => {
        const inside = (x, y, rr = R) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= rr;
        const seam = (y) => 15 + ((y >> 1) % 2); // 岩と金属のつなぎ目 (ギザギザ)
        // トゲ: 岩側は白い岩トゲ、金属側は鋼のボルト
        const spikes = [[-90, 0], [-135, 0], [-180, 0], [135, 0], [90, 0], [-45, 1], [45, 1], [0, 1]];
        for (const [deg, metal] of spikes) {
          const a = (deg * Math.PI) / 180;
          for (let k = 0; k < 4; k++) {
            const x = Math.round(cx + Math.cos(a) * (R + k) - 0.5);
            const y = Math.round(cy + Math.sin(a) * (R + k) - 0.5);
            const w = k < 2 ? 2 : 1;
            r(x - 1, y - 1, w + 2, w + 2, OUTLINE);
          }
          for (let k = 0; k < 4; k++) {
            const x = Math.round(cx + Math.cos(a) * (R + k) - 0.5);
            const y = Math.round(cy + Math.sin(a) * (R + k) - 0.5);
            r(x, y, k < 2 ? 2 : 1, k < 2 ? 2 : 1, metal ? (k === 3 ? "#ffffff" : "#b8c4d8") : "#f4f0e8");
          }
        }
        // 本体
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            if (!inside(x, y, R + 1)) continue;
            if (!inside(x, y)) { p(x, y, OUTLINE); continue; }
            const metal = x >= seam(y);
            if (metal) {
              const hl = y < cy - 4 && x < cx + 6;
              p(x, y, hl ? "#c8d2e6" : "#8a94b0");
              if ((x - 15) % 6 === 0 || (y - 5) % 7 === 0) p(x, y, "#5a647e"); // 装甲の継ぎ目
            } else {
              const h = (x * 7 + y * 13) % 11;
              p(x, y, y < cy - 5 && x > 6 ? "#a86a4a" : h === 0 ? "#5a2e22" : "#7a4632");
            }
          }
        }
        // 継ぎ目のステッチ
        for (let y = cy - R + 1; y < cy + R; y++) if (inside(seam(y), y)) p(seam(y), y, OUTLINE);
        for (let y = cy - R + 2; y < cy + R - 1; y += 3) if (inside(seam(y) - 1, y)) p(seam(y) - 1, y, "#c8c8d0");
        // ジェット噴射 (右側の 2 本のノズル)
        for (const ny of [10, 19]) {
          const len = f ? 7 : 5;
          r(25, ny - 1, len + 2, 5, OUTLINE);
          r(26, ny, len, 3, "#4ab0ff");
          r(26, ny + 1, len - 2, 1, "#e0f8ff");
          r(22, ny - 1, 5, 5, OUTLINE);
          r(23, ny, 3, 3, "#6a7490");
          r(23, ny, 3, 1, "#a8b4cc");
        }
        // クレーター
        for (const [x, y] of [[6, 20], [9, 8], [5, 13]]) { r(x, y, 2, 2, "#4a2418"); p(x, y, "#2e1410"); }
        // リベット
        for (const [x, y] of [[18, 7], [23, 9], [24, 23], [18, 26], [22, 16]]) { p(x, y, "#e8eef8"); p(x + 1, y + 1, "#3a4258"); }
        // 怒った岩の目 (左)
        r(7, 11, 6, 6, OUTLINE);
        r(8, 12, 4, 4, "#ffffff");
        r(8, 13, 2, 2, OUTLINE);
        r(6, 10, 7, 1, OUTLINE); r(10, 9, 3, 1, OUTLINE); // 眉
        // サイボーグアイ (右)
        r(16, 9, 8, 8, OUTLINE);
        r(17, 10, 6, 6, "#30384a");
        r(18, 11, 4, 4, f ? "#ff5a6a" : "#ff2a3a");
        r(19, 12, 2, 2, f ? "#ffffff" : "#ffd0d4");
        r(16, 13, 8, 1, "rgba(255,60,80,0.55)"); // スキャンライン
        // アンテナ
        r(20, 0, 3, 6, OUTLINE);
        r(21, 1, 1, 5, "#a8b4cc");
        r(20, 0, 3, 2, f ? "#5aff9a" : "#ff4a6a");
      });
      return { l: c, r: flipped(c) };
    });
  }

  function meteorFrames(kind) {
    return buildSpaceEnemies(METEOR_PAL[kind] || {}).toge;
  }

  function berrySprite() {
    return paint(16, 16, (g, p, r) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 9.5);
          if (d <= 6.2) p(x, y, d > 5.2 ? OUTLINE : "#a050e0");
        }
      }
      r(5, 6, 2, 2, "#e0b0ff"); p(5, 8, "#e0b0ff");
      r(9, 10, 3, 2, "#6a2aa0");
      // 葉っぱ
      r(7, 1, 2, 3, OUTLINE);
      r(9, 1, 4, 2, "#3ac04a"); r(9, 0, 3, 1, OUTLINE); r(13, 1, 1, 2, OUTLINE); r(9, 3, 4, 1, OUTLINE);
      // 顔
      p(6, 10, OUTLINE); p(10, 10, OUTLINE);
    });
  }

  function starSprite(fill, edge) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? 7.6 : 3.4;
      pts.push([8 + Math.cos(a) * rad, 8.6 + Math.sin(a) * rad]);
    }
    const inside = (x, y) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    return paint(16, 16, (g, p) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (!inside(x + 0.5, y + 0.5)) continue;
          const border = !inside(x - 0.5, y + 0.5) || !inside(x + 1.5, y + 0.5) || !inside(x + 0.5, y - 0.5) || !inside(x + 0.5, y + 1.5);
          p(x, y, border ? edge : fill);
        }
      }
      p(7, 5, "#ffffff"); p(6, 6, "#ffffff"); p(7, 6, "#ffffff"); p(10, 10, "#ffffff");
    });
  }

  // ---------------------------------------------------------------- decorations
  function castleCanvas(th) {
    const b = brickTile(th, false);
    return paint(96, 96, (g, p, r) => {
      // 下段
      for (let y = 48; y < 96; y += 16) for (let x = 0; x < 96; x += 16) g.drawImage(b, x, y);
      // 上段
      for (let y = 16; y < 48; y += 16) for (let x = 16; x < 80; x += 16) g.drawImage(b, x, y);
      // 城壁のギザギザ
      for (let x = 0; x < 96; x += 16) { g.drawImage(b, x, 40, 16, 8); g.clearRect(x + 5, 40, 6, 4); }
      for (let x = 16; x < 80; x += 16) { g.drawImage(b, x, 8, 16, 8); g.clearRect(x + 5, 8, 6, 4); }
      g.clearRect(0, 44, 96, 4);
      for (let x = 0; x < 96; x += 16) g.drawImage(b, x, 44, 16, 4);
      // 窓と扉
      r(28, 22, 8, 12, OUTLINE); r(60, 22, 8, 12, OUTLINE);
      r(38, 64, 20, 32, OUTLINE);
      r(40, 62, 16, 2, OUTLINE);
      r(42, 60, 12, 2, OUTLINE);
      // 旗
      r(47, 0, 2, 10, OUTLINE);
      r(49, 1, 8, 5, "#ff69b4");
    });
  }

  // ゴールの ポポハウス: まるい ドームの いえと、やねに とまった ポポの UFO。
  // ドアの いちは むかしの お城と おなじ (ゲームの うごきは そのまま)
  function goalBaseCanvas() {
    return paint(96, 96, (g, p, r) => {
      const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
      const dome = (x, y) => inE(x, y, 48, 98, 46, 62);
      for (let y = 34; y < 96; y++) {
        for (let x = 0; x < 96; x++) {
          if (!dome(x + 0.5, y + 0.5)) continue;
          const edge = !dome(x - 0.5, y + 0.5) || !dome(x + 1.5, y + 0.5) || !dome(x + 0.5, y - 0.5);
          let c = "#f6a6d2";
          if (y > 76) c = "#e888c0";
          if (y === 76 || y === 77) c = "#ffffff";
          if (edge) c = OUTLINE;
          p(x, y, c);
        }
      }
      // まるい まど
      [[22, 62], [74, 62]].forEach(([cx, cy]) => {
        for (let y = cy - 6; y <= cy + 6; y++) for (let x = cx - 6; x <= cx + 6; x++) {
          const d = (x - cx) ** 2 + (y - cy) ** 2;
          if (d <= 36) p(x, y, d >= 25 ? OUTLINE : d < 6 ? "#ffffff" : "#8ad8ff");
        }
      });
      // ドア (上が まるい)
      r(38, 70, 20, 26, OUTLINE);
      r(40, 66, 16, 4, OUTLINE);
      r(43, 63, 10, 3, OUTLINE);
      r(41, 72, 14, 24, "#5a2a6a");
      r(43, 68, 10, 4, "#5a2a6a");
      p(52, 84, "#ffd23a");
      // やねの UFO
      const saucer = (x, y) => inE(x, y, 48, 30, 26, 6);
      const glass = (x, y) => inE(x, y, 48, 26, 11, 10) && y <= 26;
      for (let y = 14; y < 38; y++) {
        for (let x = 18; x < 80; x++) {
          const cx = x + 0.5, cy = y + 0.5;
          if (glass(cx, cy)) {
            const e = !glass(cx - 1, cy) || !glass(cx + 1, cy) || !glass(cx, cy - 1);
            p(x, y, e ? OUTLINE : x < 45 && y < 22 ? "#e0fbff" : "#a0e8ff");
          } else if (saucer(cx, cy)) {
            const e = !saucer(cx - 1, cy) || !saucer(cx + 1, cy) || !saucer(cx, cy - 1) || !saucer(cx, cy + 1);
            p(x, y, e ? OUTLINE : y < 30 ? "#d8dcf0" : "#9aa0c0");
          }
        }
      }
      [26, 36, 48, 60, 70].forEach((x, i) => r(x, 31, 2, 2, i % 2 ? "#ff69b4" : "#ffd23a"));
      // UFO の アンテナ
      r(47, 10, 2, 6, OUTLINE);
      r(46, 8, 4, 3, "#ff69b4");
    });
  }

  function checkpointCanvas(on) {
    return paint(16, 32, (g, p, r) => {
      r(7, 2, 2, 30, "#d8d8e0");
      r(9, 2, 1, 30, "#8a8a9a");
      r(6, 0, 4, 3, "#ffd23a");
      const col = on ? "#ff69b4" : "#9a9aa8";
      r(9, 4, 7, 7, col);
      r(9, 4, 7, 1, OUTLINE); r(9, 10, 7, 1, OUTLINE); r(15, 4, 1, 7, OUTLINE);
      if (on) { p(12, 7, "#fff"); p(12, 6, OUTLINE); }
      r(4, 30, 8, 2, OUTLINE);
    });
  }

  function signCanvas(kind) {
    return paint(16, 16, (g, p, r) => {
      r(7, 9, 2, 7, "#8a5a2a");
      r(1, 1, 14, 10, OUTLINE);
      r(2, 2, 12, 8, "#f0d8a0");
      const arrow = kind === "down"
        ? ["..11..", "..11..", "..11..", "111111", ".1111.", "..11.."]
        : ["..1...", "..11..", "111111", "111111", "..11..", "..1..."];
      arrow.forEach((row, y) => {
        for (let x = 0; x < 6; x++) if (row[x] === "1") p(5 + x, 3 + y, "#c8303a");
      });
    });
  }

  // ---------------------------------------------------------------- font (5x7)
  const GLYPHS = {
    A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110",
    C: "01110100011000010000100001000101110", D: "11110100011000110001100011000111110",
    E: "11111100001000011110100001000011111", F: "11111100001000011110100001000010000",
    G: "01110100011000010111100011000101111", H: "10001100011000111111100011000110001",
    I: "01110001000010000100001000010001110", J: "00111000100001000010000101001001100",
    K: "10001100101010011000101001001010001", L: "10000100001000010000100001000011111",
    M: "10001110111010110101100011000110001", N: "10001100011100110101100111000110001",
    O: "01110100011000110001100011000101110", P: "11110100011000111110100001000010000",
    Q: "01110100011000110001101011001001101", R: "11110100011000111110101001001010001",
    S: "01111100001000001110000010000111110", T: "11111001000010000100001000010000100",
    U: "10001100011000110001100011000101110", V: "10001100011000110001100010101000100",
    W: "10001100011000110101101011010101010", X: "10001100010101000100010101000110001",
    Y: "10001100010101000100001000010000100", Z: "11111000010001000100010001000011111",
    0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110",
    2: "01110100010000100010001000100011111", 3: "11111000100010000010000011000101110",
    4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110",
    6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000",
    8: "01110100011000101110100011000101110", 9: "01110100011000101111000010001001100",
    "-": "00000000000000011111000000000000000", "*": "00000000001000101010001000101010001",
    "!": "00100001000010000100001000000000100", ".": "00000000000000000000000000110001100",
    ":": "00000011000110000000011000110000000", "?": "01110100010000100010001000000000100",
    "/": "00001000010001000100010001000010000", "'": "00100001000100000000000000000000000",
    ",": "00000000000000000000011000010001000", "<": "00000010101111111111011100010000000",
    ">": "01000011000111001111011100110001000", "@": "01110110111101111011110111101101110",
    "+": "00000001000010011111001000010000000", "(": "00010001000100001000010000010000010",
    ")": "01000001000001000010000100010001000", "#": "00000000000000000000000000000000000",
  };

  const fontCache = new Map();
  function glyphCanvas(ch, color) {
    const key = ch + color;
    if (fontCache.has(key)) return fontCache.get(key);
    const bits = GLYPHS[ch];
    const c = paint(5, 7, (g, p) => {
      if (!bits) return;
      for (let i = 0; i < 35; i++) if (bits[i] === "1") p(i % 5, Math.floor(i / 5), color);
    });
    fontCache.set(key, c);
    return c;
  }

  // text を描画。scale 倍、shadow 色を指定すると 1px 影付き
  function drawText(ctx, text, x, y, color = "#fff", opts = {}) {
    const scale = opts.scale || 1;
    const str = String(text).replace(/×/g, "*").toUpperCase();
    const width = str.length * 6 * scale - scale;
    let sx = x;
    if (opts.align === "center") sx = Math.round(x - width / 2);
    else if (opts.align === "right") sx = x - width;
    const drawRun = (col, ox, oy) => {
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === " ") continue;
        ctx.drawImage(glyphCanvas(ch, col), sx + i * 6 * scale + ox, y + oy, 5 * scale, 7 * scale);
      }
    };
    if (opts.outline) {
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) drawRun(opts.outline, ox * scale, oy * scale);
    } else if (opts.shadow) {
      drawRun(opts.shadow, scale, scale);
    }
    drawRun(color, 0, 0);
    return width;
  }

  // ---------------------------------------------------------------- POPO
  const POPO = window.POPO_SPRITES;
  const popoCache = new Map();
  // variant: パレットの差し替え { index: color }
  function popoFrame(name, variantKey = "normal", override = null, flip = false) {
    const key = `${name}|${variantKey}|${flip}`;
    if (popoCache.has(key)) return popoCache.get(key);
    const rows = POPO.frames[name];
    const pal = {};
    POPO.palette.forEach((col, i) => { pal[String(i)] = col; });
    if (override) Object.entries(override).forEach(([i, col]) => { pal[String(i)] = col; });
    let c = fromRows(rows, pal, POPO.size, POPO.size);
    if (flip) c = flipped(c);
    popoCache.set(key, c);
    return c;
  }

  window.PopoArt = {
    TILE, T, SOLID, OUTLINE, THEMES,
    buildTileset, buildBackground, buildEnemies,
    berry: () => berrySprite(),
    stars: () => [starSprite("#ffe14a", "#d0508a"), starSprite("#fff6b0", "#ff69b4")],
    goalBase: () => goalBaseCanvas(),
    castle: (theme) => castleCanvas(THEMES[theme]),
    checkpoint: (on) => checkpointCanvas(on),
    sign: (kind) => signCanvas(kind),
    drawText, popoFrame, paint, flipped, fromRows,
    buildSpaceEnemies, meteorFrames, mechaMeteorFrames, ringedBoss, crown,
  };
})();
