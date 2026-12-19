# 2026-12-19　processor の参照を 1e8b404 へ更新

main `59e022c`。`processor` の参照を `416d719` から `1e8b404` へ進めた。Collection `04b7c427`・Structures `822340b` などほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（5 コミット）

| コミット | 内容 |
|---|---|
| `7322133` | 本体の接続口 J1〜J13 の端子表を作る処理（`scripts/j1_proposal.py`）と照合試験（`sim/tests/test_j1.py`）、生成物 `docs/design/J1_PINS.md` を追加 |
| `856071d` | J1 割当案（版 A）の本文 `docs/design/J1.md` を追加。`SYSTEM.md` はローダ接続口の 34 極を初期案と明記 |
| `2d53e32` | J1 割当案の確認用資料の構成（`docs/handouts/j1_proposal.json`）を追加 |
| `064a047` | J1 割当の固定候補 A の作業ログ |
| `1e8b404` | 清書図 2 枚（`mb_j1_map`・`mb_j12_loader`）を追加し、基板の構成図のローダ接続口の表記を直した |

版 A は固定候補で、所有者の確認前。本体の接続口は 13 口・488 極（信号 309・+5 V 27・GND 150・予約 2）。J1〜J10 は core カードの J1 を同じ番号で受け、J11 が io（60 極）、J12 がローダ（64 極の案）、J13 が本体操作部（10 極の案）。pmem は末尾に予約と GND を足した 76 極の案。

命令と位相、カードの `card.json`、`hw/system.json` は変わっていない。加わったのは接続口の端子の並びの案と、その端子表を作る処理。

## 再実行

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線 3 件を検出。参照は processor `1e8b404` |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | `sccp8_mul` 558 行・`sccp8_ops` 174 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_card` 1,800 行・`pc_mul` 558 行・`pc_ops` 174 行一致、桁上げの欠落を検出 |

## 残課題

- 接続口の端子の並びは論理の比較（Digital）には現れない。版 A が採用されてローダの接続口が 64 極に決まったら、`sccp8_loader` の端子名と信号の対応を `J1_PINS.md` と突き合わせる。
- `2026-12-19_processor_io.md` と `2026-12-19_processor_loader.md` の残課題はそのまま。
