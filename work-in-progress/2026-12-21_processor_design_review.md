# 2026-12-21　processor の参照を 093520b へ更新（12/23 設計完成に向けた目視確認の記録まで）

main `2de92a4`。`processor` の参照を `1b995aa` から `093520b` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（23 コミット）

| 範囲 | 内容 |
|---|---|
| `20e3353`〜`cbe3c08` | 手動ローダの検証モデル（WI の再確認、29 信号での断線、保守時の全 256 語の再登録・照合、初期化異常の表示）と、入門書 `7400sCCP8_loader` |
| `7cb62cc` | 4 図の KiCad シンボル参照を整え、全 15 図を除外なしで検査 |
| `5439aac`〜`348fd8e` | REQUIREMENTS v0.24（手はんだ用 PCB の先行試作、製造費と送料の上限）、mul・rsel・acc・bsel の目視確認の記録、reg8_574 の表紙 |
| `6a07d9b`〜`093520b` | D50 の検証、io と出力レジスタをまたぐ 18 信号の強調、出力レジスタと io の目視確認、D14 の逆挿し防止（非対称な M3 支柱）、分冊構成 |

`hw/cards/*/card.json` で変わったのは `mul`（状態を checked に進めた 1 行）だけ。Emulator が読む `reg8_574`・`pc` の `card.json` と `hw/system.json` は変わっていない。`reg8_574` はシンボルライブラリと `.kicad_pro` だけが変わった。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 51 件成功、失敗 0 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | 計 732 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行・`pc_mul` 558 行一致、桁上げの欠落（U2.10）を検出 |

## 残課題

- `2026-12-20_processor_errata.md` の残課題はそのまま。
- Processor の D50〜D82（手動ローダの保護）は検証モデルの段階で、回路とカード定義は未着手。Emulator の `loader-check` は従来の機能回路のまま。
