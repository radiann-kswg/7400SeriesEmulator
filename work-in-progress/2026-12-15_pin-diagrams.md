# 2026-12-15　型番から端子と信号の経路を調べる

## 目的と変更点

[使用例](../usage/index.md)の各ページに「ピン配置と配線」を設けた。実型番、外形、端子番号、信号名と方向、配線例を同じ図で引ける。上面図は拡大可能で、文字版と資料の該当頁を併記した。配線例は対象の機能を調べる手順の一部。電源条件、未使用入力の処理、必要な外付け部品は個別の仕様に従う。

- [端子記録](../docs/design/pinouts.json) は DIP 711 件と QUIP 1 件、計 14,036 端子。主資料の PDF は URL 単位で 246 件。版・参照日・頁・読み取り信頼度を記録。図ごとに同じ資料の別品種と区別した。
- [未掲載の理由](../docs/design/pinout_pending.json) は 31 件。[読み方と型番一覧](../usage/datasheets.md#端子図の読み方)から個別の確認範囲に移れる。外形の存在と、端子表を照合できたかを分けて扱う。
- 74x281 は記憶時の演算選択と A 入力を動作図にも反映した。74x819 は SDAS105A の機能表を追加。26 型番から構造図を案内した。

## 再生成と検査

[生成処理](../scripts/make_pin_diagrams.py)は両 Collection で共用する。既定は検査。更新時は対象リポジトリを確認して --write を加える。4000 系の Markdown は同リポジトリの scripts/sync_collection.py で生成する。

~~~sh
python scripts/make_pin_diagrams.py --check
python scripts/make_pin_diagrams.py --root ../4000SeriesCollection --check
python -m unittest discover -s scripts
python ../7400SeriesStructures/scripts/check_part_references.py --collection .
~~~

端子番号の重複、範囲外、電源・基準端子の欠落、NC や名称保留中の端子を配線例に使う誤りを検査する。公開マスターに isDIP がある場合は外形と照合する。74x481 は DIP と QUIP の併売のため true と QUIP の図が両立する。

## 清書のための再照合

端子原稿 120 型番で、負論理の記号、出力形式、配線例、出典の版・ページを再確認した。74x166 の 15 番は並列読込み、16 番は電源。74x125 と 126 は許可レベルが逆になる。74x05・07 はオープンドレイン、74x06 はオープンコレクタで、実型番を区別した。端子の検査にこれらの組合せを追加した。

構造資料だけにある 74x33・276・1034 は、同リポジトリの [端子原稿](https://github.com/radiann-kswg/7400SeriesStructures/blob/main/docs/design/pinouts.json) に 48 端子を収録した。Collection の 743 型番とは別に数える。

掲載を見送った 31 件は、外形の対象外 14 件、DIP 品の番号未確認 2 件、外形未確定 15 件。後者のうち 7 件はメーカーの接続図・論理記号の番号を [番号索引](../usage/datasheets.md#端子図の読み方) に分けた。74x311 の 17 番、312 の 7・14 番を NC と推定しない。74x59 と 119 の二次資料は調査の手がかりにとどめた。

### 清書の照合

[照合スクリプト](../scripts/check_pin_figures.py) は PNG の有無、型番別 Markdown の代替テキストと資料リンクの行を検査する。原稿が先に変わったときは再書き出しが必要な型番を表示する。PNG 内の端子記号、方向や色は別途目視で確認する。独立した作業コピーを指定する。

~~~sh
python scripts/check_pin_figures.py --structure ../7400SeriesStructures
python scripts/check_pin_figures.py --root ../4000SeriesCollection --structure ../4000SeriesStructure
~~~

## 残課題

74x694・695 は選択表で DIP を確認できたが、各端子の役割は未確認。74x334・336 は端子表と接続図の入力名が食い違う 10 本ずつを IN* と表示し、配線例には使用していない。74x933 は予備仕様とシリーズ共通の注文表に基づき、個別の発注記号は未確認。Collection の図は Structures の pins.png と同じ清書の PNG。実機試験は行っていない。
