#!/usr/bin/env python3
"""タイルの図解 4 枚（REQUIREMENTS D41）のアートボード（.dc.html）を作る。
    python3 scripts/make_tile_diagrams.py   # .temp/diagrams/*.dc.html
    python scripts/shoot_tile_diagrams.py   # docs/design/images/tile_*.png（Chrome か Edge が要る）
tiles/index.json と structures の仮想 IC の一覧から描くので、タイルが増えたら作り直す。"""
import json, re, html
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".temp/diagrams"
OUT.mkdir(parents=True, exist_ok=True)
CAT = json.loads((ROOT / "pcb-demo/_carrier/tiles/index.json").read_text(encoding="utf-8"))
SRC = ROOT / "structures/scripts/virtual_part_sources.json"
if not SRC.exists():
    raise SystemExit(f"{SRC.relative_to(ROOT)} が無い（サブモジュール structures/ を取得する）")
VIRT = json.loads(SRC.read_text(encoding="utf-8"))

INK, GREY, LINE, FILL, RED = "#222222", "#5c6166", "#c9cdd2", "#f3f4f6", "#c8372d"
SANS = "'BIZ UDPGothic', 'Noto Sans JP', 'Yu Gothic', 'Hiragino Sans', sans-serif"
SERIF = "'Noto Serif JP', 'BIZ UDPMincho', 'Yu Mincho', 'Hiragino Mincho ProN', serif"
MONO = "'Cascadia Mono', Consolas, 'BIZ UDGothic', monospace"

def m(s): return f'<span style="font-family: {MONO}; font-size: 13px">{html.escape(s)}</span>'
def g(s): return f'<span style="font-size: 13px; color: {GREY}">{s}</span>'
def div(x, y, w, h, body="", style=""):
    return f'<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; {style}">{body}</div>'
def text(x, y, body, size=14, color=INK, w=None, extra=""):
    ww = f"width: {w}px;" if w else "white-space: nowrap;"
    return f'<div style="position: absolute; left: {x}px; top: {y}px; {ww} font-size: {size}px; line-height: {round(size * 1.58)}px; color: {color}; {extra}">{body}</div>'
def box(x, y, w, h, body, kind="plain"):
    st = {"plain": f"background: {FILL}; border: 1px solid {LINE};", "axis": f"background: #ffffff; border: 2px solid {INK};",
          "outside": f"background: #ffffff; border: 1.5px dashed {GREY};"}[kind]
    return div(x, y, w, h, f"<span>{body}</span>", f"padding: 18px 20px; display: flex; align-items: center; {st} border-radius: 8px; font-size: 14px; line-height: 22px; color: {INK}")
def arrows(W, H, paths, label):
    d = "".join(f'<path d="{p}" marker-end="url(#ah)"></path>' for p in paths)
    return (f'<svg role="img" aria-label="{label}" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="position: absolute; left: 0; top: 0; fill: none; stroke: {INK}; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round">'
            f'<defs><marker id="ah" orient="auto" markerWidth="5" markerHeight="5" refX="2" refY="2" overflow="visible"><path d="M0 0 L4 2 L0 4 Z" fill="{INK}" stroke="none"/></marker></defs>{d}</svg>')
