# 2026-12-21　processor の参照を 1b995aa へ更新（手動ローダ入門の清書図）

main `4b9d6aa`。`processor` の参照を `8d6b39c` から `1b995aa` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（1 コミット）

| コミット | 内容 |
|---|---|
| `1b995aa` | 手動ローダ入門の 1〜3 章に添える清書図 3 枚（`loader_led_read.png`・`loader_write_steps.png`・`loader_bus_owner.png`）と `docs/design/images/README.md` の 3 行 |

`hw/cards/*/card.json`・`hw/system.json`・配線図集の生成物は変わっていない。図だけの変更。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功、失敗 0 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | 計 732 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行・`pc_mul` 558 行一致、桁上げの欠落（U2.10）を検出 |

## 残課題

- `2026-12-20_processor_errata.md` の残課題はそのまま。
- Processor 側で Codex が編集中の手動ローダ入門（handout `7400sCCP8_loader`）・REQUIREMENTS v0.17・SYSTEM v0.23 は未コミットのため、この参照には含まれない。
