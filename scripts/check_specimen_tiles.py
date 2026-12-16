"""各 Collection のルートから指定した単体の ERC、DRC、等価性検査と BOM 出力を行う。"""
import argparse
import csv
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path


def check(part, cli, write_bom):
    folder = Path("pcb-demo/_carrier/tiles") / part
    stem = folder / f"{part}_tile"
    reports = Path(".temp/tile-check") / part
    reports.mkdir(parents=True, exist_ok=True)
    sch = stem.with_suffix(".kicad_sch")
    pcb = stem.with_suffix(".kicad_pcb")

    def run(output, *args):
        subprocess.run([cli, *args[:-1], "-o", output, args[-1]], check=True, stdout=subprocess.DEVNULL)

    flags = ("--severity-all", "--format", "json")
    run(reports / "erc.json", "sch", "erc", *flags, sch)
    run(reports / "drc.json", "pcb", "drc", *flags, "--schematic-parity", pcb)
    erc = json.loads((reports / "erc.json").read_text(encoding="utf-8"))
    drc = json.loads((reports / "drc.json").read_text(encoding="utf-8"))
    counts = [sum(len(sheet["violations"]) for sheet in erc["sheets"])]
    counts.extend(len(drc[key]) for key in ("violations", "unconnected_items", "schematic_parity"))
    print(f"{part} ERC/DRC/unconnected/parity: {counts}", flush=True)
    if any(counts):
        return False
    if write_bom:
        bom = reports / "bom.csv"
        run(bom, "sch", "export", "bom", "--fields", "Value,Reference,Footprint,LCSC Part #",
            "--labels", "Comment,Designator,Footprint,LCSC Part #", "--group-by", "Value,Footprint,LCSC Part #",
            "--sort-field", "Reference", "--ref-range-delimiter", "", "--exclude-dnp", sch)
        with bom.open(encoding="utf-8-sig", newline="") as f:
            rows = list(csv.DictReader(f))
        if not rows or any(not re.fullmatch(r"C[0-9]+", r["LCSC Part #"]) for r in rows):
            raise ValueError(f"{part}: 空の BOM または LCSC 番号が無い部品")
        if (folder / "ORDER.md").exists():
            print(f"{part}: ORDER.md があるため {bom} にのみ出力")
            return True
        (folder / f"{part}_bom.csv").write_text(bom.read_text(encoding="utf-8"), encoding="utf-8", newline="\n")
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("parts", nargs="+")
    parser.add_argument("--cli", default=os.getenv("KICAD_CLI", "kicad-cli"))
    parser.add_argument("--write-bom", action="store_true", help="全検査が通った単体の BOM を更新")
    options = parser.parse_args()
    for name in options.parts:
        if not re.fullmatch(r"74x[0-9]+|74x157_74x257|4[0-9]{3,4}", name):
            parser.error(name)
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda p: check(p, options.cli, options.write_bom), dict.fromkeys(options.parts)))
    raise SystemExit(0 if all(results) else 1)