def page(name, title, sub, H, body, foot=None):
    parts = [f'<div style="position: absolute; left: 64px; top: 52px; white-space: nowrap; font-family: {SERIF}; font-size: 26px; line-height: 36px; font-weight: 600">{title}</div>',
             text(64, 92, sub, color=GREY, w=1000)] + body
    if foot:
        parts.append(f'<div style="position: absolute; left: 64px; top: {H - 96}px; width: 1000px; font-size: 14px; line-height: 22px; color: {GREY}; padding-top: 16px; border-top: 1px solid {LINE}">{foot}</div>')
    inner = "\n".join(parts)
    doc = f'''<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>{re.sub("<[^>]+>", "", title)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{{margin:0}}
</style>
</helmet>
<div style="position: relative; width: 1128px; height: {H}px; background: #ffffff; color: {INK}; font-family: {SANS}">
{inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1128,"height":{H}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
    (OUT / f"{name}.dc.html").write_text(doc, encoding="utf-8")
    return name, H, re.sub("<[^>]+>", "", title)

def name_html(n):
    """~X を上線つきにする"""
    n = n.replace("~{", "~").replace("}", "")
    return f'<span style="text-decoration: overline">{html.escape(n[1:])}</span>' if n.startswith("~") else html.escape(n)

# ---- 部品の記号（図 1 と凡例で共用）
def g_switch(cx, cy, up=True):
    k = cy - 18 if up else cy + 4
    return (div(cx - 10, cy - 22, 20, 44, "", f"border: 1.5px solid {INK}; border-radius: 4px; background: #ffffff") +
            div(cx - 6, k, 12, 14, "", f"background: {INK}; border-radius: 2px"))
def g_led(cx, cy, red=False):
    return div(cx - 8, cy - 8, 16, 16, "", f"border: 1.5px solid {INK}; border-radius: 50%; background: {RED if red else '#ffffff'}")
def g_clock(cx, cy):
    return (div(cx - 13, cy - 13, 26, 26, "", f"border: 1.5px solid {INK}; border-radius: 4px; background: #ffffff") +
            div(cx - 7, cy - 7, 14, 14, "", f"border-radius: 50%; background: {INK}"))
def g_unused(cx, cy):
    return div(cx - 10, cy - 22, 20, 44, "", f"border: 1px dashed {LINE}; border-radius: 4px")

# ---- 図 1: タイルの構造
def anatomy(tile_id="74x161"):
    t = next(x for x in CAT["tiles"] if x["tile"] == tile_id)
    S, X0, Y0 = 8.8, 64, 160          # px/mm、基板の左上
    P = lambda mm: round(mm * S)
    b = [div(X0, Y0, P(50), P(50), "", f"border: 2px solid {INK}; border-radius: 6px; background: #ffffff")]
    for c in t["contacts"]:
        k = c["contact"]; top = k > 10; j = 20 - k if top else k - 1
        cx = X0 + P(25 + (j - 4.5) * 4.6)
        ysw = Y0 + (P(8.5) if top else P(41.5)); yled = Y0 + (P(15.6) if top else P(34.4)); ylab = Y0 + (P(1.0) if top else P(46.4))
        lab = {"power": "VCC", "ground": "GND"}.get(c["cell"]) or (name_html(c["name"]) if c.get("name") else "")
        b.append(f'<div style="position: absolute; left: {cx - 22}px; top: {ylab}px; width: 44px; text-align: center; font-size: 13px; line-height: 20px; color: {INK}">{lab}</div>')
        if c["cell"] == "switch": b.append(g_switch(cx, ysw, up=top))
        elif c["cell"] == "clock": b += [g_clock(cx, ysw), g_led(cx, yled, c["led"]["color"] == "red")]
        elif c["cell"] == "led": b.append(g_led(cx, yled, c["led"]["color"] == "red"))
        elif c["cell"] == "unused": b.append(g_unused(cx, ysw))
        px = X0 + P(25 + (j - 4.5) * 2.54); py = Y0 + P(21.19 if top else 28.81)
        b.append(div(px - 5, py - 5, 10, 10, "", f"border: 1.5px solid {INK}; border-radius: 50%; background: #ffffff"))
    # ソケットと IC
    sx, sy = X0 + P(25 - 12.9), Y0 + P(19.6)
    b.insert(1, div(sx, sy, P(25.8), P(10.8), "", f"border: 1.5px solid {INK}; border-radius: 3px; background: #ffffff"))
    n = t["package_pins"]
    b.append(div(X0 + P(25 - 12.2), Y0 + P(22.6), P(n / 2 * 2.54 - 0.6), P(4.8), f'<span>{html.escape(tile_id)}</span>',
                 f"background: {INK}; color: #ffffff; border-radius: 3px; display: flex; align-items: center; justify-content: center; font-family: {MONO}; font-size: 13px"))
    b.append(div(X0 + P(3.2), Y0 + P(23.2), P(3), P(3), "", f"border: 1.5px solid {INK}; border-radius: 50%"))
    b.append(div(X0 + P(43.8), Y0 + P(23.2), P(3), P(3), "", f"border: 1.5px solid {INK}; border-radius: 50%"))
    b.append(div(X0 + P(7.4), Y0 + P(22.2), P(2.4), P(5.2), "", f"border: 1.5px solid {INK}; border-radius: 2px; background: {FILL}"))
    b.append(text(X0, Y0 + P(50) + 12, "上面から見た配置。寸法を省いた模式図で、抵抗などの小さな部品は描いていない。", 13, GREY))
    # 右側の説明
    RX, y = 580, 160
    rows = [(lambda cx, cy: g_switch(cx, cy), "入力の接点", "スライドスイッチで H / L を選ぶ。220Ω を通して IC の入力ピンへ"),
            (lambda cx, cy: g_clock(cx, cy), "クロック入力の接点", "押しボタン。RC とシュミットトリガで波形を整えてから渡す。となりの LED はクロックが H の間に点灯"),
            (lambda cx, cy: g_led(cx, cy), "出力の接点（白）", "出力が H のとき点灯"),
            (lambda cx, cy: g_led(cx, cy, True), "出力の接点（赤）", "負論理の出力とオープンコレクタ出力。L のとき点灯"),
            (lambda cx, cy: g_unused(cx, cy), "空きの接点", "ピン数の少ない IC では使わない。部品は実装しない")]
    for glyph, head, desc in rows:
        b.append(glyph(RX + 20, y + 28)); b.append(text(RX + 60, y + 4, f"<b>{head}</b><br>{g(desc)}", w=420)); y += 78
    b.append(div(RX, y, 484, 1, "", f"background: {LINE}")); y += 20
    b.append(text(RX, y, f"<b>基板は全型番で同じ形</b><br>50 mm 角。中央の 20 ピンソケットに IC を挿し、抜き差しできる。上下に並ぶ 20 個の接点それぞれに、入力か表示の部品を置く。型番で変わるのは、電源の接点、各接点の部品の種類、印刷する名前だけ。", w=484)); y += 128
    b.append(text(RX, y, f"<b>給電</b><br>左の 2 ピン端子に +5V と GND をつなぐ。", w=484))
    return page("TileAnatomy", "1 枚のタイルは、ソケットと 20 個の接点でできている",
                f"例は 4 ビット同期カウンタ {m(tile_id)}。接点ごとの構成は {m('pcb-demo/_carrier/tiles/index.json')} にある。", 760, b)

# ---- 図 2: 挿し方と接点
def contacts():
    b, X0, PIT = [], 300, 44
    y = 168
    for n, gnd in ((20, 10), (16, 8), (14, 7)):
        b.append(text(64, y + 44, f"<b>DIP-{n}</b>", 18, extra=f"font-family: {SERIF};"))
        b.append(text(64, y + 76, g(f"GND は接点 {gnd}"), 13))
        half = n // 2
        b.append(div(X0 - 12, y + 22, half * PIT - PIT + 24 + 20, 80, "", f"background: {FILL}; border: 2px solid {INK}; border-radius: 6px"))
        b.append(div(X0 - 12 - 2, y + 52, 10, 20, "", f"background: #ffffff; border: 2px solid {INK}; border-left: none; border-radius: 0 10px 10px 0"))
        for j in range(10):
            cx = X0 + j * PIT + 10
            for top in (True, False):
                k = 20 - j if top else j + 1
                pin = (k if k <= half else (k - (20 - n) if k - (20 - n) > half else None))
                cy = y + (22 if top else 102)
                used = pin is not None
                b.append(div(cx - 7, cy - 7, 14, 14, "", f"border-radius: 50%; border: 1.5px solid {INK if used else LINE}; background: {INK if used else '#ffffff'}"))
                lab = "VCC" if k == 20 else ("GND" if k == gnd else "")
                b.append(f'<div style="position: absolute; left: {cx - 22}px; top: {cy - 34 if top else cy + 14}px; width: 44px; text-align: center; font-family: {MONO}; font-size: 13px; line-height: 20px; color: {GREY if used else LINE}">{k}</div>')
                if used:
                    b.append(f'<div style="position: absolute; left: {cx - 22}px; top: {cy + 10 if top else cy - 30}px; width: 44px; text-align: center; font-family: {MONO}; font-size: 13px; line-height: 20px; color: {INK}"><b>{pin}</b></div>')
                if lab:
                    b.append(f'<div style="position: absolute; left: {cx - 22}px; top: {cy - 54 if top else cy + 34}px; width: 44px; text-align: center; font-size: 13px; line-height: 20px; color: {INK}"><b>{lab}</b></div>')
        rule = {20: "ピン番号と接点番号が同じ。", 16: "ピン 1〜8 は接点 1〜8、ピン 9〜16 は接点 13〜20。接点 9〜12 は空く。", 14: "ピン 1〜7 は接点 1〜7、ピン 8〜14 は接点 14〜20。接点 8〜13 は空く。"}[n]
        b.append(text(790, y + 30, rule, w=274))
        y += 196
    foot = (f"灰色の数字が接点番号、IC の中の太い数字がピン番号。ピン i が半分以下なら接点 i、それより後ろなら接点 i + (20 − ピン数)。<br>"
            f"電源が角のピン（VCC が最後のピン、GND が半分の位置）にある IC は、VCC が必ず接点 20 に来る。電源の位置が違う IC は今のタイルに載らない。")
    return page("TileContacts", "IC はピン 1 側に寄せて挿す",
                "ソケットは 20 ピン。14 ピンや 16 ピンの IC は左（切り欠きの側）に詰めて挿し、右側の接点を空ける。", 860, b, foot)

# ---- 図 3: 仮想 IC とタイルの対応
def coverage():
    tiled = {p for t in CAT["tiles"] for p in t["parts"]}
    def why(v):
        pins = [x.rsplit(":", 1) for x in v["pinLayout"].split()]
        n = len(pins); dirs = [d for _, d in pins]
        if n > 20: return "big"
        if n not in (14, 16, 20): return "no"
        if any(d.startswith("bidir") for d in dirs): return "no"
        if dirs[-1] != "power" or dirs[n // 2 - 1] != "ground" or dirs.count("power") != 1 or dirs.count("ground") != 1: return "no"
        return "todo"
    key = lambda p: int(re.sub(r"\D", "", p.split("x")[1]))
    virt = sorted({v["part"]: v for v in VIRT}.values(), key=lambda v: key(v["part"]))
    only_tile = sorted(tiled - {v["part"] for v in virt}, key=key)
    st = {"tile": f"background: {INK}; color: #ffffff; border: 1px solid {INK};", "todo": f"background: #ffffff; color: {INK}; border: 1px solid {INK};",
          "no": f"background: #ffffff; color: {GREY}; border: 1px dashed {GREY};", "big": f"background: {FILL}; color: {GREY}; border: 1px solid {LINE};"}
    chip = lambda x, y, p, k: div(x, y, 76, 26, html.escape(p), f"{st[k]} border-radius: 4px; display: flex; align-items: center; justify-content: center; font-family: {MONO}; font-size: 13px")
    b, y = [], 150
    leg = [("tile", "タイルがある"), ("todo", "今の規則で作れる（未作成）"), ("no", "回路の規則を足す必要がある"), ("big", "20 ピンを超える")]
    x = 64
    for k, lab in leg:
        b.append(chip(x, y, "74xNN", k)); b.append(text(x + 86, y + 2, lab)); x += 86 + len(lab) * 14 + 36
    y += 52
    for i, v in enumerate(virt):
        b.append(chip(64 + (i % 12) * 84, y + (i // 12) * 34, v["part"], "tile" if v["part"] in tiled else why(v)))
    y += ((len(virt) + 11) // 12) * 34 + 20
    if only_tile:
        b.append(text(64, y, "仮想 IC がまだ無く、タイルだけある型番")); y += 32
        for i, p in enumerate(only_tile):
            b.append(chip(64 + (i % 12) * 84, y + (i // 12) * 34, p, "tile"))
        y += ((len(only_tile) + 11) // 12) * 34 + 12
    H = y + 132
    foot = (f"「回路の規則を足す必要がある」は、双方向のピンがある型番、電源が角のピンに無い型番、14・16・20 ピン以外の型番。判定は仮想 IC のピン一覧からの機械的な見立てで、タイルを作るときは一次資料で確かめる。<br>"
            f"タイルや仮想 IC が増えたら描き直す。")
    return page("TileCoverage", "仮想 IC のうち、どの型番にタイルがあるか",
                f"マス 1 つが {m('structures/')} の仮想 IC 1 型番。黒いマスは、現物を挿して動かせるタイルの設計がある。", H, b, foot)

# ---- 図 4: pinspec から基板・一覧・ワールドまで
def pipeline():
    W, H = 1128, 800
    b = [box(64, 160, 250, 88, f"<b>一次資料</b><br>{g('データシートのピン配置図と機能表')}"),
         box(64, 310, 250, 132, f"<b>ピン仕様</b><br>{m('pinspec/74xNN.json')}<br>{g('目視で確かめたピンの名前と方向')}", "axis"),
         box(394, 180, 300, 132, f"<b>タイルの設計データ</b><br>{m('tiles/74xNN/')}<br>{g('回路図と基板（KiCad）。')}{m('generate_specimen_tile.py')}{g(' が作り、ERC と DRC で確かめる')}"),
         box(394, 372, 300, 132, f"<b>タイル一覧</b><br>{m('tiles/index.json')}<br>{g('接点ごとのピン・部品・LED の点灯条件。')}{m('export_tile_catalog.py')}{g(' が作る')}"),
         box(774, 180, 290, 132, f"<b>現物のタイル</b><br>{g('製造データを JLCPCB へ発注し、届いた基板に手持ちの IC を挿して動かす')}"),
         box(774, 400, 290, 240, f"<b>ショールーム</b><br>{g('VRChat のワールド（別のリポジトリ）')}<br><br>基板の見た目は設計データから、スイッチと LED の対応はタイル一覧から、IC の動きは仮想 IC から取る", "axis"),
         box(64, 540, 250, 100, f"<b>仮想 IC</b>　{m('structures/')}<br>{g('ゲートを組んで動きを再現する')}")]
    b.append(arrows(W, H, ["M 189 248 L 189 302", "M 314 350 L 354 350 L 354 246 L 386 246", "M 314 402 L 354 402 L 354 438 L 386 438",
                           "M 694 246 L 766 246", "M 694 286 L 734 286 L 734 440 L 766 440", "M 694 472 L 766 472", "M 314 590 L 766 590"],
                    "ピン仕様から設計データとタイル一覧ができ、現物とショールームがそれを使う"))
    foot = (f"ピン仕様が 1 つの正本。基板もタイル一覧も同じ解釈から作るので、表示と配線が食い違わない。<br>"
            f"ショールームの側でこのリポジトリを書き換えることはない。読むだけで使えるように、接点の対応を JSON で出している。")
    return page("TilePipeline", "ピン仕様から、基板・一覧・ワールドができる",
                "データシートを目で確かめて書いたピン仕様を、スクリプトが基板と一覧に変える。", H, b, foot)

if __name__ == "__main__":
    for r in (anatomy(), contacts(), coverage(), pipeline()):
        print(*r)
