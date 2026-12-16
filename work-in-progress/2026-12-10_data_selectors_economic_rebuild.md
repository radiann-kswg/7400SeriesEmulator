# data_selectors の単体 Economic 4 設計再ビルド

## 発注構成とファイル

要件 D35 に基づき、単体 50 × 50 mm、2 層、厚さ 1.6 mm、上面 SMD の 4 設計で 5 型番を扱う。各行を JLCONE の `Single PCB`・`Different Design 1`・`Economic` として見積もり、4 件を同じ発注にまとめる。各設計は **PCB Qty 5、Assembly Qty 2**。合計は製造 20 枚、SMD 実装 8 枚、部品未実装 12 枚。ソケット U1 と給電ヘッダ J1 は手はんだする。

| 設計 | 実装済み基板の割当 | SMD 点数／枚 | Gerber・ドリル | BOM | CPL | チェックリスト |
|---|---|---:|---|---|---|---|
| 74x157 / 74x257 共通 | 各 1 枚 | 29 | [ZIP](../pcb-demo/_carrier/tiles/74x157_74x257/74x157_74x257_tile_gerbers.zip) | [CSV](../pcb-demo/_carrier/tiles/74x157_74x257/74x157_74x257_bom.csv) | [CSV](../pcb-demo/_carrier/tiles/74x157_74x257/74x157_74x257_cpl.csv) | [ORDER.md](../pcb-demo/_carrier/tiles/74x157_74x257/ORDER.md) |
| 74x151 | 2 枚 | 29 | [ZIP](../pcb-demo/_carrier/tiles/74x151/74x151_tile_gerbers.zip) | [CSV](../pcb-demo/_carrier/tiles/74x151/74x151_bom.csv) | [CSV](../pcb-demo/_carrier/tiles/74x151/74x151_cpl.csv) | [ORDER.md](../pcb-demo/_carrier/tiles/74x151/ORDER.md) |
| 74x153 | 2 枚 | 29 | [ZIP](../pcb-demo/_carrier/tiles/74x153/74x153_tile_gerbers.zip) | [CSV](../pcb-demo/_carrier/tiles/74x153/74x153_bom.csv) | [CSV](../pcb-demo/_carrier/tiles/74x153/74x153_cpl.csv) | [ORDER.md](../pcb-demo/_carrier/tiles/74x153/ORDER.md) |
| 74x354 | 2 枚 | 37 | [ZIP](../pcb-demo/_carrier/tiles/74x354/74x354_tile_gerbers.zip) | [CSV](../pcb-demo/_carrier/tiles/74x354/74x354_bom.csv) | [CSV](../pcb-demo/_carrier/tiles/74x354/74x354_cpl.csv) | [ORDER.md](../pcb-demo/_carrier/tiles/74x354/ORDER.md) |

## 設計変更

