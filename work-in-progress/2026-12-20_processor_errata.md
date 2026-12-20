# 2026-12-20　processor の参照を ae9eb8b へ更新（版 A の訂正表と差し替え用紙）

main `1b5770c`。`processor` の参照を `44bcbf0` から `ae9eb8b` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（4 コミット）

| コミット | 内容 |
|---|---|
| `e9dc70a` | 別冊チェックリストの表紙の PANEL_OK の記述を「版 A では未採用、採否は保留、J10.75 と J12.61 はそれぞれ NC」に直す |
| `83ba54c` | 本冊（`3d3dd3f` 版）への訂正表と差し替え用紙（`scripts/build_panel_errata.py`、`docs/handouts/7400sCCP8_errata*`）。文言の訂正 4 件（J1 割当・pmem）と、カード 12 冊の回路図頁を配線図集（`44bcbf0` 版）の図へ差し替える指示 |
| `4aa7d0e` | PANEL_OK の表記をそろえた作業ログ |
| `ae9eb8b` | 清書図 `errata_rev_a.png`（訂正と差し替えの一覧）と、`pmem_j1.png` の 75 番の文言（版 A では NC、PANEL_OK は未採用） |

`hw/cards/*/card.json`・`hw/system.json`・配線図集の生成物は変わっていない。文書と資料の組み方だけの変更で、命令と位相、カードの中の結線、接続口の端子の並びは変わっていない。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功、失敗 0 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件（permitted D の want0 固定、addr0 D の GND 固定）を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | 計 732 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行・`pc_mul` 558 行一致、桁上げの欠落（U2.10）を検出 |

## 残課題

- `2026-12-20_processor_wiring.md` の残課題はそのまま。
- PANEL_OK は版 A では未採用のまま。採用が決まって J10.75・J12.61 の扱いが変わったら、`sccp8_loader` の照合範囲を見直す。
