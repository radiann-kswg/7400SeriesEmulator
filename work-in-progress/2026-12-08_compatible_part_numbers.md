# 互換型番フィールドの追加

## 目的と変更点

- `overview/7400_series_ic_overview.json` および該当する9個の `overview/categories/*.json` に、機能上対応する他系列の汎用型番を文字列配列として記録する `CompatiblePartNumbers` を追加した。
- 4000系は前回の調査で確認した27件を登録した。例として `74x40103` は `40103`。同じ数字のRCA `CD4061A` はSRAMで、TI `SN74HC4061` は発振回路付きカウンタのため、`74x4061` は対象外とした。 [40シリーズ互換品の調査記録](2026-12-08_74x40xx_compatibility.md)
- キリル型番は既存資料と照合できた3件を登録した。旧刻印を含む実型番の表記はデータシート参照情報で確認できる。 [データシート参照情報](../datasheets/datasheet_sources.json)
- `README.md` にフィールドの用途と記載例、部品を置換する際の照合範囲を記載した。

| 汎用型番 | 互換番号 | 照合した型番と根拠 |
| --- | --- | --- |
| `74x50` | `K1x55LR1` | 装置技術資料の印刷 p.29 表8が旧表記 `К1ЛР551` と後継表記 `К155ЛР1` を併記。後継表記を基に汎用番号を記載した。 [装置技術資料](https://djvu.online/file/SK39KkKa4AD9W)・[К155ЛР1 の技術資料](https://doc.platan.ru/pdf/datasheets/russia/K155LR1.pdf) |
| `74x53` | `K1x31LR3` | `К131ЛР3` は `74H53` 相当の2-2-2-3入力のAND-OR-INVERT。標準 `7453` は2-2-2-2入力。 [К131ЛР3 の技術資料](https://ipelectron.ru/upload/iblock/a7b/a7b33cd3_1c60_11e3_a2b2_000423b8155e_a7b33cdc_1c60_11e3_a2b2_000423b8155e.pdf#page=1)・[対応表](https://deramp.com/downloads/mfe_archive/050-Component%20Specifications/Soviet/Soviet%20Cross%20Reference.pdf#page=15)・[Fairchild TTL Data Book PDF 142頁](https://bitsavers.trailing-edge.com/components/fairchild/_dataBooks/1978_Fairchild_TTL_Data_Book.pdf#page=142) |
| `74x141` | `K1x551D1` | `К155ИД1` に対する台帳表記。 [К155ИД1 の技術資料](https://static.chipdip.ru/lib/918/DOC005918323.pdf) |

## 検証

- 更新前のJSONと比較し、既存743件の型番順と既存フィールドの値を維持した。追加した30件の互換番号はマスターと分類別JSONで一致し、型番・互換番号に重複はなかった。
- 一時ディレクトリで `scripts/split_overview_by_logic_category.py` を実行し、分類別JSONの互換番号が再生成後も一致することを確認した。`scripts/sync_category_fields.py` のマスター更新処理でも差分が生じないことを確認した。
- `.venv/Scripts/python.exe -X utf8 -m unittest discover -s scripts -v` で5件合格。`git -c diff.ignoreSubmodules=all diff --check` で差分の空白エラーなし。

## 残課題

- 別のファミリやパッケージへ適用する場合は、対象の実型番の資料でピン配置、動作条件および電気特性を確認する。
