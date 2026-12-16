"""ステージマップを A4 カラー印刷用にレイアウトする。

横長のステージ全景 (assets/stage_maps/stage_*.png) を何段かに折り返して A4 に並べる。
  python3 tools/make_print_a4.py
出力: assets/print/
  stage_maps_A4.pdf     … 印刷用 PDF (A4 横・300dpi, 7 ページ)
  page_1.png 〜 page_7.png … 各ページの画像
    1 ページ目: 全ステージ一覧 / 2〜7 ページ目: 1 ステージ 1 ページの拡大版

先に `node tools/export_stage_maps.js` (と、7 ページ目のキャラ一覧用に
`node tools/export_characters.js`) で画像を作っておくこと。
"""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "stage_maps")
OUT = os.path.join(ROOT, "assets", "print")

DPI = 300
PAGE_W, PAGE_H = 3508, 2480  # A4 横 @300dpi
MARGIN = 130  # 約 11mm (家庭用プリンタの余白より少し広め)
OVERLAP = 16  # 折り返しの継ぎ目で 1 マス分重ねて、つながりを分かりやすくする

STAGES = [
    ("1-1", "POPO HILLS", "ポポの丘", (90, 200, 90)),
    ("1-2", "CRYSTAL CAVE", "クリスタル洞窟", (140, 110, 220)),
    ("1-3", "CLOUD WALK", "くものうえ", (80, 170, 240)),
    ("1-4", "POISON SWAMP", "毒沼", (110, 160, 60)),
    ("1-5", "LAVA CASTLE", "溶岩城", (220, 80, 40)),
    ("1-6", "UFO ATTACK", "UFO アタック", (120, 90, 200)),
]
INK = (40, 30, 60)
PINK = (230, 70, 150)
GREY = (120, 115, 135)

FONT_PATHS = [
    "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf",
    "/usr/share/fonts/truetype/fonts-japanese-gothic.ttf",
    "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc",
    "C:/Windows/Fonts/meiryo.ttc",
]


def font(size):
    for p in FONT_PATHS:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    print("warning: 日本語フォントが見つからないので標準フォントを使います", file=sys.stderr)
    return ImageFont.load_default()


def segments(width, n):
    """幅 width を n 段に分ける (2 段目以降は OVERLAP だけ前と重ねる)。"""
    seg = math.ceil(width / n)
    out = []
    for i in range(n):
        x0 = max(0, i * seg - (OVERLAP if i else 0))
        x1 = min(width, (i + 1) * seg)
        out.append((x0, x1))
    return out


def paste_strip(page, img, x, y, scale):
    w, h = round(img.width * scale), round(img.height * scale)
    big = img.resize((w, h), Image.NEAREST)  # ドット絵がにじまないように
    d = ImageDraw.Draw(page)
    d.rectangle([x - 4, y - 4, x + w + 3, y + h + 3], fill=INK)
    page.paste(big, (x, y))
    return w, h


def header(page, title, sub):
    d = ImageDraw.Draw(page)
    d.text((MARGIN, MARGIN - 20), title, font=font(64), fill=PINK)
    d.text((PAGE_W - MARGIN, MARGIN), sub, font=font(34), fill=GREY, anchor="ra")
    d.line([MARGIN, MARGIN + 70, PAGE_W - MARGIN, MARGIN + 70], fill=(220, 210, 230), width=4)
    return MARGIN + 100


