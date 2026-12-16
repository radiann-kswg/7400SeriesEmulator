# 2026-12-11 タイルの拡充とショールーム向けの整備（D36〜D41）

## 目的

- Specimen Tile の型番を増やす。
- VRChat 向けのショールーム（別リポジトリ、Codex が実装）が、このリポジトリの基板データを使いやすくする。
- 決定は `pcb-demo/REQUIREMENTS.md` v0.19 の D36〜D41。ショールーム側のリポジトリは変更していない。

## 変更点

| 決定 | 変更 |
|---|---|
| D36 | pinspec 14 件（74x02 / 32 / 42 / 85 / 86 / 147 / 148 / 238 / 253 / 279 / 283 / 373 / 573 / 688）とタイル 14 枚を追加 |
| D37 | `generate_specimen_tile.py` に小型クロックセル（`place_compact_clock_cell()`）を追加。74x161 の pinspec とタイルを追加。`check_clock_contacts()` を廃止 |
| D38 | `pinspec/74x244.json` の `notes` に再照合の結果を追記（配線・シルクは変更なし） |
| D39 | `scripts/export_tile_catalog.py`・`scripts/test_export_tile_catalog.py`・`pcb-demo/_carrier/tiles/index.json` を追加。`generate_specimen_tile.py` は pcbnew が無くても import できるようにした |
| D40 | `pcb-demo/_carrier/Specimen.3dshapes/SW_SPDT_Shouhan_MSS12C02LS.step` と `scripts/make_switch_3dmodel.py` を追加。フットプリントと全タイルの基板の 3D モデル参照を差し替え |
| D41 | `docs/design/images/` に図 4 枚を追加 |

文書は `pcb-demo/REQUIREMENTS.md`（v0.19）、`pcb-demo/_carrier/README.md`（v0.10）、`AGENTS.md`（スクリプト一覧）、`docs/design/images/README.md` を更新した。

## pinspec の根拠（D36・D37）

すべて 2026-12-11 に資料のページ画像を目視した。資料名とページは各 pinspec の `source` にある。

| 型番 | 資料 | 信頼度 | 気づき |
|---|---|---:|---|
| 74x02 | TI SCLS076G p.3、XBLW p.4 | 95 | 出力がピン 1・4・10・13（74x00 と並びが違う） |
| 74x32 / 74x86 | TI SCLS200F / SCLS100F p.3 | 95 | |
| 74x42 | 東芝 TC74HC42AP p.1〜2 | 94 | 出力はすべて負論理 |
| 74x85 | TI SDLS123 p.1 | 93 | 走査画像でピン機能表が無い。所蔵は 74S85 で入力電流が大きい（R13 と同じ観点は未確認） |
| 74x147 | TI SCHS149G p.3・p.8 | 93 | 資料の Table 3-1 はピン 9 を入力 I0 と書くが、ピン配置図と論理図は出力 Y0。図に従った。ピン 15 は NC |
| 74x148 | TI SCLS109H p.3・p.9 | 94 | 入出力ともすべて負論理 |
| 74x238 | TI SCHS147J p.3 | 95 | 出力は正論理 |
| 74x253 | TI SCHS170B p.1〜2 | 94 | 3 状態出力 |
| 74x279 | TI SDLS093 p.1 | 93 | |
| 74x283 | TI SCHS176E p.3 | 95 | |
| 74x373 / 74x573 | TI SCLS140G p.3 / SCLS147E p.1、XBLW p.4 | 95 | LE はクロックセルにしない（レベルで開くラッチ） |
| 74x688 | TI SCLS010F p.3 | 94 | 出力 P=Q は負論理 |
| 74x161 | TI SCLS297D p.1 | 94 | CLK はピン 2（接点 2）。小型クロックセルの試作 |

`usage/` のファクトチェック欄は更新していない。

## 実行コマンド

```powershell
$k = 'C:\Program Files\KiCad\10.0\bin'
& "$k\python.exe" scripts\generate_specimen_tile.py 74x02 74x32 74x42 74x85 74x86 74x147 74x148 74x238 74x253 74x279 74x283 74x373 74x573 74x688 74x161
# 型番ごと
& "$k\kicad-cli.exe" pcb drc --severity-all --schematic-parity -o "$d\drc.rpt" "$d\${p}_tile.kicad_pcb"
& "$k\kicad-cli.exe" sch erc --severity-all -o "$d\erc.rpt" "$d\${p}_tile.kicad_sch"
& "$k\kicad-cli.exe" sch export bom --fields "Reference,Value,Footprint,LCSC Part #" --labels "Designator,Comment,Footprint,LCSC Part #" --group-by "Value,Footprint,LCSC Part #" --sort-field Reference --ref-range-delimiter '""' --exclude-dnp -o "$d\${p}_bom.csv" "$d\${p}_tile.kicad_sch"
# 一覧
.venv\Scripts\python.exe scripts\export_tile_catalog.py
.venv\Scripts\python.exe scripts\export_tile_catalog.py --check
.venv\Scripts\python.exe -m unittest discover -s scripts -p test_export_tile_catalog.py
# 3D
python scripts\make_switch_3dmodel.py   # cadquery が要る。クラウド側で実行して STEP を持ち込んだ
& "$k\kicad-cli.exe" pcb export glb --force --subst-models -o .temp\glb\74x00.glb pcb-demo\_carrier\tiles\74x00\74x00_tile.kicad_pcb
```

