"""KiCad 同梱 Python で実装 BOM・接点一覧と保存済み PCB のパッドを照合する。"""
import argparse
import csv
import json
import math
from pathlib import Path

import pcbnew


def check_vias(board, name, footprints):
    """実装面のパッド外接矩形とビア穴縁の間に公称 0.10 mm 以上を確保する。"""
    vias = [(v.GetPosition().x, v.GetPosition().y, v.GetDrillValue() / 2)
            for v in board.GetTracks() if isinstance(v, pcbnew.PCB_VIA)]
    for fp in footprints:
        for pad in fp.Pads():
            box = pad.GetBoundingBox()
            left, right = box.GetLeft(), box.GetRight()
            top, bottom = box.GetTop(), box.GetBottom()
            for x, y, radius in vias:
                distance = math.hypot(max(left - x, 0, x - right), max(top - y, 0, y - bottom)) - radius
                if distance < pcbnew.FromMM(0.10):
                    raise ValueError(f"{name}: {fp.GetReference()}.{pad.GetNumber()} "
                                     f"via hole gap {distance / pcbnew.FromMM(1):.3f} mm")


def check_legend(board, path, tile):
    """新版のプロジェクト設定と、実際に印字される端子名の順番を照合する。"""
    project = json.loads(path.with_suffix(".kicad_pro").read_text(encoding="utf-8"))
    rules = project["board"]["design_settings"]["rules"]
    if rules["min_text_height"] < 1 or rules["min_text_thickness"] < 0.15:
        raise ValueError(f"{path}: insufficient text limits")
    if not path.with_suffix(".kicad_dru").is_file():
        raise ValueError(f"{path}: missing silkscreen rule")

    labels = [t for t in board.GetDrawings()
              if isinstance(t, pcbnew.PCB_TEXT) and t.GetLayer() == pcbnew.F_SilkS]
    for top in (False, True):
        row = [t for t in labels if (t.GetPosition().y < pcbnew.FromMM(2) if top
                                    else t.GetPosition().y > pcbnew.FromMM(48))]
        actual = [t.GetText() for t in sorted(row, key=lambda t: t.GetPosition().x)]
        expected = [c["name"].replace("~{", "/").replace("}", "") for c in tile["contacts"]
                    if c["pin"] and (c["contact"] > 10) == top]
        if top:
            expected.reverse()
        if actual != expected:
            raise ValueError(f"{path}: contact labels {actual} != {expected}")


def audit(tile, via_gap, legend=False):
    name = tile["tile"]
    path = Path(tile["board"])
    board = pcbnew.LoadBoard(str(path.resolve()))
    components = {fp.GetReference(): fp for fp in board.GetFootprints()}
    bom = {}
    with (path.parent / f"{name}_bom.csv").open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            for ref in row["Designator"].split(","):
                if ref in bom:
                    raise ValueError(f"{name}: duplicate {ref}")
                bom[ref] = row["Comment"], row["LCSC Part #"], row["Footprint"]
    actual = {r: (fp.GetValue(), fp.GetFieldText("LCSC Part #"),
                  f"{fp.GetFPID().GetLibNickname()}:{fp.GetFPID().GetLibItemName()}")
              for r, fp in components.items() if not fp.IsDNP() and fp.GetAttributes() & pcbnew.FP_SMD}
    if actual != bom or sorted(actual) != sorted(tile["assembled_refs"]):
        raise ValueError(f"{name}: PCB/BOM/index mismatch {actual.items() ^ bom.items()}")
    if any(components[r].GetLayer() != pcbnew.F_Cu for r in actual):
        raise ValueError(f"{name}: bottom SMD")

    if legend:
        check_legend(board, path, tile)
    if via_gap:
        check_vias(board, name, (components[r] for r in actual))

    def net(ref, pad, expected):
        got = [p.GetNetname() for p in components[ref].Pads() if p.GetNumber() == str(pad)]
        if not got or set(got) != {expected}:
            raise ValueError(f"{name}: {ref}.{pad} {got} != {expected}")

    for ref in ("J1", "C1"):
        net(ref, 1, "+5V")
        net(ref, 2, "GND")
    for c in tile["contacts"]:
        k = c["contact"]
        signal = f"/P{k}"
        net("U1", k, {"power": "+5V", "ground": "GND"}.get(c["cell"], signal))
        if c["cell"] == "switch":
            net(c["switch"], 1, "+5V")
            net(c["switch"], 2, f"/SWC{k}")
            net(c["switch"], 3, "GND")
            net(c["series_resistor"], 1, f"/SWC{k}")
            net(c["series_resistor"], 2, signal)
            if "pulldown_resistor" in c:
                net(c["pulldown_resistor"], 1, "GND")
                net(c["pulldown_resistor"], 2, signal)
        if c["cell"] == "clock":
            rc = f"/CLKR{k}"
            net(c["push_switch"], 1, "GND")
            net(c["push_switch"], 2, rc)
            net(c["pullup_resistor"], 1, "+5V")
            net(c["pullup_resistor"], 2, rc)
            net(c["capacitor"], 1, rc)
            net(c["capacitor"], 2, "GND")
            for pad, dest in enumerate((rc, "GND", signal, "+5V"), 2):
                net(c["schmitt_inverter"], pad, dest)
        if "led" in c:
            led = c["led"]
            low = led["lit_when"] == "L"
            net(led["ref"], 1, f"/LA{k}" if low else "GND")
            net(led["ref"], 2, "+5V" if low else f"/LA{k}")
            signal_pad = 1 if c["cell"] == "clock" else 2
            net(led["resistor"], signal_pad, signal)
            net(led["resistor"], 3 - signal_pad, f"/LA{k}")
    return len(actual)


if __name__ == "__main__":
    tiles = json.loads(Path("pcb-demo/_carrier/tiles/index.json").read_text(encoding="utf-8"))["tiles"]
    by_name = {tile["tile"]: tile for tile in tiles}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--via-gap", action="store_true", help="旧版に未適用のビア穴間隔も検査する")
    parser.add_argument("--legend", action="store_true", help="新版のシルク制約と端子表示を検査する")
    parser.add_argument("names", nargs="*")
    args = parser.parse_args()
    names = args.names or list(by_name)
    count = sum(audit(by_name[n], args.via_gap, args.legend) for n in names)
    print(f"{len(names)} boards, {count} assembled SMDs: OK")
