# usage の比較図 4 枚

## 目的

[比較図の依頼案](2026-12-12_usage_claude_design.md)の 4 枚を描き、型番ごとの `operation.png` では見えにくい「似た型番の違い」を同じ向き・同じ段階で比べられるようにする。

## 変更点

- `scripts/make_usage_comparisons.py` を追加。基板の見た目（`scripts/pcb_style.py` の色、マルミーニャとでんきチップ）で SVG を直接描き、アートボード（`.temp/diagrams/*.dc.html`）と幅 1128 px の 2 倍の PNG を書き出す。
- `docs/design/images/usage_bus_turnaround.png`（BusTurnaround）を追加し、[図の読み方](../docs/design/usage.md)と[図の一覧](../docs/design/images/README.md)に載せた。
- 4000 系の 3 枚（DisplayLatch・SwitchPath・ShiftCapture）は同じスクリプトが隣の作業コピー `../4000SeriesCollection` の `docs/design/images/` に置く。`series4000/` の中は編集していない。
- キャンバス「リポジトリ README 図解」に 4 枚を足した。頁 7400SeriesCollection に UsageBusTurnaround、頁 4000SeriesCollection に Series4000DisplayLatch・Series4000SwitchPath・Series4000ShiftCapture。版 `1797113631-8372`。キャンバスの書体は、4 枚で使う字だけの部分集合（woff2）を上げた。

## 描いた内容と根拠

| 図 | 型番と実型番 | 根拠 |
|---|---|---|
| BusTurnaround | 74x244（XBLW `SN74HC244N`）、74x245（XBLW `SN74HC245N`） | 各型番ページの「使いどころ」と「動作例の照合」、`scripts/usage_diagrams.txt` の該当行 |
| DisplayLatch | 4511（TI `CD4511BE`）、4026（TI `CD4026BE`） | 4000 側の `usage/parts/<番号>/verification.md` |
| SwitchPath | 4051・4052・4053（TI `CD4051BE`・`CD4052BE`・`CD4053BE`） | 同上 |
| ShiftCapture | 4014（TI `CD4014BE`）、4021（TI `CD4021BE`） | 同上 |

- 本文に無い値は足していない。74x244 の第 2 組の入力、4014 の取込み前の各段、シフト後の第 1 段は「—」とした。待ち時間の数値とピン番号は描いていない。
- 4053 の「全体禁止」の列は省き、右の注記に 1 行で書いた。
- 色に頼らない区別: IC の出力は塗りつぶしの矢印、外部の駆動は白抜きの矢印、解放は破線と Z。前の段から変えた操作は枠で囲む。消灯と 0 は点灯するセグメントで分ける。

## 実行コマンド

```text
python scripts/make_usage_comparisons.py
python scripts/make_usage_diagrams.py --check
python -m unittest discover -s scripts
git diff --check
```

ブラウザは環境変数 `CHROME_PATH` に指定する（今回は Chrome）。Python は 3.12。

## 検証結果

- 4 枚とも 2256 px 幅で書き出し、画像を開いて文字の重なりと切れが無いことを確認した。SwitchPath は初回に操作の欄と共通端子の名前が重なったので、位置を直して書き出し直した。
- `make_usage_diagrams.py --check` は 607 件で差分 0 件、単体テスト 10 件合格、`git diff --check` は指摘なし。
- キャンバスは送信が受理されたことまで確認した。ブラウザでの表示は未確認。

## 残課題

- 比較図の値はスクリプトの中に持つ。型番ページや照合記録の動作例を変えたときに、図との食い違いを機械で見つける検査は無い。
- 図は本文の動作例を並べたもの。全端子の配線、タイミング、実機での動作は範囲外。