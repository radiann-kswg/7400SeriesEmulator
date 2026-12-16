#!/usr/bin/env python3
"""似た型番の動作例を同じ視点で並べる比較図 4 枚を、基板の見た目で直接描く。

    python scripts/make_usage_comparisons.py            # アートボードと PNG を書き出す
    python scripts/make_usage_comparisons.py BusTurnaround   # 1 枚だけ

アートボードは .temp/diagrams/<名前>.dc.html（Claude Design のキャンバスへ送る元）。
PNG は幅 1128 px を 2 倍で撮り、7400 系の 1 枚をこのリポジトリの docs/design/images/ に、
4000 系の 3 枚を隣の作業コピー ../4000SeriesCollection の docs/design/images/ に置く（無ければ飛ばす）。
ブラウザは環境変数 CHROME_PATH か PATH から探す。フォントは third_party/fonts から読む。
描く内容の根拠は各型番ページの「動作例の照合」と verification.md。本文を変えたらここも読み合わせる。"""
import os, shutil, subprocess, sys
from pathlib import Path
from pcb_style import BOARD, PANEL, PANEL2, SILK, SILK2, SILK3, LINE, IC, GOLD, TIN

ROOT = Path(__file__).resolve().parents[1]
R4000 = ROOT.parent / "4000SeriesCollection"
ART = ROOT / ".temp/diagrams"
FONTS = (ROOT / "third_party/fonts").as_uri()
LED, DARK = "#ff6a5c", "#2a2c31"
W, X0 = 1128, 64
HEAD = f"""<helmet><style>
@font-face{{font-family:'MaruMinya';src:url({FONTS}/x12y12pxMaruMinya/fonts/ttf/x12y12pxMaruMinya.ttf)}}
@font-face{{font-family:'DenkiChip';src:url({FONTS}/x8y12pxDenkiChip/fonts/ttf_no-bitmap/x8y12pxDenkiChip.ttf)}}
.pcb text{{font-family:'MaruMinya',monospace;font-weight:400;font-synthesis:none}}
.pcb [data-em]{{font-family:'DenkiChip','MaruMinya',monospace}}
</style></helmet>"""


# ---------- 部品 ----------
def T(x, y, s, size=12, fill=SILK, em=False, anchor="start"):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{" data-em=\"1\"" if em else ""}>{s}</text>'

def E(s, fill=None):
    return f'<tspan data-em="1"{f" fill=\"{fill}\"" if fill else ""}>{s}</tspan>'

def R(x, y, w, h, fill="none", stroke="none", sw=1, rx=10, dash=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{f" stroke-dasharray=\"{dash}\"" if dash else ""}/>'

def L(x1, y1, x2, y2, stroke=SILK2, sw=2, dash=""):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}"{f" stroke-dasharray=\"{dash}\"" if dash else ""}/>'

def head(x, y, d=1, fill=GOLD, hollow=False):
    """矢じり。先端が (x, y)、d=1 で右向き。hollow は外部の駆動（白抜き）。"""
    p = f"M{x},{y} l{-12 * d},-7 v14 z"
    return f'<path d="{p}" fill="{BOARD if hollow else fill}" stroke="{SILK if hollow else fill}" stroke-width="2" stroke-linejoin="round"/>'

def pad(x, y, on=True):
    if on:
        return f'<circle cx="{x}" cy="{y}" r="6" fill="{GOLD}"/><circle cx="{x}" cy="{y}" r="2.5" fill="{BOARD}"/>'
    return f'<circle cx="{x}" cy="{y}" r="4" fill="{PANEL}" stroke="{LINE}" stroke-width="1.5"/>'

def chip(x, y, label, val, color=TIN, changed=False, w=124):
    """操作 1 件。前の段から変えたものは枠で囲む（色に頼らない）。"""
    box = R(x, y, w, 22, PANEL2, color, 1, 5) if changed else ""
    return box + T(x + 8, y + 16, label, fill=color, em=True) + T(x + w - 8, y + 16, val, em=True, anchor="end")

def cell(x, y, w, h, n, title, inner):
    return (f'<g transform="translate({x},{y})">' + R(0, 0, w, h, PANEL, LINE)
            + f'<circle cx="24" cy="26" r="10" fill="none" stroke="{SILK2}" stroke-width="1.5"/>' + T(24, 31, n, fill=SILK2, em=True, anchor="middle")
            + T(44, 33, title, 18) + inner + "</g>")

