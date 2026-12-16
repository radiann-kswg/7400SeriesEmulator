# 4000 系への互換番号を数字だけに統一

## 目的と変更点

4000SeriesCollection の型番変更に合わせ、`overview/7400_series_ic_overview.json` と分類別 JSON 8 ファイルの `CompatiblePartNumbers` を更新した。例えば `74x40103` の参照先は `"40103"`。74 系自体の型番、同番号でも別機能の `74x4061` の扱い、他系列の互換番号は維持した。

`series4000/` の参照先を更新し、`74x4049` と `74x4050` の解説から対応する型番別ページにリンクした。

## 検証

```sh
git submodule update --init --recursive series4000
python series4000/scripts/check_overview.py --crossref overview/7400_series_ic_overview.json
python -m unittest discover -s scripts -q
```

移行前の 8ccc9c5 と比較し、マスターと分類別 JSON は 4000 系 27 組の互換番号だけが変わった。双方向の対応が一致し、一時ディレクトリで `scripts/split_overview_by_logic_category.py` による再分類後も全互換番号が一致した。テスト 10 件成功。

## 残課題

過去の参照先を使っている作業コピーでは、上記コマンドで入れ子の構造資料まで更新する。
