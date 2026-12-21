# 2026-12-21　processor の参照を 162d271 へ更新（目視 DR の 4 者突き合わせの反映まで）

`processor` の参照を `093520b` から `162d271` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（8 コミット）

| 範囲 | 内容 |
|---|---|
| `85130fe`〜`ad5c8d8` | alu8・データ RAM の所有者目視の記録、RAM のプルアップ下限に受け側の入力電流を含めた |
| `2bbbb0a`〜`bc9ddf5` | pmem の 76 極版と断線保護（D50）未達の明記、pmem の目視 8 項目 |
| `e1198b6`〜`6980558` | pc の U3・U1 のピン対照表と目視 6 項目、bsel と io の発注前の配置確認と組立時の項目の区別 |
| `162d271` | 本体接続口の清書図 2 枚（D14 の非対称な M3 支柱、目視 DR の札）と README の状態行 |

`hw/system.json`・`hw/cards/*/card.json`・回路図・`sim/` は変わっていない。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 55 件成功、失敗 0 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | 計 732 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行一致、`pc_ops`・`pc_mul` とも桁上げの欠落（U2.10）を検出 |

## 残課題

- `2026-12-21_processor_design_review.md` の残課題はそのまま。

## 追記（manifest の版）

`3fb1d97` では `emulator/cpu/7400sccp8/manifest.json` の `revision` が `093520b` のままで、`node emulator/cpu-integration.mjs` が「manifest.json　processor revision」で止まっていた。`revision` を `162d271` に直した。次の実行はすべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `node emulator/cpu-integration.mjs` | 5 組 980 行、負例 5 件 |
| `node emulator/cli.mjs cpu --negative` | 5 組 980 行、誤配線 5 件を検出 |
| `node emulator/cli.mjs verify-cpu --negative` | 全機種の全列一致と負例を検出 |
| `node emulator/cli.mjs compare --negative` | 回路 8 組 10,287 行、誤配線 5 件を検出 |
| `npm test` | 55 件成功、失敗 0 |