- 共通設計は `74x157_74x257` を生成時の識別子とする。生成器は DIP ピン数、接点名、各パッドのネット、部品種別、DNP が両型番で一致することを確認してから生成する。表面に両型番と共通の機能名を表示する。[生成器](../scripts/generate_specimen_tile.py)・[共通基板プレビュー](../pcb-demo/_carrier/tiles/74x157_74x257/tile_top.png)
- 74x354 は TI CD74HC354E、PDIP-20 の端子図と機能ブロック図を照合したピン仕様から生成した。入力はスイッチ、三態出力 2 本は白 LED を使う。[ピン仕様](../pcb-demo/_carrier/pinspec/74x354.json)・[TI SCHS277D、2003 年 5 月改訂、pp. 1–2](https://www.ti.com/lit/ds/symlink/cd74hc354.pdf#page=1)
- 74x151・74x153 は既存の KiCad ソースから製造データを再出力した。D33 の混載パネルは比較用として保管する。[要件定義 D33–D35](../pcb-demo/REQUIREMENTS.md)・[少量発注の比較](2026-12-10_jlcone_low_volume_pcba.md)

## 再現手順

リポジトリルートで KiCad 10.0.3 同梱 Python を使い、追加の 2 設計を生成する。`<board>`、`<sheet>`、`<output>` は設計別に読み替える。

```text
python scripts/generate_specimen_tile.py 74x157_74x257 74x354
kicad-cli sch erc --severity-all --exit-code-violations -o <erc-report> <sheet>
kicad-cli pcb drc --severity-all --schematic-parity --exit-code-violations -o <drc-report> <board>
kicad-cli pcb export gerbers -l F.Cu,B.Cu,F.Paste,B.Paste,F.Silkscreen,B.Silkscreen,F.Mask,B.Mask,Edge.Cuts -o <output>/ <board>
kicad-cli pcb export drill --generate-map --map-format gerberx2 -o <output>/ <board>
kicad-cli sch export bom --fields "Reference,Value,Footprint,LCSC Part #" --labels "Designator,Comment,Footprint,LCSC Part #" --group-by "Value,Footprint,LCSC Part #" --sort-field Reference --ref-range-delimiter "" --exclude-dnp -o <bom.csv> <sheet>
kicad-cli pcb export pos --format csv --units mm --side front --exclude-dnp -o <position.csv> <board>
```

Gerber 9 層、ジョブファイル、ドリル、ドリルマップの 12 ファイルを同じ階層に置いて ZIP にまとめる。位置 CSV の `Ref,PosX,PosY,Side,Rot` を順に `Designator,Mid X,Mid Y,Layer,Rotation` に写し、上面を `Top` と表記する。

## 検証結果

- 4 設計の ERC、DRC、回路図との等価性、未接続パッドの指摘は各 0 件。基板端から銅箔まで 0.5 mm、最小パターン幅 0.25 mm の DRC 設定を確認した。
- ピン仕様を基に、実基板データのパッドネット、部品値、DNP を照合した。全設計の BOM は LCSC 品番 5 種。BOM と CPL のリファレンスは設計ごとに完全一致し、CPL の全座標と回転は KiCad の配置と一致した。
- ZIP の内容を検査し、展開した銅箔、マスク、ペースト、シルク、外形、ドリルとドリルマップを描画して目視確認した。共通設計の銅箔、マスク、ペースト、外形、ドリルの形状、および実装点 29 件の位置・回転は、既存 74x157 と 74x257 の両方に一致した。表面で両型番を判読でき、取付穴・パッド・説明文字との干渉は見られなかった。

## 共通基板の型番シルク更新

- `Claude outputs/74x157 silk denkichip mockup.png` の型番表示を参照し、右側の `74x157` と `74x257` に患者長ひっく（hicc）の「でんきチップ」v1.100（SIL OFL 1.1）を採用した。配布 TTF の `glyf` と `hmtx` から、両型番を組んだ状態の輪郭を抽出した。グリッド 100 フォント単位を 0.20 mm として、各ラベルの幅を 7.20 mm、文字高を 2.00 mm とした。型番の中心は (43.8, 21.2)・(43.8, 28.8) mm。[シルク原版](../pcb-demo/_carrier/shared_mux_silkscreen.svg)・[作者の配布元](https://github.com/hicchicc/x8y12pxDenkiChip/releases/tag/v1.100)
- `generate_specimen_tile.py 74x157_74x257` はシルク原版を表面の塗りつぶしポリゴンとして配置する。既存基板にそのポリゴンを反映し、上記の KiCad コマンドで DRC・回路図との等価性チェックと Gerber 出力を再実行した。指摘は 0 件。表面 Gerber の差分は型番 2 件のみで、開口との距離は外接矩形で約 1.70 mm 以上。銅箔・マスク・ペースト・外形・穴加工と全 29 点の CPL は更新前と一致した。[上面プレビュー](../pcb-demo/_carrier/tiles/74x157_74x257/tile_top.png)・[JLCPCB のシルク仕様](https://jlcpcb.com/capabilities/pcb-capabilities)

## 残課題

- JLCONE の見積もり画面で各設計の PCB Qty 5、Assembly Qty 2、数量不足時の扱い、部品区分・在庫、部品マッチング、LED の極性とスイッチの回転を確認し、送料等を含む総額を記録する。
- 共通基板は現物 IC の刻印、パッケージ、5 V 動作を確認して割り当てる。TTL 系の既知事項は要件 R12・R13 を参照する。74x354 の挿入・ラッチ入力・三態出力と、今回のタイルのシルク・スイッチの現物は製造後に確認する。
