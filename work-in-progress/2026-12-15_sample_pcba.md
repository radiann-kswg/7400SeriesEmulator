# 2026-12-15　展示基板 14 型番の追加と既存 BOM の補完

## 目的と変更点

[要件](../pcb-demo/REQUIREMENTS.md) と [キャリア](../pcb-demo/_carrier/README.md) の再開手順、入力・表示回路の記述を揃えた。公開マスター 743 型番を [タイル一覧](../pcb-demo/_carrier/tiles/index.json) と照合した。既存 58 設計に 14 設計を追加。74x157・74x257 は各単体と共通基板があるため、72 設計で 71 型番に対応する。旧 58 件の一覧は 6800957 と同一。[未設計の 672 型番と保留理由](../pcb-demo/_carrier/remaining.md) は最小デモや雛形を含めずに集計した。

下表の型番から端子仕様、資料番号、版、確認ページ、注記を参照できる。回路図・基板・実装 BOM は各プロジェクトと同じフォルダにある。クロックはソケット接点番号。初期化欄の「—」は裏面に初期化指示がないことを示す。

| 端子仕様 | 照合した実型番 | KiCad | クロック | 裏面の初期化表示 | 実装点数 |
|---|---|---|---|---|---:|
| [74x27](../pcb-demo/_carrier/pinspec/74x27.json) | SN74HC27N | [開く](../pcb-demo/_carrier/tiles/74x27/74x27_tile.kicad_pro) | — | — | 25 |
| [74x74](../pcb-demo/_carrier/pinspec/74x74.json) | SN74HC74N | [開く](../pcb-demo/_carrier/tiles/74x74/74x74_tile.kicad_pro) | 3・17 | Init: PRE H, CLR L | 33 |
| [74x109](../pcb-demo/_carrier/pinspec/74x109.json) | SN74HC109N | [開く](../pcb-demo/_carrier/tiles/74x109/74x109_tile.kicad_pro) | 4・16 | Init: PRE H, CLR L | 37 |
| [74x112](../pcb-demo/_carrier/pinspec/74x112.json) | SN74HC112N | [開く](../pcb-demo/_carrier/tiles/74x112/74x112_tile.kicad_pro) | 1・17 | Init: PRE H, CLR L | 37 |
| [74x126](../pcb-demo/_carrier/pinspec/74x126.json) | SN74HC126N | [開く](../pcb-demo/_carrier/tiles/74x126/74x126_tile.kicad_pro) | — | — | 25 |
| [74x163](../pcb-demo/_carrier/pinspec/74x163.json) | SN74HC163N | [開く](../pcb-demo/_carrier/tiles/74x163/74x163_tile.kicad_pro) | 2 | Init: MR L + CP rise | 33 |
| [74x164](../pcb-demo/_carrier/pinspec/74x164.json) | SN74HC164N | [開く](../pcb-demo/_carrier/tiles/74x164/74x164_tile.kicad_pro) | 14 | Init: MR L | 29 |
| [74x165](../pcb-demo/_carrier/pinspec/74x165.json) | SN74HC165N | [開く](../pcb-demo/_carrier/tiles/74x165/74x165_tile.kicad_pro) | 2 | — | 33 |
| [74x174](../pcb-demo/_carrier/pinspec/74x174.json) | SN74HC174N | [開く](../pcb-demo/_carrier/tiles/74x174/74x174_tile.kicad_pro) | 13 | Init: CLR L | 33 |
| [74x175](../pcb-demo/_carrier/pinspec/74x175.json) | TC74HC175AP | [開く](../pcb-demo/_carrier/tiles/74x175/74x175_tile.kicad_pro) | 13 | Init: CLR L | 33 |
| [74x227](../pcb-demo/_carrier/pinspec/74x227.json) | SN74LS227N | [開く](../pcb-demo/_carrier/tiles/74x227/74x227_tile.kicad_pro) | 4・19 | Init: CLR L | 41 |
| [74x295](../pcb-demo/_carrier/pinspec/74x295.json) | SN74LS295BN | [開く](../pcb-demo/_carrier/tiles/74x295/74x295_tile.kicad_pro) | 15 | — | 29 |
| [74x393](../pcb-demo/_carrier/pinspec/74x393.json) | SN74HC393N | [開く](../pcb-demo/_carrier/tiles/74x393/74x393_tile.kicad_pro) | 1・19 | Init: CLR H | 33 |
| [74x595](../pcb-demo/_carrier/pinspec/74x595.json) | SN74HC595N | [開く](../pcb-demo/_carrier/tiles/74x595/74x595_tile.kicad_pro) | 15・16 | Init: SRCLR L + RCLK rise | 37 |