def band(y, part, real, tag):
    return T(X0, y + 24, part, 24, em=True) + T(X0 + 128, y + 12, f"実型番 {E(real)}", fill=SILK2) + T(X0 + 128, y + 30, tag, fill=SILK3)

def cols(n):
    gap = 24 if n == 4 else 32
    w = (1000 - gap * (n - 1)) // n
    return [X0 + i * (w + gap) for i in range(n)], w

def board(H, title, sub, body, foot):
    holes = "".join(f'<circle cx="{x}" cy="{y}" r="12" fill="#ffffff" stroke="#d9b45c" stroke-width="6"/>' for x in (31, W - 31) for y in (31, H - 31))
    feet = "".join(T(X0, H - 46 + i * 18, s, fill=SILK3) for i, s in enumerate(foot))
    return f"""<x-dc>{HEAD}
<div class="pcb" style="width:{W}px;height:{H}px;background:{BOARD};border-radius:14px;overflow:hidden">
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">
{T(X0, 76, title, 24)}{T(X0, 104, sub, fill=SILK2)}
{body}
{L(X0, H - 72, W - X0, H - 72, LINE, 1)}{feet}{holes}
</svg></div></x-dc>"""

WIDTH_NOTE = "横に並ぶのは操作の段階で、幅は時間を表さない。枠で囲んだ操作は、前の段から変えたもの。"


# ---------- 1. どちらがバスを駆動するか（74x244・74x245） ----------
def bus_turnaround():
    def buf(y, grp, oe_name, oe, vin, out):
        s = T(16, y - 6, grp, fill=SILK2) + T(16, y + 14, f"{E(oe_name, TIN)} {E(oe)}")
        s += T(132, y + 5, vin, em=True, anchor="end") + L(140, y, 168, y)
        s += f'<path d="M168,{y - 14} L194,{y} L168,{y + 14} z" fill="{IC}" stroke="{SILK2}" stroke-width="1.5"/>'
        if out == "Z":
            s += L(196, y, 238, y, SILK2, 2, "5 5") + T(248, y + 5, f"{E('Z')}　解放", fill=SILK2)
        else:
            s += L(196, y, 228, y, GOLD, 3) + head(240, y) + T(248, y + 5, f"{E(out)} を出す")
        return s
    xs, w = cols(3)
    A = [("入力 L", ("L", "L", "L"), ("H", "—", "Z")), ("入力 H", ("L", "H", "H"), ("H", "—", "Z")), ("両方解放", ("H", "H", "Z"), ("H", "—", "Z"))]
    b = band(132, "74x244", "SN74HC244N（XBLW、DIP-20）", "4 本ずつの 2 組を、別々に解放できる")
    for i, (t, g1, g2) in enumerate(A):
        b += cell(xs[i], 176, w, 168, i + 1, t, buf(78, "第1組", "/1OE", *g1) + L(16, 108, w - 16, 108, LINE, 1, "2 4") + buf(136, "第2組", "/2OE", *g2))
    b += T(X0, 366, "第2組は 3 列とも Z。外部のプルアップで H に見えても、この組が H を出しているとは言えない。", fill=SILK2)

    def xcv(oe, dirv, ch_oe, ch_dir, ext, drive, result):
        s = chip(12, 48, "/OE", oe, changed=ch_oe, w=98) + chip(122, 48, "DIR", dirv, changed=ch_dir, w=98)
        s += T(47, 96, "A", em=True, anchor="middle") + T(185, 96, "B", em=True, anchor="middle")
        s += R(44, 102, 6, 64, SILK2, rx=2) + R(182, 102, 6, 64, SILK2, rx=2)
        s += R(88, 110, 56, 48, IC, rx=5) + T(116, 139, "245", fill=SILK, em=True, anchor="middle")
        for side, x_ic, x_bus, d in (("A", 88, 50, -1), ("B", 144, 182, 1)):
            if drive == side:
                s += L(x_ic, 134, x_bus - 14 * d, 134, GOLD, 3) + head(x_bus - 1 * d, 134, d)
            elif drive is None:
                s += L(x_ic, 134, x_bus, 134, SILK2, 2, "5 5") + T((x_ic + x_bus) / 2, 126, "Z", fill=SILK2, em=True, anchor="middle")
            else:
                s += L(x_ic, 134, x_bus, 134, SILK2, 2)
        if ext == "A":
            s += L(10, 134, 30, 134, SILK, 2) + head(43, 134, 1, hollow=True)
        if ext == "B":
            s += L(222, 134, 202, 134, SILK, 2) + head(189, 134, -1, hollow=True)
        return s + T(116, 194, result, anchor="middle")
    xs, w = cols(4)
    B = [("A から B へ", "L", "H", False, False, "A", "B", f"{E('B')} に {E('A')} の値"),
         ("出力禁止", "H", "H", True, False, None, None, "両側とも解放。A の駆動を止める"),
         ("方向変更", "H", "L", False, True, "B", None, "解放のまま。B に値を用意"),
         ("B から A へ", "L", "L", True, False, "B", "A", f"{E('A')} に {E('B')} の値")]
    b += band(404, "74x245", "SN74HC245N（XBLW、DIP-20）", "送る向きを DIR で決め、/OE で両側を解放する")
    for i, (t, *a) in enumerate(B):
        b += cell(xs[i], 448, w, 212, i + 1, t, xcv(*a))
    y = 690
    b += L(X0, y, X0 + 22, y, GOLD, 3) + head(X0 + 34, y) + T(X0 + 44, y + 5, "IC が駆動する")
    b += L(X0 + 172, y, X0 + 192, y, SILK, 2) + head(X0 + 205, y, 1, hollow=True) + T(X0 + 216, y + 5, "外部が駆動する")
    b += L(X0 + 352, y, X0 + 388, y, SILK2, 2, "5 5") + T(X0 + 398, y + 5, f"{E('Z')}　出力を解放（外から見える電圧は接続先で決まる）")
    return board(790, "同じ H でも、駆動しているのはどちらか", "出力が H を出すことと、解放した線が外から H に見えることを分けて読む。",
                 b, [WIDTH_NOTE, "方向を変える間は /OE を H に保つ。解放を待つ時間は、実型番の資料で確かめる。"])