def stage_label(d, x, y, st, size):
    num, en, jp, col = st
    d.rounded_rectangle([x, y, x + size * 2.6, y + size * 1.3], radius=size // 4, fill=col)
    d.text((x + size * 1.3, y + size * 0.65), num, font=font(size), fill=(255, 255, 255), anchor="mm")
    d.text((x + size * 3.0, y + size * 0.65), f"{en}  {jp}", font=font(size), fill=INK, anchor="lm")


def strip_marks(d, x, y, w, h, i, n, size):
    """段の右下に「つづく」/「ゴール」、左上に段番号。"""
    f = font(size)
    if n > 1:
        d.text((x, y - 6), f"{i + 1}/{n}", font=f, fill=GREY, anchor="ld")
    if i < n - 1:
        d.text((x + w, y + h + 10), "つづく ▶", font=f, fill=GREY, anchor="ra")
    if i > 0:
        d.text((x + 4, y + h + 10), "▶ つづき（左はしの 1 マスは前の段と重なっています）", font=f, fill=GREY, anchor="la")


def detail_page(img, st, rows, page_no, total):
    page = Image.new("RGB", (PAGE_W, PAGE_H), "white")
    d = ImageDraw.Draw(page)
    top = header(page, "スーパーポポランド  ステージマップ", f"{page_no} / {total}")
    stage_label(d, MARGIN, top, st, 54)
    top += 110
    avail_w = PAGE_W - MARGIN * 2
    avail_h = PAGE_H - MARGIN - top
    gap = 96
    if st[0] == "1-6":
        # 画面 1 枚のステージは、WAVE とボス戦の 2 場面を大きく横に並べる
        scale = min(avail_w / img.width, (avail_h - gap) / img.height)
        w = round(img.width * scale)
        x = MARGIN + (avail_w - w) // 2
        _, h = paste_strip(page, img, x, top + 30, scale)
        f = font(36)
        d.text((x + w * 0.25, top + 30 + h + 20), "WAVE 1〜2: 宇宙の敵の隊列", font=f, fill=INK, anchor="ma")
        d.text((x + w * 0.75, top + 30 + h + 20), "WAVE 3: ボス メカキングメテオ", font=f, fill=INK, anchor="ma")
        # 下の空きスペースに登場キャラクター一覧 (tools/export_characters.js で作成)
        chars = os.path.join(ROOT, "assets", "characters.png")
        if os.path.exists(chars):
            c = Image.open(chars).convert("RGB")
            y0 = top + 30 + h + 90
            cs = min((PAGE_H - MARGIN - y0) / c.height, avail_w / c.width)
            cw = round(c.width * cs)
            paste_strip(page, c, MARGIN + (avail_w - cw) // 2, y0, cs)
        return page
    segs = segments(img.width, rows)
    seg_w = max(x1 - x0 for x0, x1 in segs)
    scale = min(avail_w / seg_w, (avail_h - gap * rows) / (img.height * rows))
    y = top + 40
    for i, (x0, x1) in enumerate(segs):
        w, h = paste_strip(page, img.crop((x0, 0, x1, img.height)), MARGIN, y, scale)
        strip_marks(d, MARGIN, y, w, h, i, rows, 30)
        y += h + gap
    return page


def overview_page(imgs, total):
    page = Image.new("RGB", (PAGE_W, PAGE_H), "white")
    d = ImageDraw.Draw(page)
    top = header(page, "スーパーポポランド  全ステージマップ", f"1 / {total}")
    avail_w = PAGE_W - MARGIN * 2
    label_h, gap = 58, 26
    # 全部が 1 ページに収まる一番大きい倍率を探す
    best = None
    for s10 in range(20, 5, -1):
        s = s10 / 10
        seg_max = avail_w / s
        plan = [(img, max(1, math.ceil(img.width / seg_max))) for img in imgs]
        h = sum(label_h + n * (img.height * s + gap) for img, n in plan)
        if top + h <= PAGE_H - MARGIN:
            best = (s, plan)
            break
    s, plan = best
    # 余ったスペースはステージの間に均等に配る
    used = sum(label_h + n * (round(img.height * s) + gap) for img, n in plan)
    extra = max(0, (PAGE_H - MARGIN - top - used) // len(plan))
    y = top
    for st, (img, n) in zip(STAGES, plan):
        y += extra // 2
        stage_label(d, MARGIN, y, st, 34)
        y += label_h
        for i, (x0, x1) in enumerate(segments(img.width, n)):
            w, h = paste_strip(page, img.crop((x0, 0, x1, img.height)), MARGIN, y, s)
            if i < n - 1:
                d.text((MARGIN + w + 12, y + h // 2), "▶", font=font(30), fill=GREY, anchor="lm")
            y += round(img.height * s) + gap
        y += extra - extra // 2
    return page


def main():
    imgs = [Image.open(os.path.join(SRC, f"stage_{st[0]}.png")).convert("RGB") for st in STAGES]
    total = 1 + len(STAGES)
    pages = [overview_page(imgs, total)]
    for k, (st, img) in enumerate(zip(STAGES, imgs)):
        pages.append(detail_page(img, st, 3, k + 2, total))
    os.makedirs(OUT, exist_ok=True)
    for i, p in enumerate(pages):
        p.save(os.path.join(OUT, f"page_{i + 1}.png"), dpi=(DPI, DPI))
    pdf = os.path.join(OUT, "stage_maps_A4.pdf")
    pages[0].save(pdf, save_all=True, append_images=pages[1:], resolution=DPI)
    print(f"wrote {len(pages)} pages to {os.path.relpath(OUT, ROOT)}/")


if __name__ == "__main__":
    main()
