"""照合記録の動作例を静止図にする。使い方は docs/design/usage.md。"""

import argparse
from functools import lru_cache
from io import BytesIO
from pathlib import Path
import re

from PIL import Image, ImageDraw, ImageFont

from pcb_style import BOARD, PANEL, SILK, SILK2, LINE, GOLD, TIN, IC

ROOT = Path(__file__).resolve().parents[1]
FONT = ROOT / "third_party/fonts"
PAPER = "#f8fcf3"
SOCKET = "#0c2d24"
GRID = "#376c51"
CHANNELS = {"4017": 10, "4022": 8, "4028": 10, "4051": 8, "4052": 4, "4053": 2, "4067": 16}
W = 1128
LEFT = 272
RIGHT = W - 42
PITCH = 78
TOP = 142
COLORS = {"I": GOLD, "C": TIN, "O": GOLD}
LABELS = {"I": "入力", "C": "操作", "O": "観測"}


@lru_cache(None)
def font(name, size):
    path = FONT / name / "fonts/ttf" / (name + ".ttf")
    if not path.is_file():
        raise FileNotFoundError(f"図用フォントを取得してください。{path.relative_to(ROOT)}")
    return ImageFont.truetype(str(path), size * 2, layout_engine=ImageFont.Layout.BASIC)


@lru_cache(None)
def supported(name, char):
    face = font(name, 24)
    return bytes(face.getmask(char)) != bytes(face.getmask(chr(0xffff)))


def specs(path):
    """型番|表題|段階名,...|種別:信号名:値,...|...|!補足（任意）"""
    seen = set()
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line or line.startswith("#"):
            continue
        try:
            part, title, steps, *signals = line.split("|")
            steps = steps.split(",")
            note = signals.pop()[1:] if signals and signals[-1].startswith("!") else ""
            rows = []
            for signal in signals:
                kind, label, values = signal.split(":")
                values = values.split(",")
                if kind not in COLORS or len(values) != len(steps) or not all([label, *values]):
                    raise ValueError(signal)
                rows.append((kind, label, values))
            kinds = {k for k, _, _ in rows}
            if (not re.fullmatch(r"(?:74x[0-9]{2,5}|4[0-9]{3,4})", part)
                    or part in seen or not title or not all(steps) or not 2 <= len(steps) <= 5
                    or not 2 <= len(rows) <= 5 or "O" not in kinds or not kinds & {"C", "I"}):
                raise ValueError(part)
        except ValueError as error:
            raise ValueError(f"{path}:{number} {line}") from error
        seen.add(part)
        yield part, title, steps, rows, note


def notes(root):
    if (root / "usage/parts").is_dir():
        files = (root / "usage/parts").glob("*/verification.md")
        pattern = r"汎用型番・メーカー・実型番[^\n`]*`([^`]+)`"
    else:
        files = (root / "usage").glob("*/74x*/74x*.md")
        pattern = r"\*\*動作例の照合\*\*[^\n`]*`([^`]+)`"
    result = {}
    for path in files:
        text = path.read_text(encoding="utf-8")
        match = re.search(pattern, text)
        if match:
            if path.parent.name in result:
                raise ValueError(f"型番の重複 {path}")
            result[path.parent.name] = (path, match[1], text)
    return result


def coords(points):
    return [round(n * 2) for n in points]