PowerShell では `--ref-range-delimiter ""` の空文字が落ちて BOM のリファレンスが `D1-D7` のような範囲表記になる。`'""'` と書く。

## 検証結果

- D36 の 14 枚: ERC 0、DRC 違反 0、未配線 0、フットプリントの指摘 0。シルクは 6 枚（74x85 / 147 / 148 / 253 / 279 / 688）を拡大して目視した。74x85 は比較出力の表示が隣とつながっていたので pinspec の名前を短くして作り直した。
- 74x161: ERC 0、DRC 違反 0、未配線 0。フットプリントの指摘は UG2 の NC ピンの警告 1 件で、既存のクロック付きタイル（74x273 の UG11 など）と同じ既知のもの。
- 小型クロックセルの接点ごとの確認: 74x161 の pinspec を元に、クロックを接点 2〜7・9・12〜19 へ移した試験基板 15 枚を `.temp/clkscan/` に作り、DRC を回した。どれも上と同じ警告 1 件だけ。接点 8・20 は電源、接点 10 は試していない。
- 既存タイルへの影響: 74x273 / 374 / 377 / 574 / 385 / 00 / 138 を一時フォルダへ作り直し、部品の位置・向き・値・DNP・パッドのネットと、配線・ビアの全件がコミット済みの基板と一致することを確かめた。
- 3D: 74x00 の GLB に body / knob / legs が 18 組入った（DNP のスイッチも含む。実装分だけにするなら書き出し側で DNP を除く）。
- 既存 43 タイルの基板の差分は 3D モデルの参照行だけ（`git diff --numstat` で追加と削除が同数、モデル行以外の変更 0）。74x00 は置き換え後も DRC 違反 0・未配線 0・等価性の問題 0。
- 一覧 JSON: 58 タイル、`--check` の指摘 0。単体テスト 5 件合格。ただし BOM と照合できたのは BOM のある 45 タイルで、BOM の無い 13 タイル（74x23 / 89 / 182 / 189 / 265 / 280 / 284 / 285 / 381 / 385 / 1000 / 1002 / 1032）は未照合（レビュー後に `--check` が未照合の件数を出すようにした）。

## 判断を残すところ

- 生成スクリプトは回路図の電源記号などに乱数の UUID を使うので、作り直すたびに基板と回路図の全体が書き換わる。D40 で既存 43 タイルを作り直すと差分が約 30 万行になったため取り消し、モデルの参照行だけを機械的に置き換えた。「生成物を手で編集しない」規則の例外として扱っている。次にタイルを作り直すと同じ行が生成される。
- `panels/` の基板には 3D モデルの差し替えを入れていない（製造データと対になっているため）。

## 残課題

- 0402 の 2 部品（C25744、C52923）の JLCPCB での Basic 区分と在庫。発注データを作る前に確かめる。
- 小型クロックセルが隣り合う配置（74x595 の接点 15・16 など）と、隣がプルアップ LED セルになる配置の DRC。
- スイッチの 3D 概形の寸法（本体の高さ、つまみ）を一次資料と照合する。
- 新しい 15 型番の `usage/` ファクトチェック欄、製造データ（ガーバー・CPL）は未作成。
- 74x85 に 74S85 を挿したときの L レベル（R13 と同じ観点）。
- UG の NC ピンの等価性警告（既存タイルと共通）。

## レビュー（2026-12-11）

規則（AGENTS.md）と要件（D36〜D41）の 2 軸で差分を確認し、次を直した。

- `generate_specimen_tile.py`: `check_clock_contacts()` を戻した。小型クロックセルは DRC で確かめた接点（2〜7・9・12〜19）だけに置き、同じ辺で隣り合う配置は生成を止める（隣り合うと GND ビアと裏面の +5V 線の間隔が計算上 0.175 mm で、最小クリアランス 0.2 mm を下回る）。既存の pinspec では 74x595（接点 15・16）が止まる。
- `export_tile_catalog.py`: `--check` が BOM の無いタイルを黙って通していたので、未照合として件数と名前を出す。
- `make_tile_diagrams.py`: 仮想 IC の一覧はサブモジュール `structures/` から読む。対応範囲の見立てに「14・16・20 ピン以外」を足し、図から日付を外した。
- `shoot_tile_diagrams.py`: ブラウザの絶対パスをやめ、環境変数 `CHROME_PATH` か PATH から探す。
- `_carrier/README.md`: 一覧 JSON の説明を実物に合わせた（`pinspec` は配列、空き接点に `name`・`dir`・`attr` は無い、クロックの接点の LED は赤で H 点灯）。

直していない指摘（判断を残す）:

- 要件の草稿は D36 で「BOM・CPL を出力」としていたが、発注はユーザーが行う運用に合わせ、新しいタイルは BOM までで製造データ（ガーバー・CPL）は作っていない。
- D38 の再照合は pinspec の `notes` だけに記録し、usage には書いていない。
- スイッチの 3D 形状は `make_switch_3dmodel.py` で作った概形で、第三者のモデルは使っていない。寸法は実測と照合していない。
- 挿入規則の式が生成器・一覧・図・テストに重複している。接点の座標の直書きも残る。
