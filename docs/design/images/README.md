# 概要の図

リポジトリの読み方を人が読み取るための図です。Claude Design のキャンバス「リポジトリ README 図解」の頁「7400SeriesCollection」で作図し、PNG に書き出しました。

- 正本ではありません。内容の正本は下の表の「対応する箇所」です。食い違ったら正本を正とし、図を直します。
- 図を直すときは、キャンバスのアートボードを直してから書き出し直します。この PNG を画像編集で直しません。
- 件数（型番の数など）は図に入れていません。増えるたびに図が古くなるためです。

| ファイル | アートボード | 内容 | 対応する箇所 |
|---|---|---|---|
| `collection_features.png` | CollectionFeatures | 汎用型番ひとつから、調べる・資料をたどる・配線する・中を見る・仮想で動かす・現物で見せる、の 6 つへたどれる。README の最初の図 | `README.md`「できること」、`structures/README.md`、`pcb-demo/_carrier/README.md` |
| `collection_map.png` | CollectionMap | マスター（`overview/`）の汎用型番を軸に、`datasheets/`・`usage/`・`structures/`・`pcb-demo/` がつながる。`getstarting/` は Git 管理外 | `README.md` 冒頭と「ディレクトリ構造」、`AGENTS.md` |
| `data_flow.png` | CollectionData | 人が書くマスターと入手履歴から、スクリプトが分類別の一覧・購入予定・データシートの収集状況を作る流れ | `README.md`「データファイル」「スクリプト」、`scripts/split_overview_by_logic_category.py`・`merge_fp.py`・`autofill_gottenitems.py` |
| `tile_anatomy.png` | TileAnatomy | 標本タイル 1 枚の構成。ソケットと 20 個の接点、接点ごとの部品（スイッチ・押しボタン・LED・空き）。例は 74x161 | `pcb-demo/_carrier/README.md`、`pcb-demo/_carrier/tiles/index.json` |
| `tile_contacts.png` | TileContacts | DIP-14・16・20 を 20 ピンソケットへ挿したときの、ピン番号と接点番号の対応 | `pcb-demo/_carrier/README.md`、`scripts/generate_specimen_tile.py` |
| `tile_coverage.png` | TileCoverage | 仮想 IC の型番のうち、タイルがあるもの・今の規則で作れるもの・規則の追加が要るもの | `pcb-demo/_carrier/tiles/index.json`、`structures/scripts/virtual_part_sources.json` |
| `tile_pipeline.png` | TilePipeline | ピン仕様からタイルの設計データとタイル一覧ができ、現物とショールームがそれを使う流れ | `pcb-demo/REQUIREMENTS.md` D36〜D41、`pcb-demo/_carrier/README.md` |
| `usage_bus_turnaround.png` | BusTurnaround | 74x244 と 74x245 で、IC が駆動する線・外部が駆動する線・解放した線を見分ける。方向変更の4段階 | `usage/01_buffers_inverters/74x244/74x244.md`、`usage/09_registers/74x245/74x245.md` の動作例、`docs/design/usage.md` |

書き出し: 2026-12-11（5 枚を基板の見た目に変えて書き出し直し、`data_flow.png` を新しく作りました）。2026-12-12 に `collection_features.png` を足しました。この 1 枚は初めから基板の見た目で描いてあり、`pcb_style.py` を通していません。

`tile_*.png` の 4 枚は `scripts/make_tile_diagrams.py` がアートボード（`.temp/diagrams/*.dc.html`）を作り、`scripts/shoot_tile_diagrams.py` が `scripts/pcb_style.py` で基板の見た目に変えてから PNG に書き出します（ブラウザを環境変数 `CHROME_PATH` に指定します。フォントは `third_party/fonts/` から読みます）。タイル一覧と仮想 IC の一覧から描くので、タイルが増えたら作り直してキャンバスにも送ります。`tile_coverage.png` の「作れる・規則の追加が要る」は仮想 IC のピン一覧からの機械的な見立てで、一次資料の確認に代わるものではありません。

`tile_coverage.png` は 2026-12-15 に、タイル一覧が 72 設計・71 型番になった変更（74x27・74x74・74x109・74x112・74x126・74x163・74x164・74x165・74x174・74x175・74x227・74x295・74x393・74x595 の 14 型番を追加）に合わせて書き出し直し、キャンバスの TileCoverage にも送りました。ほかの 3 枚は作り直しても変わりませんでした。

`usage_bus_turnaround.png` は `scripts/make_usage_comparisons.py` が基板の見た目で直接描き、PNG まで書き出す（2026-12-13）。同じスクリプトが 4000SeriesCollection の比較図3枚も描く。

## 図の約束

- 図は基板の見た目にそろえています（2026-12-11 から）。緑の地が基板、白い字と線がシルク、四隅の金の輪が取付穴です。線の色は、金がデータ、水色が制御です。
- 太い枠の箱は軸になるデータと現物、細い枠の箱は読み物、破線の枠は Git 管理外の範囲です。
- 文字は図の幅 1128 px に対して 12 px 以上です。
- 書体はドット文字の 3 つで、どれも患者長ひっく（hicc）さんの作です。本文がマルミーニャ（x12y12pxMaruMinya、SIL OFL 1.1）、型番・信号名・ファイル名がでんきチップ（x8y12pxDenkiChip、SIL OFL 1.1）、18 px 以上の行にある電気特性の値（電圧・抵抗・時間など）がヘッドアップデイジー（x14y24pxHeadUpDaisy、作者サイトの独自ライセンス）です。でんきチップに無い Ω は、線の太さがそろうようにヘッドアップデイジーを倍の大きさで補います。
- マルミーニャとでんきチップは、作者の GitHub のリポジトリ（`hicchicc/x12y12pxMaruMinya`・`hicchicc/x8y12pxDenkiChip`）をサブモジュールとして `third_party/fonts/` に置いています。取得は `git submodule update --init third_party/fonts/x12y12pxMaruMinya third_party/fonts/x8y12pxDenkiChip` です。ライセンスは各サブモジュールの `OFL.txt` にあります。
- ヘッドアップデイジーは単独のリポジトリが無いので、作者サイト（`hicchicc.github.io/00ff/`）の `x14y24pxHeadUpDaisy.ttf` を `third_party/fonts/` に手で置きます（Git 管理外）。
- ドットをくずさないよう、文字は 12 px の倍数（ヘッドアップデイジーは 24 px）にそろえ、2 倍の解像度で書き出します。
- キャンバスのアートボードも同じ見た目です。`pcb_style.py` は白地のアートボードの色を対応表で写し、書体を当て、取付穴を足します。
