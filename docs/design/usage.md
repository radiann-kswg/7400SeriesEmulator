# 7400 系の動作図を読む

[用途と型番から探す](../../usage/index.md)

## 同じ H でも、駆動しているのはどちらか

[74x244 の動作例と出典](../../usage/01_buffers_inverters/74x244/74x244.md)で「入力 H」の列を縦に読む。第1組は入力に合わせて H を出す。第2組は Z のままなので、仮に外部のプルアップで H を測っても、この組が H を出しているとは判断できない。

[![74x244 の第1組は L、H、Z の順に変わる。第2組は全て Z](../../usage/01_buffers_inverters/74x244/operation.png)](../../usage/01_buffers_inverters/74x244/74x244.md)

次に [74x245](../../usage/09_registers/74x245/74x245.md) の転送結果を左からたどる。両側を解放したまま方向を変える区間が中央の2列に当たる。出力を禁止した後は、実際に解放されるまでの時間を取る。

## 似た型番を並べて比べる

型番ごとの図は1型番の動作例を追う。下の比較図は、取り違えやすい型番を同じ向き・同じ段階で並べたもの。

[![74x244 は第1組が L と H を出す間も第2組は Z。74x245 は A から B、出力禁止、方向変更、B から A の順で、中央の2段階は両側を解放する](images/usage_bus_turnaround.png)](../../usage/09_registers/74x245/74x245.md)

金の塗りつぶしの矢印は IC の出力、白抜きの矢印は外部の駆動、破線は解放した出力。[74x244](../../usage/01_buffers_inverters/74x244/74x244.md) と [74x245](../../usage/09_registers/74x245/74x245.md) の動作例から描いた。4000 系の比較図（表示の保持と消灯、アナログスイッチの切替、並列入力の取込み）は [4000 系の図の読み方](https://github.com/radiann-kswg/4000SeriesCollection/blob/main/docs/design/usage.md)にある。

## 記号の読み方

| 表記 | 読み方 |
|---|---|
| 入力・操作 | 金色がデータ、水色が制御や操作。上から同じ列をたどると、そのときの条件が分かる。 |
| 観測・参考 | 濃い緑の行に期待結果を示す。「参考」は動作を追うための内部状態。端子で直接読めるとは限らない。 |
| H・L・Z | 上段が H、下段が L。中央の破線 Z は出力を解放した高インピーダンス状態。外部で測る電圧は接続先による。 |
| ↑・↓ | 立ち上がり・立ち下がり。回数が付いたときはその回数だけ繰り返す。 |
| ビット列・点列 | ビットは行名に示した順に読む。点列は左端が 0 番で、金色の点が選ばれた位置。端子の物理配置は示していない。 |
| — | この例で記載を省いた値。入力を浮かせてよいという意味はない。 |

**列の幅は時間を表さない。** 横に並ぶのは操作の段階、または比較する条件。境界で複数の線が変化していても、同時に切り替える指示にはならない。初期化、固定入力、信号の順序は本文を読み、実際の配線や待ち時間は右上の実型番に対応する資料で確認する。

## ほかの例

- [74x74 と立ち上がり](../../usage/05_flipflops_latches/74x74/74x74.md)と[74x373 の透過と保持](../../usage/05_flipflops_latches/74x373/74x373.md)で、データが出力に反映される条件を比べる。
- [74x595](../../usage/05_flipflops_latches/74x595/74x595.md) のシフトと出力更新を別々に追う。
- [74x47](../../usage/06_encoders_decoders/74x47/74x47.md) の数字の形と、L になるセグメントの記号を見比べる。

## 図を更新する

型番ページの「使いどころ」と「動作例の照合」が根拠。本文の変更に合わせて [描画データ](../../scripts/usage_diagrams.txt) を1型番1行で編集する。新規のページでは「使いどころ」の冒頭に同じディレクトリの `operation.png` を挿入する。代替テキストは `型番　表題` とし、間を全角空白で区切る。

```text
74x86|2信号の不一致を検出|両方L,BだけH,両方H|I:A:L,L,H|I:B:L,H,H|O:Y:L,H,L
```

列は2〜5個。信号は `I`（入力）、`C`（操作）、`O`（観測）の合計2〜5行で、値の数を列数にそろえる。最後に `|!補足` を付けると図の左下に条件を示せる。

Python 3.12 での実行例。画像を見るだけなら準備は不要。

```text
git submodule update --init third_party/fonts/x12y12pxMaruMinya third_party/fonts/x8y12pxDenkiChip
python -m pip install Pillow==12.3.0
python scripts/make_usage_diagrams.py --apply
python scripts/make_usage_diagrams.py --check
```

[描画スクリプト](../../scripts/make_usage_diagrams.py) は照合欄の実型番を読み、[基板の配色](../../scripts/pcb_style.py)と[既存の書体](images/README.md)で図を作る。`--check` は型番の対応・画像リンク・表示幅・再描画した画素を検査する。本文の操作と期待結果が図と一致するかは別途読んで確認する。4000 系は[独立した作業コピー](https://github.com/radiann-kswg/4000SeriesCollection/blob/main/docs/design/usage.md)を `--root` で指定する。

比較図は [作図スクリプト](../../scripts/make_usage_comparisons.py) が基板の見た目で直接描く。Chrome か Edge を環境変数 `CHROME_PATH` に指定して `python scripts/make_usage_comparisons.py` を実行すると、アートボード（`.temp/diagrams/*.dc.html`）と PNG を書き出す。4000 系の3枚は隣の作業コピー `../4000SeriesCollection` に置く。描く値はスクリプトの中に持つので、型番ページの動作例を変えたときは読み合わせる。
