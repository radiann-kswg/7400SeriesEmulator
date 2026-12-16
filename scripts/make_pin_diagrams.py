"""両 Collection の照合記録から「ピン配置と配線」の節を書く。--write を省略すると差分検査。

節の挿絵は Claude Design で清書した pinout.png（構造資料の pins.png と同じ画像）。
draw() の SVG は照合記録を目で確かめるための下書きで、ファイルには書き出さない。
"""
import argparse
import json
import re
import unicodedata
from datetime import date
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
ROLES = dict(input="入力", output="出力", tri_state="出力", open_collector="出力", open_drain="OD",
             inout="入出力", analog="ANA", power="電源", ground="基準", nc="NC", other="専用")
GOLD, BLUE, WHITE, LIGHT = "#ffcd72", "#87e4ed", "#f6faf4", "#b7d5c7"
PANEL = "#0a3028"
HEAD = "## ピン配置と配線"
FIGURE = "pinout.png"
END = "<!-- /pinout -->"


def read(path):
    return path.read_text(encoding="utf-8")


def load(path):
    return json.loads(read(path))


def width(text):
    return sum(2 if unicodedata.east_asian_width(c) in "WFA" else 1 for c in text)


def wrap(text, limit):
    line = ""
    for token in re.findall(r"[A-Za-z0-9_./'+−=-]+|.", text):
        if width(line + token) > limit and line and token not in "、。）」":
            yield line.rstrip()
            line = ""
        line += token
    if line:
        yield line.rstrip()


def parse(record):
    if not 85 <= record["confidence"] <= 100 or not isinstance(record["page"], int) or record["page"] <= 0:
        raise ValueError("頁・信頼度を確認")
    date.fromisoformat(record["checked"])
    if not all(record.get(key) for key in ("manufacturer", "variant", "package", "document", "url")):
        raise ValueError("品種と出典が必要")
    if not record["url"].startswith("https://") or "#" in record["url"]:
        raise ValueError("頁を除いた出典URLが必要")
    package = record["package"]
    size = re.fullmatch(r"([PC]?DIP|QUIP)-(\d+)(?:（[^）]+）)?", package)
    if not size or int(size[2]) % 2 or (size[1] == "QUIP" and size[2] != "48"):
        raise ValueError(f"DIP または QUIP の端子数を確認 {package}")
    capacity = int(size[2])

    def location(number):
        i = int(number)
        if i < 1 or i > capacity:
            raise ValueError(f"端子番号を確認 {number}")
        return i

    pins = {}
    for field in record["pins"].split():
        number, name, role = field.split(":")
        i = location(number)
        if i in pins or not name or role not in ROLES:
            raise ValueError(f"端子の重複・範囲・役割を確認 {field}")
        pins[i] = (name, role)
    unresolved = set(record.get("unresolved", []))
    if unresolved != {i for i, (name, _) in pins.items() if name.endswith("*")}:
        raise ValueError("保留中の信号名と端子番号を確認")
    wires = []
    for wire in record["wires"]:
        group, text = wire.split("|")
        ids = [location(k) for k in group.split(",")]
        if (len(ids) != len(set(ids)) or not text.strip()
                or any(i not in pins or i in unresolved or pins[i][1] == "nc" for i in ids)):
            raise ValueError(f"対象端子を確認 {wire}")
        wires.append((ids, text))
    if not pins or not wires:
        raise ValueError("端子と配線例が必要")
    if not {"power", "ground"} <= {role for name, role in pins.values()}:
        raise ValueError("電源・基準端子を確認")
    return pins, wires, len(pins) == capacity


