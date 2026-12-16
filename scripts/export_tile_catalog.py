#!/usr/bin/env python3
"""
export_tile_catalog.py — Specimen Tile の一覧と接点ごとの実装内容を JSON に書き出す。

pcb-demo/_carrier/tiles/ にある基板について、pinspec と generate_specimen_tile.py のセル割り当てから
「接点 → IC ピン・ピン名・方向・セル種別・部品のリファレンス・LED の色と点灯条件」をまとめる。
基板を使う側（展示・資料）がフォルダ構成や生成器の規則を読み解かずに済むようにするためのデータ。

実行（標準の Python でよい。pcbnew は不要）:
  python3 scripts/export_tile_catalog.py            # pcb-demo/_carrier/tiles/index.json を書く
  python3 scripts/export_tile_catalog.py --check    # 既存の index.json と一致するか、BOM と矛盾しないかを調べる
"""
import csv
import json
import re
import sys
from pathlib import Path

import generate_specimen_tile as gt

ROOT = gt.ROOT
TILES = gt.CARRIER / "tiles"
OUT = TILES / "index.json"
SCHEMA_VERSION = 1
LED_COLOR = {"D": "red", "DW": "white"}


def natural(name):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", name)]


def rel(path):
    return path.relative_to(ROOT).as_posix()


def tile_entry(tile):
    parts = list(gt.SHARED_MUX_PARTS) if tile == gt.SHARED_MUX_TILE else [tile]
    loaded = [gt.load_part(part) for part in parts]
    p = loaded[0]
    for other in loaded[1:]:
        if (other["n"], other["names"], gt.components(other)) != (p["n"], p["names"], gt.components(p)):
            sys.exit(f"{tile}: 共通基板の型番どうしでピン表示または実装指定が一致しない")
    return describe_tile(tile, parts, p, TILES, ROOT)


def describe_tile(tile, parts, p, tiles, root):
    def rel(path):
        return path.relative_to(root).as_posix()

    comps = {ref: (kind, nets, dnp) for ref, kind, nets, dnp in gt.components(p)}
    kinds = gt.cells(p)
    n = p["n"]
    pin_of = {(i if i <= n // 2 else i + 20 - n): i for i in range(1, n + 1)}

    def led(k):
        kind, nets, _ = comps[f"D{k}"]
        # LED の 2 番パッド（アノード）が +5V ならプルアップ配線で、接点が L のとき点灯する（D18 / D29）
        return {"ref": f"D{k}", "resistor": f"R{k}", "color": LED_COLOR[kind],
                "lit_when": "L" if nets["2"] == "+5V" else "H"}

    contacts = []
    for k in range(1, 21):
        c = {"contact": k, "pin": pin_of.get(k)}
        if k in pin_of:
            c.update(name=p["names"][k], dir=p["dirs"][k], attr=list(p["attrs"].get(k, [])))
        if k == p["vcc"]:
            c["cell"] = "power"
        elif k == p["gnd"]:
            c["cell"] = "ground"
        elif kinds[k] == "io":
            c.update(cell="switch", switch=f"SW{k}", series_resistor=f"R{20 + k}")
            if p.get("input_pulldown"):
                c["pulldown_resistor"] = f"R{k}"
        elif kinds[k] == "out":
            c.update(cell="led", led=led(k))
        elif kinds[k] == "clk":
            c.update(cell="clock", push_switch=f"SWT{k}", pullup_resistor=f"RC{k}", capacitor=f"CK{k}",
                     schmitt_inverter=f"UG{k}", led=led(k))
        else:
            c["cell"] = "unused"
        contacts.append(c)

    populated = sorted((ref for ref, (kind, _, dnp) in comps.items() if not dnp and gt.PARTS[kind][3]), key=natural)
    return {
        "tile": tile,
        "parts": parts,
        "package_pins": n,
        "category": p["cat"],
        "description": p["desc"] if len(parts) == 1 else "Quad 2-to-1 multiplexer",
        "description_jp": p["desc_jp"] if len(parts) == 1 else "4回路 2対1マルチプレクサ",
        "board": rel(tiles / tile / f"{tile}_tile.kicad_pcb"),
        "schematic": rel(tiles / tile / f"{tile}_tile.kicad_sch"),
        "pinspec": [rel(tiles.parent / "pinspec" / f"{part}.json") for part in parts],
        "power": {"vcc_contact": p["vcc"], "gnd_contact": p["gnd"]},
        "assembled_refs": populated,
        "contacts": contacts,
    }


def build():
    tiles = sorted((d.name for d in TILES.iterdir() if (d / f"{d.name}_tile.kicad_pcb").exists()), key=natural)
    return {
        "schema_version": SCHEMA_VERSION,
        "generator": "scripts/export_tile_catalog.py",
        "socket": {
            "contacts": 20,
            "insertion": "pin i <= n/2 -> contact i; pin i > n/2 -> contact i + (20 - n)",
        },
        "cell_kinds": {
            "switch": "input: slide switch SWk drives the contact to +5V or GND through R(20+k)",
            "led": "output: LED Dk with Rk; lit_when tells the contact level that lights it",
            "clock": "clock input: push switch SWTk, RC filter RCk/CKk and Schmitt inverter UGk; LED Dk shows the contact",
            "unused": "no IC pin or NC pin; nothing assembled",
            "power": "VCC contact",
            "ground": "GND contact",
        },
        "tiles": [tile_entry(t) for t in tiles],
    }


def bom_refs(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return sorted((r for row in csv.DictReader(f) for r in row["Designator"].split(",")), key=natural)


def check(catalog):
    """(食い違いの一覧, BOM が無く実装部品を照合できなかったタイルの一覧)"""
    errors, unchecked = [], []
    if not OUT.exists() or json.loads(OUT.read_text(encoding="utf-8")) != catalog:
        errors.append(f"{rel(OUT)} が現在の pinspec・生成規則と一致しない（--check を外して再生成する）")
    for t in catalog["tiles"]:
        bom = TILES / t["tile"] / f"{t['tile']}_bom.csv"
        if not bom.exists():
            unchecked.append(t["tile"])
        elif bom_refs(bom) != t["assembled_refs"]:
            errors.append(f"{t['tile']}: assembled_refs が {rel(bom)} の Designator と一致しない")
    return errors, unchecked


def main():
    catalog = build()
    if "--check" in sys.argv[1:]:
        errors, unchecked = check(catalog)
        for e in errors:
            print(e, file=sys.stderr)
        print(f"{len(catalog['tiles'])} タイルを確認、問題 {len(errors)} 件、BOM が無く実装部品を未照合 {len(unchecked)} 件")
        if unchecked:
            print("未照合: " + " ".join(unchecked))
        sys.exit(1 if errors else 0)
    OUT.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(catalog['tiles'])} タイル -> {rel(OUT)}")


if __name__ == "__main__":
    main()
