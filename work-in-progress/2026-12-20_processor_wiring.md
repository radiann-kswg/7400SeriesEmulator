# 2026-12-20　processor の参照を 44bcbf0 へ更新（別冊の配線図集とチェックリスト）

main `46e6c8e`。`processor` の参照を `60072c5` から `44bcbf0` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（7 コミット）

| コミット | 内容 |
|---|---|
| `39cd5b4` | J1 割当の資料に PANEL_OK 審査案と版 A の回路図照合を収録 |
| `3d3dd3f` | 所有者の判断チェックリストの資料 |
| `3920037` | `gen_card.py --wired` と `scripts/wire_sheet.py`。版 A の 15 図を IC 間の実線で結んだ配線図集を `hw/wiring/` に生成（端子 2,723・接続 2,660・NC 63、照合の不一致 0、ERC 0）。試験 `test_wiring_sheets` |
| `3618f7d` | 配線図集の HTML 版（`scripts/build_wiring_viewer.py`） |
| `4420be0` | 別冊 `7400sCCP8_wiring`（配線図集）と `7400sCCP8_checklist`（同じ頁番号の確認 94＋4 項目） |
| `eac79c4` | 配線図集とチェックリストの作業ログ |
| `44bcbf0` | 清書図 `wiring_guide.png`（配線図集の読み方） |

`hw/cards/*/card.json`・`hw/system.json` は変わっていない。配線図集は通常版と同じ端子定義から描き直したもので、命令と位相、カードの中の結線、接続口の端子の並びは変わっていない。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功、失敗 0 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件（permitted D の want0 固定、addr0 D の GND 固定）を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | 計 732 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行ほか一致、桁上げの欠落（U2.10）を検出 |

## 残課題

- `2026-12-20_processor_nightly.md` と `2026-12-19_processor_j1_rev_a.md` の残課題はそのまま。
- 配線図集の端子番号（`U1.15` など）は図ごとに振り直した部品番号で、Emulator の `.dig` の部品名とは対応させていない。必要になったら対応表を検討する。