# ---------- 2. 表示を保持するか、消して数えるか（4511・4026） ----------
SEG = {"0": "abcdef", "1": "bc", "2": "abdeg", "8": "abcdefg", "": ""}
def seven(x, y, digit):
    on = SEG[digit]
    geo = {"a": (10, 6, 36, 8), "g": (10, 46, 36, 8), "d": (10, 86, 36, 8), "f": (2, 14, 8, 32), "b": (46, 14, 8, 32), "e": (2, 54, 8, 32), "c": (46, 54, 8, 32)}
    s = R(x - 10, y - 6, 76, 112, IC, rx=6)
    return s + "".join(R(x + a, y + b_, c, d, LED if k in on else DARK, rx=3) for k, (a, b_, c, d) in geo.items())

def display_latch():
    xs, w = cols(4)
    def disp(chips, digit, label, note):
        return chips + seven(150, 54, digit) + T(16, 136, "表示", fill=SILK3) + T(16, 166, label, 24, em=label.isdigit()) + T(16, 196, note, fill=SILK2)
    A = [("透過", "L", "0001", False, False, "1", "入力がそのまま出る"), ("保持開始", "H", "0001", True, False, "1", "ここで 1 を保持する"),
         ("入力変更", "H", "1000", False, True, "1", "8 を入れても 1 のまま"), ("更新", "L", "1000", True, False, "8", "保持を解くと 8 になる")]
    b = band(132, "4511", "CD4511BE（TI、PDIP-16）", "LE を H にすると、入力を変えても表示は変わらない")
    for i, (t, le, dcba, c1, c2, dg, note) in enumerate(A):
        b += cell(xs[i], 176, w, 212, i + 1, t, disp(chip(12, 48, "LE", le, changed=c1) + chip(12, 76, "DCBA", dcba, GOLD, c2), dg, dg, note))
    b += T(X0, 410, "ランプテストと消灯入力は H に固定。", fill=SILK2)
    B = [("初期化後", "H", "なし", False, False, "0", "0", "RESET の後は 0"), ("1 回目", "H", "↑ 1 回目", False, True, "1", "1", "立ち上がりで 1 進む"),
         ("2 回目", "L", "↑ 2 回目", True, True, "", "消灯", "消えていても数える"), ("再表示", "H", "追加なし", True, False, "2", "2", "消灯中の 1 回が効いている")]
    b += band(448, "4026", "CD4026BE（TI、PDIP-16）", "表示だけを消しても、クロックは数え続ける")
    for i, (t, en, ck, c1, c2, dg, lab, note) in enumerate(B):
        b += cell(xs[i], 492, w, 212, i + 1, t, disp(chip(12, 48, "表示許可", en, changed=c1) + chip(12, 76, "クロック", ck, changed=c2), dg, lab, note))
    b += T(X0, 726, "RESET を H → L、CLOCK INHIBIT は L に固定。表示許可は DISPLAY ENABLE IN。", fill=SILK2)
    return board(826, "表示を保持するか、消して数えるか", "4511 は入力から表示を切り離す。4026 は表示を消すだけで、計数は止めない。",
                 b, [WIDTH_NOTE, "消灯は全セグメントが暗い状態で、数字の 0（6 本が点灯）とは別。金が入力データ、水色が操作。"])


