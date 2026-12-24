# 2026-12-24　上流の固定先の更新（K155・VariousDIP の公開資料と内部構造まで）

上流 4 つの参照を進めた。Emulator の回路と試験の入力は変えていない。

| 参照 | 前 | 後 |
|---|---|---|
| `collection` | `4ca75a5` | `b288720` |
| `structures` | `658cf2c` | `81d1c1c` |
| `processor` | `9efbf2f` | `b4cb9ed` |
| `decimalist` | `5cf2763` | `29bdf6d` |

- `series4000`・`structure4000` は、`collection` と `series4000` が固定する版と同じなので動かしていない。
- `emulator/cpu/7400sccp8/manifest.json` と `emulator/cpu/x5y2dp/manifest.json` の `revision` を合わせた。
- [2026-12-22 の記録](2026-12-22_processor_manual.md)に残した `Upstream pin mismatch collection` は、7400SeriesDecimalistProcessor の固定先を先に進めて解いた。`4ca75a5` は公開履歴の差し替え前のコミットで、今は参照していない。

## K155・VariousDIP の見え方

Emulator に直接のサブモジュールは足さず、`collection` を通して参照する。

| パス | 中身 |
|---|---|
| `collection/seriesK1/` | K155SeriesCollection `9f53fb6` |
| `collection/seriesK1/structures/` | K155SeriesStructure `41d3877` |
| `collection/seriesVariousDIP/` | VariousDIPSeriesCollection `c97396b` |
| `collection/seriesVariousDIP/structures/` | VariousDIPSeriesStructure `163bb47` |

```sh
git submodule update --init -- collection
git -C collection submodule update --init --recursive -- seriesK1 seriesVariousDIP
```

## 部品定義の修正

`processor` を進めると、`check reg8_574` と `compare` が `Unknown device at U1 74x574` で止まった。上流の `c746c2d` で、reg8_574 の U1 の表記が `SN74ABT574A` から DIP の注文型番 `SN74ABT574AN` に変わったため。同じ資料（TI SCBS191F）の N パッケージで、端子と論理は同じ。根拠は processor の `hw/cards/reg8_574/DESIGN.md` 2 章。`emulator/packages.json` の `device` を同じ表記にした。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 55 件成功、失敗 0 |
| `node emulator/cpu-integration.mjs` | 5 組 980 行、負例 5 件 |
| `node emulator/cli.mjs verify-cpu --negative` | 5 機種の全列一致と負例を検出 |
| `node emulator/cli.mjs cpu --negative` | 5 組 980 行、誤配線 5 件を検出 |
| `node emulator/cli.mjs compare --negative` | 回路 8 組 10,287 行、誤配線 5 件を検出 |
| `node emulator/check.test-integration.mjs` | 成功 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_card` 1,800 行・`pc_mul` 558 行・`pc_ops` 174 行一致、桁上げの欠落を検出 |

## 残課題

- K155・VariousDIP の部品を使う回路モデルは無い。必要になったときに、一次資料と照合してから加える。
