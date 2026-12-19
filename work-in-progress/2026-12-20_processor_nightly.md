# 2026-12-20　processor の参照を 60072c5 へ更新（PANEL_OK 審査案・版 A の図面照合）

main `2e88b57`。`processor` の参照を `be78380` から `60072c5` へ進めた。ほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（5 コミット）

| コミット | 内容 |
|---|---|
| `f4e1cae` | PANEL_OK 送受信の審査案（`docs/design/PANEL_OK.md`、`sim/panel_ok.py`・`panel_ok.cir`・`verify_panel_ok.wl`、試験 6 件）。版 A の NC は変えない別案 |
| `64c871a` | 版 A の図面照合（目視 DR の下準備）の所見。94 項目のうち整合 80・不一致 0・実測/現物待ち 13・未確認 1 |
| `4d35911` | 2026-12-20 の夜間作業ログ |
| `b253e30` | 清書図 `panel_ok_review`・`rev_a_dr` を追加し、`loader_states` の送信ゲートを審査中の表記に |
| `60072c5` | 索引・`J1.md`・`LOADER.md` から審査案と図面照合へのリンク |

命令と位相、カードの中の結線、接続口の端子の並びは変わっていない。PANEL_OK は審査案のままで、版 A では J1.75・J10.75・J12.61 は NC のまま。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功、失敗 0 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 一致、誤配線 2 件（permitted D の want0 固定、addr0 D の GND 固定）を検出 |
| `node emulator/exchange-check.mjs` | `exchange_shift16` 92 行・`exchange_mul16` 350 行ほか一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | 計 732 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行ほか一致、桁上げの欠落（U2.10）を検出 |

## 残課題

- PANEL_OK を版 A に採るかは所有者の判断待ち。採る場合は `sccp8_loader` に受信側の許可（PANEL_OK ∧ ¬RUN）を足すかを検討する。
- `2026-12-19_processor_j1_rev_a.md` の残課題（`sccp8_loader` と `J1_PINS.md` の信号名の対応表）はそのまま。