class Board:
    def __init__(self, part, exact, title, steps, rows, note):
        self.part = part
        self.width = (RIGHT - LEFT) / len(steps)
        height = TOP + PITCH * len(rows) + 68
        self.image = Image.new("RGB", (2 * W, 2 * height), BOARD)
        self.d = ImageDraw.Draw(self.image)
        self.d.fontmode = "1"
        self.header(exact, title)
        self.rect(28, 84, W - 28, height - 57, PANEL)
        self.text(54, 113, "信号と操作", SILK2, 24, 200, "l")
        for j, step in enumerate(steps):
            x = LEFT + j * self.width
            self.text(x + self.width / 2, 113, step, PAPER, 24, self.width - 14)
            if j:
                self.line((x - 8, 107, x - 2, 113, x - 8, 119), LINE, 2)
        for i, (kind, name, values) in enumerate(rows):
            self.row(TOP + i * PITCH, kind, name, values)
        for x in (24, W - 24):
            for y in (24, height - 24):
                self.dot(x, y, 10, GOLD)
                self.dot(x, y, 6, SOCKET)
        self.line((53, height - 28, 87, height - 28), SILK2, 2)
        self.line((80, height - 34, 87, height - 28, 80, height - 22), SILK2, 2)
        self.text(100, height - 28, note or "固定条件と操作の順序は本文を参照", SILK2, 18, 615, "l")
        self.text(W - 53, height - 28, "動作例  /  横幅は時間を表さない", SILK2, 18, 490, "r")

    def rect(self, x1, y1, x2, y2, color):
        self.d.rectangle(coords((x1, y1, x2, y2)), fill=color)

    def line(self, points, color, width=2):
        self.d.line(coords(points), fill=color, width=round(2 * width), joint="curve")

    def dot(self, x, y, r, color):
        self.d.ellipse(coords((x - r, y - r, x + r, y + r)), fill=color)

    def text(self, x, y, s, color, size, available, anchor="m"):
        chip = "x8y12pxDenkiChip"
        body = "x12y12pxMaruMinya"
        name = chip if s.isascii() or s in ("↑", "↓", "—") else body
        if not all(supported(name, c) for c in s):
            raise ValueError(f"{self.part} 使用できない文字 {s!r}")
        while size >= 18:
            face = font(name, size)
            length = face.getlength(s)
            if length <= available * 2:
                break
            size -= 6
        else:
            raise ValueError(f"{self.part} 表示幅超過 {s!r} ({available})")
        x = round(x * 2 - {"m": length / 2, "r": length, "l": 0}[anchor])
        self.d.text((x, round(2 * y)), s, fill=color, font=face, anchor="lm")

    def header(self, exact, title):
        self.rect(52, 19, 257, 69, IC)
        self.dot(64, 31, 3, SILK2)
        self.text(155, 44, self.part, PAPER, 30, 169)
        self.text(281, 43, title, PAPER, 30, 546, "l")
        self.text(W - 53, 43, exact, SILK, 24, 237, "r")

    def row(self, y, kind, name, values):
        color = COLORS[kind]
        cy = y + PITCH / 2
        if kind == "O":
            self.rect(28, y, W - 28, y + PITCH, SOCKET)
        self.line((43, y, RIGHT, y), GRID, 1)
        label = "参考" if name.startswith("内部") else LABELS[kind]
        if name != label:
            self.text(45, cy, label, color, 18, 42, "l")
        else:
            self.line((51, cy, 80, cy), color, 2)
            self.dot(81, cy, 4, color)
        self.text(100, cy, name, PAPER, 24, LEFT - 112, "l")
        positions = [LEFT + j * self.width for j in range(len(values) + 1)]
        for x in positions:
            self.line((x, y, x, y + PITCH), GRID, 1)
        if set(values) <= {"L", "H", "Z"}:
            self.trace(cy, values, positions, color)
            return
        for x, val in zip(positions, values):
            center = x + self.width / 2
            if (name not in {"表示", "表示値", "内部の値", "入力数", "H の出力"}
                    and not (name == "計数値" and self.part in {"74x92", "4029"})
                    and re.fullmatch("[01LH]{2,12}", val)):
                self.bits(center, cy, val, color)
            elif self.part in {"4511", "4026", "4033", "40110"} and name == "表示":
                self.digit(center, cy, val)
            elif val in {"b・c", "a～g", "a〜g"} and name in ("Lの出力", "Hの出力"):
                self.digit(center - 8, cy, "1" if val == "b・c" else "8", val)
            elif kind == "O" and self.part.removeprefix("74x") in CHANNELS and val != "順に進む" and (
                name in ("H の出力", "H の位置", "選択位置", "共通端子", "X", "Y", "a 系", "b 系", "c 系")
                or name.endswith("の接続先")
            ):
                self.channel(center, cy, val)
            elif (self.part == "74x245" and name == "転送結果"
                   and val in {"BにAの値", "解放", "AにBの値"}):
                self.bus(center, cy, val)
            elif val in ("↑", "↓"):
                sign = 1 if val == "↑" else -1
                self.line((center - 32, cy + sign * 17, center, cy + sign * 17,
                           center, cy - sign * 17, center + 32, cy - sign * 17), color, 3)
                self.line((center - 8, cy + sign * 4, center, cy - sign * 4,
                           center + 8, cy + sign * 4), color, 3)
            else:
                self.text(center, cy, val, SILK2 if val == "—" else color, 30, self.width - 16)

    def trace(self, cy, values, positions, color):
        prev = None
        for j, val in enumerate(values):
            x, end = positions[j:j + 2]
            level = cy + {"H": -21, "L": 21, "Z": 0}[val]
            if prev is not None:
                self.line((x, prev, x, level), color, 3)
            mid = (x + end) / 2
            if val == "Z":
                for a, b in [(x, mid - 25), (mid + 25, end)]:
                    while a < b:
                        self.line((a, cy, min(a + 8, b), cy), SILK2, 2)
                        a += 14
                self.text(mid, cy, "Z", SILK, 30, 45)
            else:
                self.line((x, level, end, level), color, 3)
                self.text(mid, cy + (6 if val == "H" else -6), val, color, 30, 44)
            prev = level

    def bits(self, cx, cy, word, color):
        step = min(38, (self.width - 14) / len(word))
        if step < 19:
            self.text(cx, cy, word, color, 24, self.width - 12)
            return
        for j, bit in enumerate(word):
            x = cx + step * (j + 0.5 - len(word) / 2)
            high = bit in "1H"
            self.d.rounded_rectangle(coords((x - step / 2 + 2, cy - 21, x + step / 2 - 2, cy + 21)),
                                     radius=7, fill=color if high else PANEL, outline=color, width=2)
            self.text(x, cy, bit, SOCKET if high else color, 24, step - 5)

    def digit(self, cx, cy, value, label=None):
        enabled = {"0": "abcdef", "1": "bc", "2": "abdeg", "8": "abcdefg",
                   "9": "abcdfg", "消灯": ""}[value]
        x = cx - (35 if value == "消灯" or label else 20)
        for seg, (a, b, c, d) in zip("abcdefg", [
                (-11,-26,11,-26), (14,-23,14,-3), (14,3,14,23), (-11,26,11,26),
                (-14,3,-14,23), (-14,-23,-14,-3), (-11,0,11,0)]):
            self.line((x + a, cy + b, x + c, cy + d), GOLD if seg in enabled else GRID, 5)
        self.text(x + 34, cy, label or value, PAPER, 24, 90, "l")

    def bus(self, cx, cy, val):
        self.text(cx - 62, cy, "A", SILK, 24, 28)
        self.text(cx + 62, cy, "B", SILK, 24, 28)
        if val == "解放":
            self.text(cx, cy, val, SILK2, 24, 78)
        else:
            tip = cx + (37 if val == "BにAの値" else -37)
            self.line((cx - 37, cy, cx + 37, cy), GOLD, 3)
            back = tip + (10 if tip < cx else -10)
            self.line((back, cy - 9, tip, cy, back, cy + 9), GOLD, 3)

    def channel(self, cx, cy, val):
        count = CHANNELS[self.part.removeprefix("74x")]
        number = re.search("[0-9]+", val)
        if number:
            index = int(number[0])
        elif self.part == "4053" and re.fullmatch("[abc][xy]", val):
            index = "xy".index(val[1])
        elif val in ("遮断", "開放", "なし"):
            index = None
        else:
            raise ValueError(f"{self.part} 不明な選択先 {val}")
        if index is not None and not 0 <= index < count:
            raise ValueError(f"{self.part} 選択番号が範囲外 {val}")
        step = min(23, (self.width - 18) / count)
        for i in range(count):
            x = cx + (i - (count - 1) / 2) * step
            self.dot(x, cy - 15, min(5, step * 0.39), GOLD if i == index else GRID)
            if i == index:
                self.line((x, cy - 10, x, cy - 4, cx, cy + 4), GOLD, 2)
        self.text(cx, cy + 20, val, GOLD, 24, self.width - 12)

    def png(self):
        stream = BytesIO()
        self.image.convert("P", palette=Image.Palette.ADAPTIVE, colors=32).save(stream, "PNG")
        return stream.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT, help="対象の Collection のルート")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--apply", action="store_true", help="変更された PNG のみ書き出す")
    mode.add_argument("--check", action="store_true", help="画像・型番ページと照合する（既定）")
    args = parser.parse_args()
    root = args.root
    records = notes(root)
    source = list(specs(root / "scripts/usage_diagrams.txt"))
    missing = set(records) ^ {s[0] for s in source}
    if not records or missing:
        raise SystemExit(f"動作例と図の型番が一致しません {sorted(missing)}")
    changed = []
    for part, title, steps, rows, note in source:
        path, exact, text = records[part]
        image = path.with_name("operation.png")
        alt = f"![{part}　{title}](operation.png)"
        if text.count("](operation.png)") != 1 or alt not in text:
            raise SystemExit(f"{path} の画像リンクを確認してください。{alt}")
        diagram = Board(part, exact, title, steps, rows, note)
        if image.exists():
            with Image.open(image) as original:
                if original.format == "PNG" and original.convert("RGB") == diagram.image:
                    continue
        changed.append(part)
        if args.apply:
            image.write_bytes(diagram.png())
    verb = "更新" if args.apply else "差分"
    print(f"動作例 {len(records)} 件、{verb} {len(changed)} 件")
    if changed and not args.apply:
        raise SystemExit(" ".join(changed))


if __name__ == "__main__":
    main()
