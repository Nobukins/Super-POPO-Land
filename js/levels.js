// ステージデータ。ビルダー関数でタイルや敵を配置する (座標はタイル単位, 縦は 0〜13 行)
(() => {
  "use strict";

  const { T } = window.PopoArt;
  const ROWS = 14;

  const ROW_CHARS = {
    "?": T.QCOIN, P: T.QPOWER, S: T.QSTAR, B: T.BRICK, b: T.MULTI, X: T.HARD,
    o: T.COIN, "=": T.CLOUD, "^": T.SPIKE, "~": T.LAVA, U: T.USED,
  };

  function builder(width) {
    const tiles = new Uint8Array(width * ROWS);
    const entities = [];
    const deco = [];
    const b = {
      width,
      tiles,
      entities,
      deco,
      start: { x: 3, y: 10 },
      set(x, y, t) {
        if (x >= 0 && x < width && y >= 0 && y < ROWS) tiles[y * width + x] = t;
      },
      fill(x0, y0, x1, y1, t) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) b.set(x, y, t);
      },
      ground(x0, x1, top = 12) { b.fill(x0, top, x1, ROWS - 1, T.GROUND); },
      row(x, y, str) {
        [...str].forEach((ch, i) => { if (ROW_CHARS[ch] !== undefined) b.set(x + i, y, ROW_CHARS[ch]); });
      },
      coins(x, y, n) { for (let i = 0; i < n; i++) b.set(x + i, y, T.COIN); },
      clouds(x, y, n) { for (let i = 0; i < n; i++) b.set(x + i, y, T.CLOUD); },
      spikes(x, y, n) { for (let i = 0; i < n; i++) b.set(x + i, y, T.SPIKE); },
      lava(x0, x1) {
        b.fill(x0, 12, x1, ROWS - 1, T.LAVA);
      },
      pipe(x, top, bottom = 11) {
        b.set(x, top, T.PIPE_TL);
        b.set(x + 1, top, T.PIPE_TR);
        for (let y = top + 1; y <= bottom; y++) { b.set(x, y, T.PIPE_L); b.set(x + 1, y, T.PIPE_R); }
      },
      // 階段: dir=+1 で右上がり, -1 で右下がり
      stairs(x, n, dir, base = 11) {
        for (let i = 0; i < n; i++) {
          const h = dir > 0 ? i + 1 : n - i;
          b.fill(x + i, base - h + 1, x + i, base, T.HARD);
        }
      },
      enemy(type, x, y = 11) { entities.push({ kind: "enemy", type, x, y }); },
      lift(x, y, w, axis, range, speed = 40) { entities.push({ kind: "lift", x, y, w, axis, range, speed }); },
      checkpoint(x, y = 10) { deco.push({ kind: "checkpoint", x, y }); },
      sign(x, y, dir) { deco.push({ kind: "sign", x, y, dir }); },
      // ボス部屋: x0 から画面 1 枚分 (24 マス)。右の壁はボスを倒すと開く
      bossArena(x0, boss) {
        b.arena = { x0, x1: x0 + 23, boss };
        b.fill(x0 + 23, 2, x0 + 23, 11, T.HARD);
      },
      goal(x) {
        b.goalX = x;
        b.set(x, 11, T.HARD);
      },
    };
    return b;
  }

  // ------------------------------------------------------------ 1-1 ポポの丘
  // ポポの丘の オリジナル配置。ななめに ならんだ ポポブロック → 2 だんの おか → くもの はし →
  // スターの かくれた アーチ → ジグザグの かべ → うごく リフト → ちいさな やま、と すすむ
  function level1(b) {
    b.start = { x: 3, y: 10 };
    b.ground(0, 33);
    b.coins(8, 9, 3);
    // ななめに のぼる ポポブロック
    b.row(12, 9, "?");
    b.row(14, 7, "P");
    b.row(16, 5, "?");
    b.coins(16, 3, 1);
    b.enemy("gumi", 21);
    b.fill(25, 10, 28, 11, b.T_HARD);
    b.coins(25, 8, 4);
    b.enemy("gumi", 31);
    // 穴 34-36
    b.ground(37, 64);
    b.ground(40, 46, 10); // ポポの おか (2 だん 高い)
    b.enemy("kara", 43, 9);
    b.row(49, 8, "BB?B");
    b.coins(49, 6, 4);
    b.enemy("gumi", 55);
    b.enemy("gumi", 57);
    b.pipe(61, 9);
    // 穴 65-70 は くもの はしで わたる
    b.clouds(66, 9, 3);
    b.coins(66, 7, 3);
    b.ground(71, 104);
    b.row(74, 8, "b");
    b.enemy("pata", 78, 7);
    b.checkpoint(82);
    // アーチの まんなかに スター
    b.row(86, 9, "BB");
    b.row(88, 7, "BSB");
    b.row(91, 9, "BB");
    b.enemy("kara", 95);
    b.coins(97, 10, 5);
    b.enemy("gumi", 100);
    b.enemy("gumi", 102);
    // 穴 105-107
    b.ground(108, 150);
    // ジグザグの かべ
    b.fill(111, 9, 111, 11, b.T_HARD);
    b.coins(113, 6, 3);
    b.fill(115, 8, 115, 11, b.T_HARD);
    b.fill(119, 9, 119, 11, b.T_HARD);
    b.enemy("toge", 123);
    b.row(127, 8, "?P?");
    b.enemy("gumi", 133);
    b.enemy("gumi", 135);
    b.enemy("kara", 140);
    b.clouds(143, 8, 4);
    b.coins(143, 6, 4);
    // 穴 151-155 は よこに うごく リフトで
    b.lift(151, 9, 3, "x", 3, 40);
    b.ground(156, 214);
    b.enemy("pata", 160, 6);
    b.row(164, 8, "B?B");
    b.enemy("gumi", 169);
    b.enemy("gumi", 171);
    // ちいさな やま (のぼって おりる)
    b.stairs(176, 3, 1);
    b.fill(179, 9, 181, 11, b.T_HARD);
    b.coins(179, 7, 3);
    b.stairs(182, 3, -1);
    b.coins(188, 9, 4);
    b.goal(200);
  }

  // ------------------------------------------------------------ 1-2 クリスタル洞窟
  function level2(b) {
    b.start = { x: 2, y: 10 };
    b.fill(0, 0, b.width - 1, 1, b.T_GROUND);
    b.ground(0, 40);
    b.row(9, 8, "P??");
    b.enemy("gumi", 15);
    b.fill(18, 9, 19, 11, b.T_GROUND);
    b.enemy("kara", 24);
    b.fill(26, 2, 30, 7, b.T_GROUND);
    b.row(26, 8, "BBBBB");
    b.coins(26, 11, 5);
    b.spikes(35, 11, 3);
    // 穴 41-43
    b.ground(44, 80);
    b.row(46, 8, "b");
    b.enemy("pata", 50, 7);
    b.sign(51, 11, "down");
    // しゃがみトンネル
    b.fill(54, 2, 59, 10, b.T_GROUND);
    b.coins(54, 11, 6);
    b.enemy("pata", 62, 6);
    b.enemy("toge", 66);
    b.row(67, 8, "?B?");
    b.enemy("toge", 72);
    b.checkpoint(77);
    // 穴 81-88 を横移動リフトで渡る
    b.lift(81, 9, 3, "x", 5, 45);
    b.ground(89, 132);
    b.fill(92, 10, 93, 11, b.T_GROUND);
    b.fill(96, 8, 97, 11, b.T_GROUND);
    b.coins(96, 6, 2);
    b.fill(100, 7, 101, 11, b.T_GROUND);
    b.coins(100, 4, 2);
    b.enemy("pata", 106, 6);
    b.enemy("kara", 109);
    b.row(112, 8, "BSB");
    b.enemy("gumi", 115);
    b.enemy("gumi", 117);
    b.row(117, 7, "BB?B");
    b.enemy("gumi", 119, 6);
    // トゲの上はレンガの橋を渡る
    b.spikes(124, 11, 5);
    b.row(123, 8, "BBBBBBB");
    // 穴 133-135
    b.ground(136, 185);
    b.enemy("pata", 141, 5);
    b.enemy("pata", 147, 8);
    b.pipe(151, 9);
    b.enemy("toge", 156);
    b.stairs(160, 4, 1);
    b.fill(164, 8, 165, 11, b.T_HARD);
    b.goal(174);
  }

  // ------------------------------------------------------------ 1-3 くものうえ
  function level3(b) {
    b.start = { x: 3, y: 10 };
    b.ground(0, 14);
    b.clouds(16, 10, 4);
    b.clouds(22, 8, 4);
    b.coins(22, 6, 4);
    b.ground(28, 36);
    b.row(30, 8, "?P?");
    b.enemy("gumi", 34);
    b.lift(38, 10, 3, "y", 4, 35);
    b.clouds(43, 6, 5);
    b.enemy("kara", 46, 5);
    b.clouds(50, 9, 3);
    b.coins(50, 7, 3);
    b.clouds(55, 7, 3);
    b.enemy("pata", 58, 4);
    b.clouds(60, 9, 3);
    b.ground(65, 80);
    b.row(68, 8, "B?B?B");
    b.enemy("gumi", 72);
    b.enemy("gumi", 74);
    b.checkpoint(78);
    b.lift(82, 9, 3, "x", 6, 45);
    b.ground(93, 98);
    b.clouds(100, 9, 3);
    b.coins(100, 7, 3);
    b.lift(105, 10, 3, "y", 5, 35);
    b.clouds(110, 5, 6);
    b.coins(110, 3, 6);
    b.clouds(118, 9, 4);
    b.enemy("pata", 121, 6);
    b.ground(124, 150);
    b.row(128, 8, "BSB");
    b.enemy("toge", 133);
    b.enemy("kara", 139);
    b.stairs(142, 4, 1);
    b.fill(146, 8, 150, 11, b.T_HARD);
    // 穴 151-153
    b.ground(154, 178);
    b.enemy("gumi", 158);
    b.goal(166);
  }

  // ------------------------------------------------------------ 1-4 毒沼
  function levelSwamp(b) {
    b.start = { x: 3, y: 10 };
    b.ground(0, 22);
    b.row(10, 8, "?B?");
    b.enemy("gumi", 16);
    b.lava(23, 26); // 毒の沼
    b.ground(27, 40);
    b.ground(31, 33, 10);
    b.row(36, 8, "BPB");
    b.enemy("kara", 38);
    b.lava(41, 47);
    b.ground(44, 44, 10);
    b.ground(48, 70);
    b.enemy("toge", 53);
    b.pipe(56, 9);
    b.enemy("gumi", 61);
    b.enemy("gumi", 63);
    b.row(64, 8, "?b?");
    b.lava(71, 80);
    b.lift(72, 9, 3, "x", 5, 40);
    b.ground(81, 110);
    b.checkpoint(83);
    b.enemy("pata", 90, 6);
    b.row(92, 8, "BSB");
    b.spikes(97, 11, 2);
    b.enemy("kara", 101);
    b.enemy("toge", 106);
    b.lava(111, 124);
    b.ground(114, 115, 9);
    b.ground(119, 120, 8);
    b.coins(119, 6, 2);
    b.enemy("pata", 117, 5);
    b.ground(125, 153);
    b.row(128, 8, "?P?");
    b.enemy("gumi", 133);
    b.enemy("gumi", 135);
    b.enemy("gumi", 137);
    b.pipe(141, 10);
    b.enemy("toge", 146);
    b.stairs(150, 4, 1);
    b.lava(154, 159);
    b.ground(160, 191);
    b.stairs(162, 6, 1);
    b.fill(168, 6, 168, 11, b.T_HARD);
    b.goal(176);
  }

  // ------------------------------------------------------------ 1-5 溶岩城
  function level4(b) {
    b.start = { x: 2, y: 10 };
    b.fill(0, 0, b.width - 1, 1, b.T_HARD);
    b.ground(0, 16);
    b.lava(17, 19);
    b.ground(20, 30);
    b.row(22, 8, "?P?");
    b.enemy("toge", 27);
    b.ground(31, 33, 9);
    b.lava(34, 36);
    b.ground(37, 37);
    b.ground(38, 55);
    b.enemy("kara", 42);
    b.fill(45, 2, 52, 6, b.T_HARD);
    b.enemy("gumi", 47);
    b.enemy("gumi", 49);
    b.lava(56, 64);
    b.lift(56, 10, 3, "x", 5, 40);
    b.ground(65, 92);
    b.checkpoint(67);
    b.row(71, 8, "BBSBB");
    b.enemy("toge", 76);
    b.enemy("toge", 79);
    b.enemy("kara", 86);
    b.lava(93, 103);
    b.ground(95, 96, 9);
    b.ground(100, 101, 8);
    b.coins(100, 6, 2);
    b.ground(104, 142);
    b.enemy("pata", 112, 6);
    b.row(114, 8, "?b?");
    b.enemy("gumi", 116);
    b.enemy("gumi", 118);
    b.enemy("gumi", 120);
    b.spikes(126, 11, 3);
    b.enemy("kara", 133);
    b.enemy("toge", 138);
    b.lava(143, 152);
    b.lift(143, 9, 3, "x", 6, 45);
    b.ground(153, 215);
    b.stairs(157, 5, 1);
    b.fill(162, 7, 164, 11, b.T_HARD);
    // ボス部屋: キングメテオ
    b.bossArena(168, "kingMeteo");
    b.fill(172, 8, 174, 8, b.T_HARD);
    b.fill(185, 8, 187, 8, b.T_HARD);
    b.goal(198);
  }

  const DEFS = [
    { name: "1-1", title: "POPO HILLS", theme: "grass", width: 216, time: 400, music: "grass", build: level1 },
    { name: "1-2", title: "CRYSTAL CAVE", theme: "cave", width: 188, time: 400, music: "cave", build: level2 },
    { name: "1-3", title: "CLOUD WALK", theme: "sky", width: 182, time: 300, music: "sky", build: level3 },
    { name: "1-4", title: "POISON SWAMP", theme: "swamp", width: 192, time: 400, music: "swamp", build: levelSwamp },
    { name: "1-5", title: "LAVA CASTLE", theme: "castle", width: 216, time: 400, music: "castle", build: level4 },
    // UFO に乗ってシューティング (中身は js/shooter.js)。最後はメカキングメテオ
    { name: "1-6", title: "UFO ATTACK", theme: "space", kind: "shooter", width: 24, time: 0, music: "space", build: (b) => { b.start = { x: 11, y: 10 }; } },
  ];

  function buildLevel(index) {
    const def = DEFS[index];
    const b = builder(def.width);
    b.T_GROUND = T.GROUND;
    b.T_HARD = T.HARD;
    def.build(b);
    return {
      index,
      name: def.name,
      title: def.title,
      kind: def.kind || "platform",
      theme: def.theme,
      music: def.music,
      time: def.time,
      cols: def.width,
      rows: ROWS,
      tiles: b.tiles,
      entities: b.entities,
      deco: b.deco,
      start: b.start,
      goalX: b.goalX,
      arena: b.arena || null,
      last: index === DEFS.length - 1,
    };
  }

  window.PopoLevels = { count: DEFS.length, build: buildLevel, ROWS };
})();
