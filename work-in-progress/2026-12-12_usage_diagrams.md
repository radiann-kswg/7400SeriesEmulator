# 7400 系の動作図と 4000 系との連携

## 目的

[動作例](2026-12-12_usage.md)の入力・操作と期待結果を、同じ列を縦に読むだけで比較できるようにする。型番、実型番、固定条件、出典を同じページで確認できる形にする。

## 変更点

- `usage/{カテゴリ}/{型番}/{型番}.md` の「使いどころ」に `operation.png` を追加。目次では [74x245](../usage/09_registers/74x245/74x245.md) を例にし、[図の読み方](../docs/design/usage.md)には [74x244](../usage/01_buffers_inverters/74x244/74x244.md) の H と Z の見分け方を記した。
- [描画データ](../scripts/usage_diagrams.txt)を型番ごとに用意し、[描画スクリプト](../scripts/make_usage_diagrams.py)で基板用の配色と既存の書体を使って静止図にした。実型番は本文の照合欄から読む。制御、データ、期待結果には色と文字を併用し、回数、選択位置、7セグメントの点灯箇所、転送方向を描き分けた。
- 4000 系は独立した作業コピーで同じ描画処理を使い、[図と目次を含む版](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/work-in-progress/2026-12-12_usage_diagrams.md) に `series4000` と目次のリンクをそろえた。私物台帳、データシート、PCB には変更なし。

## 実行コマンド

[準備と入力書式](../docs/design/usage.md)を参照。7400SeriesCollection 直下で実行する。

```text
python scripts/make_usage_diagrams.py --apply
python scripts/make_usage_diagrams.py --check
python scripts/make_usage_diagrams.py --root ../4000SeriesCollection --check
python -m unittest discover -s scripts
python series4000/scripts/check_overview.py --crossref overview/7400_series_ic_overview.json
git diff --check 2a766b5 HEAD
```

## 検証結果

- 7400 系607型番、4000 系140型番で照合記録、描画データ、図、目次からのリンクが一致。各記録に実型番、参照先、日付、読み取り信頼度があることを確認した。型番別 Markdown から既存の記述の削除なし。
- 図は再描画してそれぞれ差分0件。代表例の縮小画像で転送、保持、桁上がり、経路の切替、表示を確認した。保持開始と入力変更の列を分け、[74x592](../usage/09_registers/74x592/74x592.md) などの内部値には「参考」を付けた。
- 7400 側の単体テスト10件、4000 側11件合格。互換番号27組一致。両リポジトリで空白エラーなし。

## Claude Design への依頼候補

[比較図4枚の依頼案](2026-12-12_usage_claude_design.md)に対象ページ、型番、動作条件、書き出し方法をまとめた。依頼案の作成までで、外部への送信やキャンバスの変更は行っていない。

## 残課題

- [照合待ちの136型番](2026-12-12_usage.md#残課題)には動作図を付けていない。実型番と資料の該当箇所を確認してから操作と期待結果を定める。
- 図は本文の動作例を抜き出したもの。全端子の配線、デバイスのタイミング、実機での動作は今回の検査範囲外。本文の信号や条件を変更したときは、描画データも読み合わせる。
