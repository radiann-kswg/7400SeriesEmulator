# 2026-12-20　processor の参照を 8d6b39c へ更新（本冊の統合版）

main `a06fca7`。`processor` の参照を `ae9eb8b` から `8d6b39c` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（3 コミット）

| コミット | 内容 |
|---|---|
| `79397d0` | `scripts/integrate_handouts.py`。訂正済みの本冊 13 冊と別冊から、記入欄付きの本冊 15 冊の統合版を組む（カードは回路図の次に確認票、J1 割当は 14〜19 頁に図 11・14・15 と確認票） |
| `0b1450f` | 統合版の作業ログ（15 冊・344 頁、記入欄 113） |
| `8d6b39c` | 清書図 `errata_rev_a.png` に統合版の章を追加 |

`hw/cards/*/card.json`・`hw/system.json`・配線図集の生成物は変わっていない。資料の組み方だけの変更。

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