# ---------- 3. 選択線を変えると何本が替わるか（4051・4052・4053） ----------
def switch_path():
    xs, w = cols(3)
    CX, PX = 204, 266
    def group(com, y_com, chans, sel):
        """共通端子 1 個と接続先。chans は (名前, y)。sel が None なら全経路が開く。"""
        s = T(CX - 14, y_com + 5, com, fill=SILK, anchor="end") + pad(CX, y_com)
        for name, y in chans:
            hit = name == sel
            if hit:
                s += L(CX, y_com, PX, y, GOLD, 3) + pad(CX, y_com)
            s += pad(PX, y, hit) + T(PX + 14, y + 5, name, fill=SILK if hit else SILK3, em=True)
        return s
    def note(i, y, lines):
        return "".join(T(xs[i] + 16, y + 30 + k * 20, s, fill=SILK2) for k, s in enumerate(lines))
    ch8 = [(str(k), 46 + k * 17) for k in range(8)]
    A = [("0 を選択", "L", "000", False, False, "0"), ("5 を選択", "L", "101", False, True, "5"), ("全経路を遮断", "H", "101", True, False, None)]
    b = band(132, "4051", "CD4051BE（TI、PDIP-16）", "共通端子 1 本を、8 本のうち 1 本につなぐ")
    for i, (t, inh, cba, c1, c2, sel) in enumerate(A):
        inner = chip(12, 48, "INH", inh, changed=c1, w=100) + chip(12, 76, "CBA", cba, changed=c2, w=100) + group("共通", 106, ch8, sel)
        if sel is None:
            inner += T(16, 150, "どこにもつながらない", fill=SILK2)
        b += cell(xs[i], 176, w, 188, i + 1, t, inner)
    b += band(388, "4052", "CD4052BE（TI、PDIP-16）", "X と Y の 2 本を、対のまま切り替える")
    for i, (t, ba, c, k) in enumerate([("0 を選択", "00", False, 0), ("2 を選択", "10", True, 2)]):
        gx = group("X 共通", 73, [(f"{j}X", 52 + j * 14) for j in range(4)], f"{k}X")
        gy = group("Y 共通", 139, [(f"{j}Y", 118 + j * 14) for j in range(4)], f"{k}Y")
        b += cell(xs[i], 432, w, 176, i + 1, t, chip(12, 48, "INH", "L", w=100) + chip(12, 76, "BA", ba, changed=c, w=100) + gx + gy)
    b += note(2, 432, ["X と Y は選択線 BA を共有する。", "片方だけを別の番号へは替えられない。"])
    b += band(632, "4053", "CD4053BE（TI、PDIP-16）", "3 系統が、それぞれ 2 択で替わる")
    for i, (t, cba, c, asel) in enumerate([("初期選択", "000", False, "ax"), ("A だけ H", "001", True, "ay")]):
        g = "".join(group(f"{n} 共通", 62 + j * 44, [(f"{n}x", 54 + j * 44), (f"{n}y", 70 + j * 44)], asel if n == "a" else f"{n}x") for j, n in enumerate("abc"))
        b += cell(xs[i], 676, w, 176, i + 1, t, chip(12, 48, "INH", "L", w=100) + chip(12, 76, "CBA", cba, changed=c, w=100) + g)
    b += note(2, 676, ["替わるのは a 系だけ。", "b 系と c 系の接続先は動かない。", "INH を H にすると 3 系統とも開く。"])
    return board(952, "選択線を変えると、何本が替わるか", "共通端子を左、接続先を右にそろえた。金の線が、いま通じている経路。",
                 b, [WIDTH_NOTE, "経路は双方向なので矢印を付けていない。0〜7 や ax は接続先の名前で、ピン番号ではない。"])