## 生成と検査

`scripts/generate_specimen_tile.py` で UG の NC を明示し、R10 の隣接小型クロックは 74x595 の接点 15・16 だけ許可した。部品位置、接点番号、入力直列 220 Ω と表示 4.7 kΩ を維持し、クロックとプルアップ LED のビアをパッドから離した。生成時の最小間隔を 0.25 mm に設定。4000 側からも作図と一覧化の関数を使えるようにし、定数と入力プルダウンの適用は呼び出し側で指定する。

KiCad 10.0.3 の同梱 Python と kicad-cli を PATH に設定する。生成時に UUID が変わるため、既存の発注版には実行しない。

```powershell
$parts = '74x27 74x74 74x109 74x112 74x126 74x163 74x164 74x165 74x174 74x175 74x227 74x295 74x393 74x595' -split ' '
python scripts/generate_specimen_tile.py @parts
python scripts/check_specimen_tiles.py --write-bom @parts
python scripts/export_tile_catalog.py
python scripts/export_tile_catalog.py --check
python scripts/audit_tile_assembly.py --via-gap @parts
python scripts/audit_tile_assembly.py
python -m unittest discover -s scripts -p test_export_tile_catalog.py
```

- 14 設計すべて ERC・DRC（全重大度）・未配線・回路図との不一致各 0 件。単体テスト 7 件合格。74x74・163・393・595 の裏面をミラー出力して初期化表示とソケット穴の位置を確認した。
- 保存済みの新規 458 点で実装面、BOM、一覧、接点ネットとビア穴の間隔を照合。全 72 設計の実装 2,190 点で実装面・BOM・一覧と接点ネットが一致した。実装 BOM に手はんだのソケットとヘッダ、挿入する IC は含めない。
- BOM 未収録 13 設計を f22ce09 で補完。12 設計は全検査 0 件。旧 74x385 は UG1 の NC パッドに回路図との等価性警告 1 件があり、該当箇所を確認して既存回路図から BOM のみ別途出力した。発注用ファイルの更新はない。
- 74x393・595 で kicad-happy の回路図・基板・突合・熱・EMC 解析を実施。取付・製造用の穴 4 個は基板のみ。熱は採点対象外。GND 面の途切れを示す GP-001 が各 18 件、74x393 に RP-001 も 1 件。自動解析による候補であり、電源配線と帰路を実物で検証する必要がある。

## 旧版の再製作時の注意

`--via-gap` は実装 SMD のパッド外接矩形とビア穴縁を同一ネットも含めて比べる。公称 0.10 mm 未満の旧版が 19 設計あった。実装不良の発生は未確認。

- LED 側などに近接がある旧版は 74x42・89・138・139・147・148・155・156・182・284・285・381・688。
- クロック付きの旧版は 74x161・273・374・377・385・574。
- 74x138・161・273・385 は上記生成関数の出力先を一時フォルダに分けて再設計版を検査。全 4 設計で既存 BOM と一致し、穴間隔も合格。ERC・DRC・未配線・回路図との不一致各 0 件。旧 74x385 の NC 警告は再生成版で解消した。旧単体・パネルを差し替えていない。

## 残課題

- 74x174・393 は TI の N パッケージに限った設計。使用する現物のメーカーが一致するまで挿入を保留。74x163 は資料内に MR の同期性の記述差があるため、L 保持中に CP を立ち上げてから解除する。74x165 は CE を L に固定。74x595 は SRCLR を L にして RCLK を立ち上げ、出力ラッチも初期化する。
- 74x227 の IR・OR は H 駆動 0.4 mA 条件で、4.7 kΩ と白 LED の負荷が保証条件に収まるか未確定。74x295 は VOH 最小 2.4 V で輝度未確認（R12）。点灯だけで高インピーダンスと L を判別しない。
- R10 の他の隣接組と接点 10、R11 の工具穴、R12・R13、旧版の再製作時のビアとマスク、0402 部品の在庫と区分を確認する。図の更新は D41 に従う。
- 型番別 usage の全項目照合、製造データと実装回転、見積もり、実機での電源・入力電圧・クロック・輝度・動作確認は未完了。今回の 14 設計は発注保留。回路シミュレーションは未実施。
