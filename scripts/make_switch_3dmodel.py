#!/usr/bin/env python3
"""スライドスイッチ MSS12C02LS-BB2.0 の概形 3D モデル（STEP）を作る。

    pip install cadquery
    python scripts/make_switch_3dmodel.py

KiCad 標準ライブラリにこの部品の 3D モデルが無いため、フットプリントの寸法から自作する（REQUIREMENTS D40）。
外形 6.7 x 2.8 mm と端子・シールド脚の位置は Specimen.pretty のフットプリントに合わせた。
本体の高さ 1.4 mm、つまみの幅 1.3 x 1.2 mm・移動量は概形で、一次資料と照合していない。
干渉や高さの検討には使わず、3D 表示でスイッチの位置と向きを示す用途に限る。
つまみは接点 1 側（-X）に寄せた位置で作る。
"""
from pathlib import Path

import cadquery as cq

OUT = Path(__file__).resolve().parents[1] / "pcb-demo/_carrier/Specimen.3dshapes/SW_SPDT_Shouhan_MSS12C02LS.step"

BODY = (6.7, 2.8, 1.4)        # x, y, z
KNOB = (1.3, 1.2, 2.0)        # BB2.0 = つまみの高さ 2.0 mm
KNOB_X = -1.0
TERMINALS_X = (-2.25, 0.75, 2.25)   # フットプリントの y=-1.8 は KiCad の 3D では +Y
SHIELD = [(sx * 3.675, sy * 1.1) for sx in (-1, 1) for sy in (-1, 1)]


def build():
    body = cq.Workplane("XY").box(*BODY, centered=(True, True, False)).edges("|Z").fillet(0.15)
    knob = cq.Workplane("XY").workplane(offset=BODY[2]).center(KNOB_X, 0).box(*KNOB, centered=(True, True, False))
    legs = cq.Workplane("XY")
    for x in TERMINALS_X:
        legs = legs.union(cq.Workplane("XY").center(x, 1.8).box(0.5, 1.4, 0.15, centered=(True, True, False)))
    for x, y in SHIELD:
        legs = legs.union(cq.Workplane("XY").center(x, y).box(0.9, 0.5, 0.15, centered=(True, True, False)))
    asm = cq.Assembly(name="SW_SPDT_Shouhan_MSS12C02LS")
    asm.add(body, name="body", color=cq.Color(0.75, 0.75, 0.78))
    asm.add(knob, name="knob", color=cq.Color(0.08, 0.08, 0.08))
    asm.add(legs, name="legs", color=cq.Color(0.85, 0.75, 0.35))
    return asm


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    build().export(str(OUT))
    print(OUT)