# ---------- 4. 並列入力をいつ取り込むか（4014・4021） ----------
def shift_capture():
    xs, w = cols(3)
    LOADED, SHIFTED, EMPTY = "LLLLLLLH", "—LLLLLLL", "————————"
    def reg(stages):
        s = T(16, 122, "段", fill=SILK3)
        for k, v in enumerate(stages):
            x = 40 + k * 32
            last = k == 7
            s += T(x + 14, 122, str(k + 1), fill=SILK2 if last else SILK3, em=True, anchor="middle")
            s += R(x, 130, 28, 28, GOLD if v == "H" else PANEL2 if v == "L" else "none", SILK if last else LINE, 2 if last else 1, 4, "" if v != "—" else "3 3")
            s += T(x + 14, 149, v, fill=IC if v == "H" else SILK if v == "L" else SILK3, em=True, anchor="middle")
        return s
    def body(sel, ck, c1, c2, stages, note):
        q = stages[7]
        return (chip(12, 48, "並列選択", sel, changed=c1, w=136) + chip(160, 48, "クロック", ck, changed=c2, w=136) + reg(stages)
                + T(16, 196, "Q8", 18, fill=SILK2, em=True) + T(52, 198, q, 24, fill=GOLD if q == "H" else SILK, em=True) + T(84, 194, note, fill=SILK2))
    A = [("選択を H にする", "H", "まだ", True, False, EMPTY, "まだ取り込まない"), ("クロックを立ち上げる", "H", "↑", False, True, LOADED, "立ち上がりで取り込む"),
         ("選択を L、次の ↑", "L", "↑", True, True, SHIFTED, "第7段の L が出る")]
    B = [("選択を H にする", "H", "停止", True, False, LOADED, "立ち上がりを待たず取り込む"), ("シフトの前に読む", "H", "停止", False, False, LOADED, "先頭ビットはここで記録"),
         ("選択を L、次の ↑", "L", "↑", True, True, SHIFTED, "第7段の L が出る")]
    b = ""
    for y, part, real, tag, rows in ((132, "4014", "CD4014BE（TI、PDIP-16）", "並列入力を、クロックの立ち上がりで取り込む（同期）", A),
                                      (424, "4021", "CD4021BE（TI、PDIP-16）", "並列入力を、クロックを待たずに取り込む（非同期）", B)):
        b += band(y, part, real, tag)
        for i, (t, *a) in enumerate(rows):
            b += cell(xs[i], y + 44, w, 216, i + 1, t, body(*a))
    return board(790, "並列入力を、いつ取り込むか", "並列入力は第8段だけ H、ほかは L。太い枠の第8段が、出力 Q8 に出る。",
                 b, [WIDTH_NOTE, "— は、この例で値を決めていない段。初期化していない状態の値は描いていない。"])


FIGS = {"BusTurnaround": (bus_turnaround, ROOT, "usage_bus_turnaround"), "DisplayLatch": (display_latch, R4000, "usage_display_latch"),
        "SwitchPath": (switch_path, R4000, "usage_switch_path"), "ShiftCapture": (shift_capture, R4000, "usage_shift_capture")}

def main():
    chrome = os.environ.get("CHROME_PATH") or next((p for p in map(shutil.which, ("chrome", "google-chrome", "chromium", "msedge")) if p), None)
    if not chrome or not os.path.exists(chrome):
        sys.exit("Chrome か Edge が見つからない。環境変数 CHROME_PATH に実行ファイルを指定する")
    ART.mkdir(parents=True, exist_ok=True)
    for name, (fn, repo, png) in FIGS.items():
        if len(sys.argv) > 1 and name not in sys.argv[1:]:
            continue
        doc = fn()
        assert "None" not in doc, name  # 値の渡し忘れが文字として紛れ込んでいない
        (ART / f"{name}.dc.html").write_text(doc, encoding="utf-8")
        if not repo.exists():
            print(f"{name}: {repo.name} の作業コピーが無いので PNG を飛ばす"); continue
        h = int(doc.split('height="')[1].split('"')[0])
        page = ART / f"{name}.html"
        inner = doc.replace("<x-dc>", "").replace("</x-dc>", "").replace("<helmet>", "").replace("</helmet>", "")
        page.write_text(f'<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>html,body{{margin:0;background:transparent}}</style></head><body>{inner}</body></html>', encoding="utf-8")
        out = repo / "docs/design/images" / f"{png}.png"
        subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--default-background-color=00000000",
                        f"--window-size={W},{h}", f"--screenshot={out}", page.as_uri()], check=True, capture_output=True)
        page.unlink()
        print(name, h, out.relative_to(repo.parent), out.stat().st_size)

if __name__ == "__main__":
    main()
