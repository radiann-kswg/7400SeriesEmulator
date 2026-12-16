"""構造資料の端子図、代替テキスト、出典頁と、Collection の使用例に載せた清書を照合する。PNG の図中の文字や線は別途目視する。"""
import argparse
from pathlib import Path

from make_pin_diagrams import FIGURE, ROOT, load, parse, pin_records, read


def figure_errors(row, text):
    pn = row["part"]
    pins, wires, _ = parse(row)
    names = "、".join(f"{n} 番 {name}" for n, (name, _) in sorted(pins.items()))
    examples = " ".join(
        f"{chr(65 + i)}（{'・'.join(map(str, ids))} 番）{message}。"
        for i, (ids, message) in enumerate(wires)
    )
    image = f"](../docs/design/images/parts/{pn}/pins.png)"
    figures = [line for line in text.splitlines() if line.startswith("![") and image in line]
    if len(figures) != 1:
        yield "画像の参照"
    else:
        alt = figures[0].split(image)[0]
        if row["variant"] not in alt or row["package"].split("（")[0] not in alt:
            yield "品種・外形"
        if names + "。" not in alt:
            yield "端子名・番号"
        if not alt.endswith(examples):
            yield "配線例"
    sources = [line for line in text.splitlines() if line.startswith("端子図:")]
    page = row["page"]
    if len(sources) != 1 or f"]({row['url']}#page={page}) PDF {page} 頁" not in sources[0]:
        yield "出典・頁"


def check(base, structure):
    _, rows = pin_records(base)
    own = set(rows)
    extra = structure / "docs/design/pinouts.json"
    if extra.exists():
        for row in load(extra):
            pn = row["part"]
            if pn in rows:
                raise ValueError(f"{pn} 端子原稿の重複")
            rows[pn] = row
    pending = load(base / "docs/design/pinout_pending.json")
    parts = structure / "parts"
    pages = {p.stem for p in parts.glob("*.md") if p.stem != "README"}
    images = {p.parent.name for p in (structure / "docs/design/images/parts").glob("*/pins.png")}
    if rows.keys() & pending.keys() or pages != rows.keys() | pending.keys():
        raise ValueError("対象の構造資料と端子原稿・保留型番の過不足を確認")
    errors = {}
    for pn, row in rows.items():
        problems = list(figure_errors(row, read(parts / f"{pn}.md")))
        if pn not in images:
            problems.append("PNG 未掲載")
        elif pn in own:
            # 使用例の「ピン配置と配線」は構造資料の端子図と同じ清書を載せる。
            shown = list((base / "usage").glob(f"*/{pn}/{FIGURE}"))
            pins = structure / "docs/design/images/parts" / pn / "pins.png"
            if len(shown) != 1 or shown[0].read_bytes() != pins.read_bytes():
                problems.append("使用例の清書")
        if problems:
            errors[pn] = problems
    for pn in images - rows.keys():
        errors[pn] = ["原稿のない PNG"]
    for pn in pending:
        if "/pins.png)" in read(parts / f"{pn}.md"):
            errors.setdefault(pn, []).append("対象外または保留中の参照")
    for pn, problems in errors.items():
        print(pn, "・".join(problems))
    print(f"原稿 {len(rows)} 件、PNG {len(images)} 件、対象外・保留 {len(pending)} 件、差分 {len(errors)} 件")
    return bool(errors)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT, help="Collection のルート")
    parser.add_argument("--structure", type=Path, required=True, help="対応する構造資料のルート")
    args = parser.parse_args()
    raise SystemExit(check(args.root, args.structure))
