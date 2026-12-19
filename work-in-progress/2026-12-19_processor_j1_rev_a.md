# 2026-12-19　processor の参照を 6b43633 へ更新（版 A 採用）

main `cb60603`。`processor` の参照を `1e8b404` から `6b43633` へ進めた。Collection `04b7c427`・Structures `822340b` などほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（8 コミット）

| コミット | 内容 |
|---|---|
| `f3579a0` | 版 A の接続口を `hw/system.json`（0.14-draft）に足し、生成器を本体配線図と境界図に対応させた |
| `d7a82fb` | pmem の J1 を 76 極に（75 番 NC、76 番 GND） |
| `a968ecb` | io の J1・J2 の偶数 28〜44 を測定帰路の GND（`GND*`）と明記 |
| `64a229b` | 本体 `hw/cards/main`（J1〜J13 の配線図）と境界図 `loader_port`・`panel_port` を追加 |
| `3d742fc` | core 9 枚の J1 の表記を「暫定」から「版 A」に |
| `3edab53` | D49 で版 A を採用（要件 v0.8、`SYSTEM.md` v0.15、`J1.md`・`LOADER.md`） |
| `55c2a5b` | 作業ログ |
| `6b43633` | 清書図 15 枚を版 A に合わせて書き出し直し、「更新待ち」の注記を済みに |

D49 で版 A を採用した（目視 DR 前）。本体の接続口は 13 口・488 極（信号 309・VCC 27・GND 150・NC 2）。core は 352 極のまま、pmem は 76 極、J11（io）60 極、J12（ローダ）64 極、J13（本体操作部）10 極。J11・J12 の偶数 28〜44 は GND に直結した測定帰路。J10.75 と J12.61 は別々の NC。

命令と位相、論理の回路（カードの中の結線）は変わっていない。変わったのは接続口の端子の並びと、それを描く本体・境界の図。

## 再実行

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線 3 件を検出。参照は processor `6b43633` |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | `sccp8_mul` 558 行・`sccp8_ops` 174 行（計 732 行）一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_card` 1,800 行・`pc_mul` 558 行・`pc_ops` 174 行一致、桁上げの欠落を検出 |

## 残課題

- `2026-12-19_processor_j1.md` の残課題（ローダの接続口が決まったら `sccp8_loader` と `J1_PINS.md` を突き合わせる）は、版 A の採用で着手できるようになった。ただし `sccp8_loader` は論理のモデルで端子番号を持たない（出力は LA・LD・LOEn・PWEn・RUNSW、入力は running など）。信号名の対応表を作るかどうかは未決。
- `2026-12-19_processor_io.md` と `2026-12-19_processor_loader.md` の残課題はそのまま。