def draw(record):
    pins, wires, complete = parse(record)
    pn = record["part"]
    # 同じ線に束ねず、配線欄と端子を英字で対応させる。
    letters = {}
    notes = []
    for idx, (numbers, message) in enumerate(wires):
        tag = chr(65 + idx)
        for number in numbers:
            letters.setdefault(number, []).append(tag)
        lines = list(wrap(" · ".join(map(str, numbers)), 34))
        notes.append((tag, lines, list(wrap(message, 40))))
    rails = [f"{n} {s}" for n, (s, role) in sorted(pins.items()) if role in ("power", "ground")]
    if record.get("unresolved"):
        notes.append(("", ["IN* の入力記号は保留"], ["端子表と接続図で順序が異なる"]))
    if rails:
        notes.append(("", ["電源・基準端子"], list(wrap("   /   ".join(rails), 40))))
    quip = record["package"].startswith("QUIP-")
    rows = (len(pins) + 1) // 2
    note_height = sum(21 + 28 * (len(a) + len(b)) for _, a, b in notes)
    pitch = min(62, max(42, (note_height - 16) // rows))
    height = 182 + max(rows * pitch + 14, note_height)
    title = f"{pn}　{record['variant']}　{record['package']}"
    desc = "。".join(f"{','.join(map(str, ids))} 番　{msg}" for ids, msg in wires)
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="1128" height="{height}" '
           f'viewBox="0 0 1128 {height}" role="img" aria-labelledby="title desc">',
           f'<title id="title">{escape(title)} のピン配置と配線例</title>',
           f'<desc id="desc">{escape(desc)}</desc>',
           '<style>text{font-family:"BIZ UDPGothic","Yu Gothic UI","Noto Sans CJK JP",sans-serif;'
           'font-weight:600;font-variant-numeric:tabular-nums}</style>']
    put = svg.append

    def box(x, y, w, h, color, r=5):
        put(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{color}"/>')

    def label(x, y, txt, size=22, color=WHITE, align="start", room=0):
        txt = str(txt)
        if room:
            size = min(size, int(room / (max(1, width(txt)) * .62)))
        if size < 12:
            raise ValueError(f"図の表示幅を確認 {txt}")
        put(f'<text x="{x}" y="{y + round(size * .34)}" font-size="{size}" fill="{color}" '
            f'text-anchor="{align}">{escape(txt)}</text>')

    def badge(x, y, text):
        length = max(28, 14 * len(text) + 8)
        box(x - length // 2, y - 14, length, 28, GOLD, 7)
        label(x, y, text, 19, PANEL, "middle")

    box(0, 0, 1128, height, "#104437", 18)
    for x in (22, 1106):
        for y in (22, height - 22):
            put(f'<circle cx="{x}" cy="{y}" r="8" fill="#10271e" stroke="{GOLD}" stroke-width="4"/>')
    label(50, 38, pn, 27, GOLD, room=158)
    label(225, 38, record["manufacturer"] + "  " + record["variant"], 30, room=512)
    label(1080, 38, record["package"].split("、外形")[0], 24, BLUE, "end", 314)
    box(28, 76, 560, height - 126, PANEL, 12)
    box(604, 76, 496, height - 126, PANEL, 12)
    view = "上面・4 列千鳥配置" if quip else "上面から見る"
    if not complete:
        view = "照合した端子・形状は省略"
    label(52, 106, view, 21, LIGHT)
    label(563, 106, "端子と信号名", 19, BLUE, "end")
    label(630, 106, "配線例", 22)
    label(1071, 106, "英字で対象のピンを確認", 18, LIGHT, "end")
    start = (height + 84 - rows * pitch) // 2
    if complete:
        box(212, start, 192, rows * pitch, "#8fa99e", 11)
        box(214, start + 2, 188, rows * pitch - 4, "#152022", 10)
        put(f'<path d="M296 {start} a12 10 0 0 0 24 0" fill="{PANEL}" stroke="#8fa99e" stroke-width="2"/>')
        put(f'<circle cx="227" cy="{start + 12}" r="4" fill="{WHITE}"/>')
    for i, n in enumerate(sorted(pins)):
        side = 1 if i >= rows else -1
        row = len(pins) - 1 - i if complete and side == 1 else i % rows
        y = start + row * pitch + pitch // 2
        name, role = pins[n]
        direction = "start" if side > 0 else "end"
        color = BLUE if role in ("power", "ground") else LIGHT if role == "nc" else WHITE
        if not complete:
            box(310 if side > 0 else 211, y - 17, 95, 34, "#142925")
        label(308 + side * 67, y, n, 23, color, "middle", 37)
        label(308 + side * 27, y, ROLES[role], 15, LIGHT, "middle", 50)
        trace = GOLD if n in letters else BLUE if role in ("power", "ground") else "#a1c1b3"
        x = 308 + side * 96
        if quip and complete:
            # SN74S481 の上面図。先頭の対は内列、次の対は半ピッチ下の外列。
            pad = x + side * (28 if row % 2 else 8)
            put(f'<path d="M{x} {y}H{pad}" stroke="{trace}" stroke-width="3"/>')
            put(f'<circle cx="{pad}" cy="{y}" r="6" stroke="{trace}" stroke-width="3" fill="{PANEL}"/>')
        elif role != "nc":
            put(f'<path d="M{x} {y}h{side*33}" stroke="{trace}" stroke-width="3"/>')
            sign = -1 if role == "input" else 1 if role in ("output", "tri_state", "open_collector", "open_drain") else 0
            if sign:
                tip = x + side * (32 if sign > 0 else 2)
                put(f'<path d="M{tip} {y}l{-sign*side*10} -6v12Z" fill="{trace}"/>')
            else:
                put(f'<circle cx="{x+side*31}" cy="{y}" r="4" fill="{trace}"/>')
        mark = "".join(letters.get(n, []))
        room = 108 - 8 * max(0, len(mark) - 1)
        if width(name) > 14:
            split = min((j for j, ch in enumerate(name) if ch == "_"), key=lambda j: abs(j - len(name)/2))
            label(308 + side * 139, y - 9, name[:split + 1], 15, color, direction, room)
            label(308 + side * 139, y + 9, name[split + 1:], 15, color, direction, room)
        else:
            label(308 + side * 139, y, name, 22, color, direction, room)
        if mark:
            badge(308 + side * 256, y, mark)
    y = (height + 84 - note_height) // 2 + 21
    for tag, numbers, messages in notes:
        if tag:
            badge(646, y, tag)
        for line in numbers:
            label(677, y, line, 20, GOLD if tag else BLUE, room=392)
            y += 28
        for line in messages:
            label(677, y, line, 21, room=392)
            y += 28
        y += 21
    label(50, height - 25, "番号の列は参照先。端子同士の接続は配線例の記述に従う。", 17, WHITE)
    label(1078, height - 25, f"資料 {record['page']} 頁   /   下書き", 17, LIGHT, "end")
    return "\n".join(svg + ["</svg>", ""])


def section(record):
    pins, wires, complete = parse(record)
    variant = record["variant"]
    source = f"{record['manufacturer']} `{variant}`（{record['package']}）"
    url = f"{record['url']}#page={record['page']}"
    lines = [HEAD, "", f"{source} · [{record['document']}　{record['pages']}]({url})",
             "", f"[![{variant} の端子と配線例。{wires[0][1]}]({FIGURE})]({FIGURE})", "",
             f"端子図 · {record['checked']} 照合 · 読み取り信頼度 {record['confidence']}%"]
    if not complete:
        lines += ["", "掲載は照合済みの端子に限る。未掲載の端子の扱いは出典で確認する。"]
    if record.get("note"):
        lines += ["", record["note"]]
    lines += ["", "<details>", "<summary>端子名と配線例を文字で読む</summary>", "",
              "端子名は略記。反転記号の省略があるため、極性・未使用入力・負荷条件は上記資料で確認する。", ""]
    lines.extend(f"- {', '.join(map(str, ids))} 番　{msg}" for ids, msg in wires)
    lines += [""]
    for start in range(0, len(pins), 5):
        lines += ["　".join(f"{n} `{pins[n][0]}`" for n in sorted(pins)[start:start + 5]) + "<br>"]
    return "\n".join(lines + ["", "</details>", "", END, "", ""])


def update(text, record, reason=None):
    if END in text:
        before, after = text.split(END + "\n\n", 1)
        if before.count(HEAD) != 1 or "\n## " in before.split(HEAD)[1]:
            raise ValueError("端子図の区間を確認")
        text = before.split(HEAD)[0] + after
    if HEAD in text:
        raise ValueError("既存の見出しを確認")
    start = text.index("\n## ", text.index("## 資料を開く")) + 1
    block = section(record) if record else f"{HEAD}\n\n{reason}\n\n{END}\n\n"
    text = text[:start] + block + text[start:]
    text = text.replace("機能の概要と掲載箇所を目視。パッケージ別の配線や電気特性は未照合。",
                        "機能の概要と掲載箇所を目視。端子の照合範囲は次節に記載。")
    if record and parse(record)[2] and not record.get("unresolved"):
        stamp = (f"- [x] **ピン配置**（上の端子図に示した {record['variant']} に限る。"
                 f"{record['checked']} 照合、読み取り信頼度 {record['confidence']}%）")
        text = re.sub(r"^- \[[ x]\] \*\*ピン配置\*\*（(?:DIP/SOIC/TSSOP など|上の端子図に示した [^\n]+)）$",
                      lambda _: stamp, text, flags=re.MULTILINE)
    else:
        text = re.sub(r"^- \[x\] \*\*ピン配置\*\*（上の端子図に示した [^\n]+）$",
                      "- [ ] **ピン配置**（DIP/SOIC/TSSOP など）", text, flags=re.MULTILINE)
    return text


def check_package(item, record):
    # isDIP は汎用型番に対する存在判定。DIP ありでも QUIP の併売はあり得る。
    if "isDIP" not in item:
        return
    flag = item["isDIP"]
    if flag is True or (flag is None and record["package"].startswith("QUIP-")):
        return
    raise ValueError(f"isDIP={flag} と {record['variant']} {record['package']} の出典を照合")


def pin_records(base):
    records = load(base / "docs/design/pinouts.json")
    indexed = {r["part"]: r for r in records}
    if len(indexed) != len(records):
        raise ValueError("型番の重複")
    cmos = (base / "overview/4000_series_ic_overview.json").exists()
    if cmos:
        sources = {s["PartNumber"]: s["Sources"][0] for s in load(base / "datasheets/datasheet_sources.json")}
        for pn, record in indexed.items():
            s = sources[pn]
            defaults = dict(variant=s["ExactPartNumber"], manufacturer=s["Manufacturer"],
                            package=s["Package"], document=s["DocumentId"], checked=s["AccessedOn"],
                            url=s["Url"].split("#")[0])
            indexed[pn] = defaults | record
    return cmos, indexed


def outputs(base):
    cmos, indexed = pin_records(base)
    pending = load(base / "docs/design/pinout_pending.json")
    if pending.keys() & indexed.keys() or not all(pending.values()):
        raise ValueError("保留と作図済みの重複または理由なし")
    series = "4000" if cmos else "7400"
    master = load(base / f"overview/{series}_series_ic_overview.json")
    if {r["PartNumber"] for r in master} != indexed.keys() | pending.keys():
        raise ValueError("公開マスターとの過不足")
    for item in master:
        pn = item["PartNumber"]
        folder = base / "usage" / ("parts" if cmos else item["Category"]) / pn
        record = indexed.get(pn)
        try:
            if record:
                check_package(item, record)
                yield folder / FIGURE, None
            if not cmos:
                path = folder / f"{pn}.md"
                yield path, update(read(path), record, pending.get(pn))
        except (ValueError, KeyError) as e:
            raise ValueError(f"{pn} {e}") from e


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true", help="差分を検査（既定）")
    args = parser.parse_args()
    files = dict(outputs(args.root))
    figures = {p for p, s in files.items() if s is None}
    usage = args.root / "usage"
    extra = (set(usage.glob(f"*/*/{FIGURE}")) - figures) | set(usage.glob("*/*/pinout.svg"))
    if extra:
        raise ValueError(f"対象外の端子図を確認 {sorted(extra)}")
    # 清書の PNG はこのスクリプトでは描かない。無いものは書き出し待ちとして示す。
    missing = sorted(p for p in figures if not p.is_file())
    for path in missing:
        print("清書待ち", path)
    stale = [p for p, s in files.items() if s is not None and (not p.is_file() or read(p) != s)]
    for path in stale:
        if args.write:
            path.write_text(files[path], encoding="utf-8")
        else:
            print(path)
    print(f"図 {len(figures)} 件（清書待ち {len(missing)} 件）、{'更新' if args.write else '差分'} {len(stale)} 件")
    return bool(missing or (stale and not args.write))


if __name__ == "__main__":
    raise SystemExit(main())
