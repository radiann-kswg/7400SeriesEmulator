# 2026-12-19　processor の参照を 3edace3 へ更新

main `036c145`。`processor` の参照を `efd348a` から `3edace3` へ進めた。Collection `04b7c427`・Structures `822340b` などほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（4 コミット）

| コミット | 内容 |
|---|---|
| `09807e5` | 74x193 の端子表と SN74HC193 の電気特性 |
| `a8294c3` | ローダの書込終了で競合を検出したら番地を送らず RETURN する（LOADER.md、機能モデル、試験、Wolfram の検査） |
| `68964af` | 清書図 `loader_states.png` に競合の分岐と 74x174 の割付を反映 |
| `3edace3` | D34 の初回取込みを「パネルが READ を確かめた後の最初の CK4↑」と補足、RUN_SW の出力段の補完案、試験 1 件 |

既存カードの `card.json`、`hw/system.json`、命令は変わっていない。

## 再実行

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線 3 件を検出。参照は processor `3edace3` |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |

`cpu 7400sccp8 --negative` と `pc-check.mjs` は再実行していない（Processor の既存カードと命令は変わっていない）。

## 残課題

- `loader-check.mjs` の操作列は READ 中の同時押しまでで、`a8294c3` で決めた「WI の途中の競合では HOLD を経て番地を据え置き RETURN する」動作を含まない。Digital の比較回路と期待値への反映は未実施。
- D34 の読み替え（READ 確認前の CK4↑ では開始しない）は Processor の Python 試験で確かめた範囲で、Emulator の比較には入れていない。
