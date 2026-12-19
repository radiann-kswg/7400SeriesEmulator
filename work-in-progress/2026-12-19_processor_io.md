# 2026-12-19　processor の参照を e2827a5 へ更新

main `691dd64`。`processor` の参照を `21b63cc` から `e2827a5` へ進めた。Collection `04b7c427`・Structures `822340b` などほかの参照はそのまま。Emulator の回路と試験は変えていない。

## Processor 側の変更（7 コミット）

| コミット | 内容 |
|---|---|
| `16e43b2` | `hw/pinspec/74x138.json` と、SN74F138・SN74ALS138A の電気特性を追加 |
| `ca54859` | `gen_card.py` を複数の接続口と `hw/system.json` の共通端子列（port）に対応 |
| `58b9899` | 拡張ポートを 60 極（2 × 30。奇数番に信号 25 本と +5 V 5 本、偶数番は全部 GND）の共通端子列に定め、8 番の io カードを追加（`hw/system.json` 0.13-draft） |
| `dbfccc1` | ctrl: CSEL の負荷を端子で照合し、SN74F151BN を維持する判断を記録 |
| `249b720` | pmem: 命令読出しの遅延を PCK 起点で積み直し、io 込みの IR 負荷を反映 |
| `fedba69` | SYSTEM.md v0.14 と索引・手順を 8 番 io と拡張ポート 60 極に合わせた |
| `e2827a5` | 清書図 5 枚（io8_select・io_j1・arch_io・arch_boards・ccp_family）と作業ログ |

命令と位相は変わっていない。core 10 枚の配線は変わらず、加わったのは io カードの定義と拡張ポートの端子の並び。

同日、参照をさらに `416d719` へ進めた。`e2827a5` との差は Processor の作業ログ 1 件への追記だけで、回路・試験・生成物に関わる変更は無い。下の再実行は `e2827a5` を指した状態で行ったもので、`416d719` では繰り返していない。

## 再実行

| 実行 | 結果 |
|---|---|
| `npm test` | 14 件成功 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線 3 件を検出。参照は processor `e2827a5` |
| `node emulator/cli.mjs check reg8_574`、`compare reg8_574 --negative` | 1,539 行一致、負例を検出 |
| `node emulator/cli.mjs cpu 7400sccp8 --negative` | `sccp8_mul` 558 行・`sccp8_ops` 174 行一致、負例 2 件を検出 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_card` 1,800 行・`pc_mul` 558 行・`pc_ops` 174 行一致、桁上げの欠落を検出 |

## 残課題

- `exchange_io8` は機能案の段階で作った 8 番の入出力の比較で、今回できた io の `card.json`（SN74F138N・SN74ALS138AN・SN74ALS244CN と J3 の reg8_574）から組んだものではない。カード定義からの比較は未着手。
- ctrl・pmem の変更は負荷と遅延の記録で、論理の比較（Digital）には現れない。
- `2026-12-19_processor_loader.md` の残課題（WI 途中の競合、D34 の読み替えを比較に入れる）はそのまま。
