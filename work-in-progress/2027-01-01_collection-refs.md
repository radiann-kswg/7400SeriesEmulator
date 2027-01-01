# 2027-01-01　台帳と構造資料の参照更新

collection a1e37a4a、structures 9896a97、series4000 9229885、processor 2420f45、decimalist 05ae365 に追従し、各リポジトリが記録する参照版を照合した（processor と decimalist の collection、collection の series4000 と structures が同じ版）。structure4000 は a8023be のまま。回路やモデルの変更はない。

上流で入った主な変更は、レアリティの区分への Archived (XU) の追加と全番号の再照合の初回結果、К1802 系・アナログ信号用・記憶器の台帳と構造資料の参照、README の概要の図。記憶器の 9 型番は汎用 DIP の台帳から記憶器の台帳へ移っている。

検査は origin/main から作った別の作業コピーで実施した。

- npm test は 121 件合格。スキップなし。
- node emulator/check.test-integration.mjs はカード統合と誤配線検出に合格。
- node emulator/cli.mjs check は 8 組 10,287 行合格。
- node emulator/cli.mjs compare（Digital との照合）は今回は実行していない。

`emulator/cpu/` の manifest の revision（7400sccp8 は c648a33、x5y2dp は e3a5cd3）は変えていない。processor の `sim/` は c648a33 から差分が無く、今回の更新は台帳の参照だけである。

## 残課題

既存モデルの回帰検査であり、新規モデルの作成は対象外。上流のレアリティは初回観測による暫定の値で、2 回目の照合（1 月 8 日以降）で変わり得る。
