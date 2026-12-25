# 2026-12-25　上流の固定先の更新（K155・VariousDIP の Structure の README）

K155SeriesStructure と VariousDIPSeriesStructure の README を整えた版を、`collection` を通して参照する。Emulator の回路と試験の入力は変えていない。

| 参照 | 前 | 後 |
|---|---|---|
| `collection` | `446dfde` | `e422608` |
| `processor` | `c08fefd` | `21385a7` |
| `decimalist` | `2427d3a` | `5e4b9cc` |
| `collection/seriesK1/` | `9f53fb6` | `cb0b0a7` |
| `collection/seriesK1/structures/` | `41d3877` | `a9fc325` |
| `collection/seriesVariousDIP/` | `c97396b` | `7b51d85` |
| `collection/seriesVariousDIP/structures/` | `163bb47` | `4282f2a` |

- `structures`・`series4000`・`structure4000` は、`collection` と `series4000` が固定する版と同じなので動かしていない。
- `emulator/cpu/7400sccp8/manifest.json` と `emulator/cpu/x5y2dp/manifest.json` の `revision` は、`d60736f` で固定先だけが進み、前の版（`b4cb9ed`・`29bdf6d`）のままだった。今の固定先に合わせた。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 103 件成功、失敗・スキップ 0（`seriesK1`・`seriesVariousDIP` を取得した状態） |
| `node emulator/cpu-integration.mjs` | 5 組 980 行、負例 5 件 |
| `node emulator/cli.mjs verify-cpu --negative` | 全列一致と負例の検出 |
| `node emulator/cli.mjs cpu --negative` | 5 組 980 行、誤配線 5 件を検出 |
| `node emulator/cli.mjs check` | 回路 8 組 10,287 行 |
| `node emulator/cli.mjs compare --negative` | 回路 8 組 10,287 行、誤配線 5 件を検出 |
| `node emulator/check.test-integration.mjs` | 成功 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_card` 1,800 行・`pc_mul` 558 行・`pc_ops` 174 行一致、桁上げの欠落を検出 |

## 残課題

- なし。
