# 4000SeriesCollection を `series4000/` サブモジュールとして追加

## 目的

CMOS 4000 シリーズの実品を収録する別リポジトリ [4000SeriesCollection](https://github.com/radiann-kswg/4000SeriesCollection) を、本リポジトリから参照できるようにする。`74x40NN`・`74x4010N` の `CompatiblePartNumbers`（`4002` の形）の参照先になる。

## 変更点

- `.gitmodules` と `series4000/`: サブモジュールを追加した。参照先は 4000SeriesCollection の main の 4898eb1。
- `AGENTS.md`: 「4000 シリーズ（`series4000/` サブモジュール）」の節を追加した（対応の持ち方、突き合わせのコマンド、編集は 4000 側で行うこと、片方向であること）。
- `README.md`: フォルダの構成に `series4000/` を足し、`CompatiblePartNumbers` の説明に突き合わせのコマンドを足した。

## 検証結果

- `python series4000/scripts/check_overview.py --crossref overview/7400_series_ic_overview.json`: 4000 側 140 件、7400 側との対応は一致 27 組、食い違い 0 件。
- 本リポジトリのスクリプトが走査するのは `usage/`・`datasheets/`・`pcb-demo/`・`overview/` の下で、`series4000/` は対象にならない（`scripts/*.py` の `glob`・`rglob` の起点を確認）。

## 残課題

- 7400SeriesProcessor は `collection/` をサブモジュールに持つ。入れ子のサブモジュールは初期化しない決まりなので、`collection/series4000` は空のままになる。Processor 側の文書への追記は、Processor の `collection` の参照先を進めるときに行う。
- 7400SeriesStructures への 4000B の構造頁の追加は未着手。
- 4000 側の機能照合（出典登録済みの 88 型番、照合済み 116 件）が 53b6006 で入ったので、サブモジュールの参照先を 53b6006 に進めた。出典の無い 24 型番の照合が進んだら、また進める。
- 出典を追加した 24 型番の照合で 4000 側の 140 型番がすべて照合済みになった（1595c13）ので、参照先を 1595c13 に進めた。
- 4000 側が 4000SeriesStructure を `structures/` にサブモジュールとして持った（57f1897、Structure は 09ee856）ので、参照先を 57f1897 に進めた。7400 側からは `series4000/structures/` の入れ子になり、取得は `git submodule update --init --recursive`。7400 側のスクリプトは `series4000/` の中を読まない。
