# 7400 シリーズ汎用 IC Collection Database

**7400 シリーズ汎用ロジック IC を、調べる・配線する・中身を見る・現物を動かして見せるためのデータベースです。どの資料も汎用型番 `74xNN` でつながっています。**

型番を 1 つ決めると、機能とレア度、データシートの出典、配線の要点と回路例、ゲートとトランジスタの構造、Unity・.NET・JavaScript で動く仮想 IC、現物を挿して動かす展示基板まで、同じ番号でたどれます。

![図1　汎用型番ひとつから、調べる・資料をたどる・配線する・中を見る・仮想で動かす・現物で見せる、の 6 つへたどれる](docs/design/images/collection_features.png)

## できること

| やりたいこと | ここにあるもの | 入口 |
| --- | --- | --- |
| 型番を調べる | 743 型番のマスター（機能の説明・レア度・互換型番）と、19 の分類別一覧 | [`overview/7400_series_ic_overview.json`](overview/7400_series_ic_overview.json)、[`overview/categories/`](overview/categories/) |
| 配線の前に確かめる | 743 型番の使用例・資料案内と、回路例 173 件。607 型番には動作図がある。ピン配置や真理値表は、一次資料で照合した項目にだけ確認済みの印が付く | [`usage/index.md`](usage/index.md) |
| 資料の出典をたどる | 型番ページから PDF の該当頁へ進める。動作図のない 136 件は、機能・選択表を読める 132 件と機能が未照合の 4 件に分けた。出典 JSON には図鑑外の既存 4 件を含む 617 型番を登録 | [資料の読み方と確認範囲](usage/datasheets.md)、[TI 35 品種の端子と測定条件](usage/datasheet-notes.md)、 [`datasheets/datasheet_sources.json`](datasheets/datasheet_sources.json)、[収集状況](datasheets/7400_series_ic_datasheet_collection_status.json) |
| 回路の中身を読む | 図鑑の全 743 型番から、資料で分かる範囲を確認できる。ゲートレベルの構造の型と、ロジックファミリ別のトランジスタレベルの構造（KiCAD の回路図と SVG） | [`structures/`](https://github.com/radiann-kswg/7400SeriesStructures)（サブモジュール） |
| 仮想 IC で動かす | Unity・.NET・JavaScript で同じ動きをする仮想 IC 180 型番 | [仮想 IC の使い方](https://github.com/radiann-kswg/7400SeriesStructures/blob/main/unity/Documentation~/usage.md) |
| 現物を動かして見せる | 展示基板 Specimen Tile の KiCad 設計 71 型番（共通基板を含む 72 設計）。ソケットに挿した現物の IC を、スイッチと LED で動かす | [設計・再開・検査手順](pcb-demo/SAMPLE_PCBA.md)、[キャリア仕様](pcb-demo/_carrier/README.md)、[目次](pcb-demo/index.md) |
| 仮想の展示に使う | タイルの接点の構成（名前・向き・部品）を機械で読める一覧。VRChat のショールーム（別のリポジトリ）がこれを読む | [`pcb-demo/_carrier/tiles/index.json`](pcb-demo/_carrier/tiles/index.json) |

使用例・資料案内・展示基板は 2026 年 12 月 15 日時点、仮想 IC の件数は 2026 年 12 月 12 日時点です。PDF 本体は Git に含めません。展示基板は、試作した 3 型番（74x00・74x244・74x273）の外観とスイッチの切り替えまで確かめてあり、電気的な動作確認はこれからです。ほかのタイルは設計データまでで、次の発注はその確認のあとに見積もります（[Issue #5](https://github.com/radiann-kswg/7400SeriesCollection/issues/5)）。

## どこから触るか

| 立場 | 最初に開くもの |
| --- | --- |
| 型番の使い方を知りたい | [`usage/index.md`](usage/index.md) で分類から型番を選ぶ |
| 展示基板の仕組みを知りたい | [`pcb-demo/_carrier/README.md`](pcb-demo/_carrier/README.md)、下の図3 |
| データをプログラムから使いたい | [`overview/7400_series_ic_overview.json`](overview/7400_series_ic_overview.json) と [`pcb-demo/_carrier/tiles/index.json`](pcb-demo/_carrier/tiles/index.json)。書式は「詳しく」の「データファイル」と [`pcb-demo/_carrier/README.md`](pcb-demo/_carrier/README.md) |
| 仮想 IC を自分のプロジェクトに入れたい | [7400SeriesStructures](https://github.com/radiann-kswg/7400SeriesStructures) の README |
| このリポジトリを直したい | [`AGENTS.md`](AGENTS.md)（Codex・Claude・Copilot 共通の規則の正本）と、下の「まず試す」 |

## しくみ

マスター（`overview/`）を軸に、資料（`datasheets/`）、使い方（`usage/`）、回路構造（`structures/`）、現物の展示基板（`pcb-demo/`）がつながります。入手と購入の記録（`getstarting/`）は私物の情報なので、Git では管理していません。

![図2　マスターの型番を軸に、資料・使い方・回路構造・現物の展示がつながる](docs/design/images/collection_map.png)

- 型番は、どのファイルでも汎用表記の `74xNN` で書きます。実際の型番（`SN74HC00N` など）は、入手と資料の記録の中にだけ書きます。
- ピン配置・真理値表・電気特性は、一次資料で照合してから書きます。データシートの図表と文章は転載しません。
- 展示基板は、現物の DIP IC をソケットに挿して、動いている状態で見せます。全型番で基板の形は同じです。

![図3　標本タイル 1 枚の構成。ソケットと 20 個の接点、接点ごとの部品](docs/design/images/tile_anatomy.png)

## まず試す

サブモジュールごと取得して、テストを実行します（Windows の手順は「詳しく」の「スクリプト」にあります）。

```sh
git clone --recurse-submodules https://github.com/radiann-kswg/7400SeriesCollection.git
cd 7400SeriesCollection
sh scripts/setup-dev.sh
.venv/bin/python -m unittest discover -s scripts -v
```

## 詳しく

見出しを開くと、その項目の説明が出ます。

<details>
<summary><b>このリポジトリの目的</b>　コレクション管理から展示基板まで</summary>

このリポジトリは以下の目的で運用されています：

- **コレクション管理**: 入手済み IC の記録と管理
- **在庫追跡**: 所持している IC 型番の一覧化
- **購入計画支援**: レア度別の購入予定リスト
- **データシート管理**: メーカー別データシートの収集状況追跡
- **回路設計ナレッジベース**: 実際の使用例・回路設計情報の蓄積
- **汎用型番チートシート**: `74xNN` ごとの要点・注意点・一次資料確認の導線
- **現物の展示基板**: 収集した DIP IC を動いている状態で見せる Specimen Tile（`pcb-demo/`）

</details>

<details>
<summary><b>ディレクトリ構造</b>　フォルダごとの役割</summary>

```
7400SeriesCollection/
├── overview/                             # overview系データ
│   ├── 7400_series_ic_overview.json      # マスターデータ：全IC情報
│   └── categories/                       # 上記マスタを論理分類で分割したJSON群
├── datasheets/                           # データシート管理
│   ├── 7400_series_ic_datasheet_collection_status.json
│   └── _download/                        # ダウンロード済みPDF保管
│       ├── FAIRCHILD(FairchildSemiconductor)/
│       ├── PHILIPS(NXPSemiconductors)/
│       ├── RENESAS/
│       ├── TI(TexasInstruments)/         # 型番プレフィックス別（直下に PDF は置かない）
│       │   ├── CD74HC/
│       │   ├── SN74/                     # 無印（標準 TTL）
│       │   └── SN74{ABT,AHC,ALS,AS,F,HC,LS,S}/
│       ├── TOSHIBA/
│       └── UTC(UnisonicTechnologies)/
├── docs/design/images/                   # 概要の図（この README の図1〜7）
├── getstarting/                          # 入手・購入管理【git 管理外】
│   ├── 7400_series_ic_collection_acquisition_history.json
│   ├── 7400_series_ic_purchase_plan_normal_or_lower.json
│   ├── 7400_series_ic_purchase_plan_rare.json
│   ├── 7400_series_ic_purchase_plan_maniac.json
│   ├── 7400_series_ic_purchase_wishlist_very_nerd.json        # SSR・UR
│   └── 7400_series_ic_purchase_wishlist_legendary_nerd.json   # LU
├── pcb-demo/                             # デモ基板 Specimen Tile（要件・共通キャリア・型番別 KiCAD）
├── scripts/                              # 自動化スクリプト
│   ├── autofill_gottenitems.py          # データシート情報自動同期
│   ├── merge_fp.py                      # データ統合処理
│   ├── refine_descriptions.py           # 説明文洗練化
│   ├── split_overview_by_logic_category.py # overviewを論理分類で分割
│   └── sort_datasheet_by_partnumber.py  # データシートソート
├── series4000/                           # 【サブモジュール】CMOS 4000 シリーズの収集データベース（4000SeriesCollection）
├── structures/                           # 【サブモジュール】回路構造資料と仮想 IC（7400SeriesStructures）
├── third_party/fonts/                    # 【サブモジュール】図に使う書体
├── work-in-progress/                     # 調査と照合の記録
└── usage/                                # 回路設計実例
  ├── 06_encoders_decoders/             # カテゴリ
  │   └── 74x141/                       # パーツ番号
  │       ├── 74x141.md                 # チートシート（自動生成）
  │       └── 01_simple_nixie_tube_demo.md  # 実回路例（手書き）
  └── A_combinated_samples/
    └── 74x181,182/                   # 複数IC連携サンプル（カンマ区切り）
```

</details>

<details>
<summary><b>データファイル</b>　マスター、入手管理、データシート管理の JSON</summary>

![図4　マスターと入手履歴から、分類別の一覧・購入予定・データシートの収集状況ができる流れ](docs/design/images/data_flow.png)

### マスターデータ

#### `overview/7400_series_ic_overview.json`

全 7400 シリーズ IC の基本情報を格納するマスターデータベース。
4000 シリーズ由来の 74 系 CMOS 品とその派生品も `74x4002` や `74x40103` の形式で収録する。対応する 4000 系型番、メーカー資料、流通に基づくレア度は [40 シリーズ互換品の調査記録](work-in-progress/2026-12-08_74x40xx_compatibility.md) を参照。

```json
{
  "PartNumber": "74x00",
  "isDIP": true,
  "Description": "Quad 2-input NAND gate",
  "Description_JP": "4回路2入力NANDゲート",
  "Rarity": "Commons"
}
```

#### ロジック番号ごとの外形

`isDIP` は、同じ番号の各ファミリについて旧版を含むメーカー資料で確認した外形を表します。分類別 JSON と入手履歴の汎用型番行にも同じ判定を使います。

| 値 | 意味 |
|---|---|
| `true` | DIP 品がある。PDIP、CDIP、細幅 DIP、DIL を含み、他の外形が併存しても該当 |
| `null` | DIP 品がなく、QUIP などの類似パッケージがある |
| `false` | DIP 品も QUIP などの類似品もない |
| キー省略 | 外形を判定する資料が不足 |

例えば `74x481` は QUIP と DIP の両方があるので `true` です。[判定根拠と保留番号](work-in-progress/2026-12-15_isDIP.md)を参照してください。現物の外形や現在の入手可否は実型番ごとに確認してください。

#### 互換番号

`CompatiblePartNumbers` は、資料で機能上の対応を確認できた場合に記載する任意の文字列配列。
`74x40103` では `["40103"]`、`74x141` では `["K1x551D1"]` とする。分類別 JSON にも同じ値を収録する。
特定のロジックファミリだけに対応する場合がある。たとえば `74x53` の `K1x31LR3` は `74H53` に対応する。 [互換番号の照合記録](work-in-progress/2026-12-08_compatible_part_numbers.md)

先頭が 4 の数字列（4 桁または 5 桁）は、サブモジュール [`series4000/`](https://github.com/radiann-kswg/4000SeriesCollection)（4000SeriesCollection）の汎用型番に対応する。4000 側のマスターにも逆向きの互換番号（例 `74x40103`）を書き、次のコマンドで両方向を突き合わせる。

```sh
python series4000/scripts/check_overview.py --crossref overview/7400_series_ic_overview.json
```
部品を置き換える際は、選んだ実型番の資料でピン配置、動作条件および電気特性を確認する。

**レア度分類**:

- **一般流通品**: `Commons`, `Normal`, `Normal+`, `Rare`, `SuperRare`
- **廃止品/特殊品**: `Abolition(R+)`, `Maniac(SR+)`, `ManiacRare(SSR)`, `VeryNerd(UR)`, `LegendaryNerd(LU)`

最上位の `LegendaryNerd(LU)` は、個人での小口入手が `74x508` 並みかそれ以上に難しい品です。[判定記録](work-in-progress/2026-12-13_legendary_nerd.md)に実型番、出典、比較した販売情報をまとめています。

`FakeCaution` は `true` が注意が必要、`null` が未判定、`false` が注意不要です。公開マスターではキーの省略も未判定とします。レア度と独立して扱います。番号に付いた注意は、すべての系列や個体が贋作という判定を意味しません。入手分の判定を別の出品や番号全体に引き継ぎません。

### 入手管理データ

> **⚠️ `getstarting/` は git 管理外です。** 購入先・コメントを含む私物情報のため、データシート PDF と同様に `.gitignore` で除外しています。ファイルはローカルに存在し、参照するスクリプトはそのまま動作します。クローンしただけの環境では存在しません。

#### `getstarting/7400_series_ic_collection_acquisition_history.json`

実際に入手した IC の記録（購入先、コメント含む）。

```json
{
  "PartNumber": "74x00",
  "isDIP": true,
  "GetStartingECS_JP": ["秋月電子", "Amazon"],
  "Comments": ["Amazonの74HCシリーズICキットから入手"],
  "GottenItemsMN_CMOS": ["74HC00N", "SN74HC00N"],
  "GottenItemsMN_TTL": ["SN74S00N"],
  "GottenItemsMN_Other": [],
  "GottenItemsCheck": {
    "74HC00N": {"ItemState": "owner", "FakeCaution": false, "isConfirmated": true},
    "SN74HC00N": {"ItemState": "photo", "FakeCaution": true, "isConfirmated": null},
    "SN74S00N": {"ItemState": "received", "FakeCaution": null, "isConfirmated": null}
  },
  "FakeCaution": true,
  "isConfirmated": null
}
```

#### 台帳の三値判定

上の状態値は説明用の例です。[用語集](GLOSSARY.md)も参照してください。入手履歴では `GottenItemsMN_*` の実型番と同じキーを `GottenItemsCheck` に置きます。注文履歴（`getstarting/7400_series_ic_collection_order_history.json`）では `Orders[].Items[]` の各明細に同じ項目を置きます。同じ実型番の再注文も、その入手分の受領・判定を個別に記録します。

入力は `ItemState` と `FakeCaution` です。判定する根拠がなければ `null` を明記します。写真の重複は配置・向き・周辺の刻印を突き合わせます。メールだけで現物の型番や真贋は決めません。

| ItemState | 意味 | FakeCaution が false | true または null |
| --- | --- | --- | --- |
| `unreceived` | 実物未受領 | false | false |
| `received` | 受領済み、実型番の現物照合が未了 | null | null |
| `photo` | 写真の刻印で型番を特定 | true | null |
| `owner` | 本人が現物で型番を特定 | true | null |
| `null` | 受領状況が不明 | null | null |

右の2列が `isConfirmated` の計算結果です。注意が必要な間は確認済みにしません。写真が届いていなくても本人の照合記録を採用できます。写真の不足と実物の未受領は区別します。

汎用型番の行は入手履歴の実型番だけを [trit-logic v0.5.0](https://github.com/radiann-kswg/trit-logic/tree/v0.5.0) で集計します。`FakeCaution` は `or`（1件でも注意が必要なら true、すべて注意不要なら false）、`isConfirmated` は `consensus`（全件 true または全件 false のときだけその値）。それ以外と空の行は null です。注文履歴から入手履歴への自動転記は行いません。

Node.js 24.2 以降と Git を使用します。台帳がない環境でもテストは実行できます。入力欄の編集後は `check` で差を確認し、`update` で2台帳の計算欄を更新します。入手履歴の `isDIP` はマスターの同じ番号から同期し、キー省略も反映します。マスターにない番号では入手履歴の値を保持します。

```sh
npm --prefix tools/ledger ci --ignore-scripts
npm --prefix tools/ledger test
npm --prefix tools/ledger run check
npm --prefix tools/ledger run update
```

### データシート管理

#### `datasheets/7400_series_ic_datasheet_collection_status.json`

各パーツのデータシート入手状況を追跡。

```json
{
  "PartNumber": "74x00",
  "GottenItems_MakerOfDataSheet": {
    "SN74HC00N": "TI(Texas Instruments)",
    "74HC00N": "(収集予定:NXP Semiconductors)",
    "74S00N": "(保留)"
  }
}
```

**ステータス表記**:

- `"メーカー名"`: データシート入手済み
- `"(収集予定:メーカー名)"`: 未入手、収集予定
- `"(保留)"`: 収集保留中

</details>

<details>
<summary><b>スクリプト</b>　開発環境、テスト、データの同期と分割</summary>

### Python 開発環境とテスト

リポジトリルートで Python 3.14 の仮想環境を作成します。データ管理と PDF 処理の依存関係は `requirements.txt` に固定しています。基板配置に使う `pcbnew` と KiKit は KiCad 側の Python 環境で実行します。

**Windows（PowerShell）**。Python 本体を Codex からも読める場所に置くには、初回に Python Install Manager で次を実行します。

```powershell
py install --target=.venv/base 3.14
.\.venv\base\python.exe -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

作成済みの環境では、Codex・Copilot ともに次のコマンドでテストできます。VS Code の Python 拡張で別の環境が選択されている場合は、「Python: Select Interpreter」でこの実行ファイルを選択してください。

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s scripts -v
```

**Linux（Codex・GitHub Copilot）**。`python3` と `venv` が利用できる環境で実行します。

```sh
sh scripts/setup-dev.sh
.venv/bin/python -m unittest discover -s scripts -v
```

Codex のクラウド環境でセットアップコマンドを指定する場合は `sh scripts/setup-dev.sh` を登録します。GitHub Copilot のクラウドエージェントでは、既定ブランチの [セットアップワークフロー](.github/workflows/copilot-setup-steps.yml) が同じコマンドを実行します。テストには公開データと一時ディレクトリを使います。

### データシート情報の自動同期

入手履歴からデータシート収集状況を自動生成：

```bash
python3 scripts/autofill_gottenitems.py
```

### データ統合処理

`merge_fp.py` はマスター全件からレア度別の購入予定 JSON を再生成します。手元の台帳から外していた型番も再び作られるため、選別済みの台帳を移行する際は対象行だけを移してください。

```bash
python3 scripts/merge_fp.py
```

### マスターデータの論理分類分割

Wikipedia の 7400 シリーズ機能分類を参考に、`overview/7400_series_ic_overview.json` を分類別 JSON に分割して `overview/categories/` に出力します。

```bash
python3 scripts/split_overview_by_logic_category.py
```

出力される分類ファイル（例）:

- `01_buffers_inverters.json`
- `02_nand_and_gates.json`
- `03_nor_or_gates.json`
- `04_xor_xnor_gates.json`
- `05_flipflops_latches.json`
- `06_encoders_decoders.json`
- `07_data_selectors_mux_demux.json`
- `08_counters.json`
- `09_registers.json`
- `10_arithmetic.json`
- `11_error_detection_correction.json`
- `12_memory_storage.json`
- `13_programmable_logic.json`
- `14_system_controllers_timing.json`
- `15_interfaces_links.json`
- `16_analog_mixed_signal.json`
- `17_expanders.json`
- `18_carry_generators.json`
- `99_other.json`

### VS Code タスク

VS Code から実行可能なタスク：

- **Generate FP/ALL JSONs**: データ統合処理
- **Refine Descriptions**: 説明文洗練化
- **Regenerate ALL after refine**: 洗練後の再生成

※ これらのタスクは `scripts/merge_fp.py` / `scripts/refine_descriptions.py` を実行します。

</details>

<details>
<summary><b>メーカー型番接頭辞</b>　接頭辞からメーカーを読む</summary>

| 接頭辞               | メーカー                            |
| -------------------- | ----------------------------------- |
| `SN74*`, `CD74*`     | TI (Texas Instruments)              |
| `U74*`               | UTC (Unisonic Technologies)         |
| `HD74*`              | RENESAS                             |
| `TC74*`              | TOSHIBA                             |
| `MM74*`, `MC74*`     | FAIRCHILD (Fairchild Semiconductor) |
| `74HC*` (接頭辞なし) | PHILIPS (NXP Semiconductors)        |

</details>

<details>
<summary><b>使い方の資料（<code>usage/</code>）</b>　回路設計例とチートシート</summary>

### 回路設計例の作成

`usage/`ディレクトリに実際の回路設計例を追加できます。

#### ディレクトリ命名規則

```text
usage/
└── {カテゴリ名}/
  └── 74x{型番}/
    ├── 74x{型番}.md  # チートシート（自動生成）
    ├── 01_*回路名.md
    ├── 02_*回路名.md
    └── ...
```

### 汎用型番チートシート（usage/{カテゴリ名}/{74xNN}/{74xNN}.md）

`overview/7400_series_ic_overview.json` を元に、汎用型番（`74xNN`）ごとのチートシートを生成します。

- 入口: [usage/index.md](usage/index.md)
- 生成スクリプト: [scripts/generate_usage_cheatsheets.py](scripts/generate_usage_cheatsheets.py)

```bash
python3 scripts/generate_usage_cheatsheets.py
```

方針: ピン配置/真理値表/電気特性などの断定は一次資料が必要なため、未検証のまま書かない（リンクとチェックリスト中心）。

複数 IC 連携のシリーズは `usage/A_combinated_samples/74x181,182/` のようにカンマ区切りでまとめる。

#### 必須記載項目

1. 回路概要
2. 回路の仕様
3. ピンアサインと配線方法
4. 必要部品リスト
5. 配線の注意事項
6. 表示器の対応（LED、7 セグ、ニキシー管等）
7. 動作確認手順
8. トラブルシューティング
9. 回路の拡張性

詳細は [AGENTS.md の回路設計ドキュメント作成ガイド](AGENTS.md#回路設計ドキュメント作成ガイドusage)を参照。

</details>

<details>
<summary><b>展示基板 Specimen Tile（<code>pcb-demo/</code>）</b>　現物を動かして見せる基板、タイルの一覧、ショールームとの連携</summary>

収集した現物の DIP IC をソケットに挿し、**その IC が実際に動いている状態**で展示する基板群。
「本物の元素を封入した周期表」の 7400 シリーズ版という位置づけ。

全タイルで回路トポロジは共通で、型番ごとに変わるのは**電源ピン配線・未実装セル・シルクの 3 点だけ**。
基板を生成する前に、ピン数・VCC/GND の位置・各ピンの方向を一次資料で照合する。記録方法は [基板要件 §4.1](pcb-demo/REQUIREMENTS.md) を参照。

| ドキュメント | 内容 |
|---|---|
| [`pcb-demo/REQUIREMENTS.md`](pcb-demo/REQUIREMENTS.md) | 要件定義（決定事項・制約・段階計画・非目標・リスク） |
| [`pcb-demo/_carrier/README.md`](pcb-demo/_carrier/README.md) | 共通キャリア設計仕様（回路方式・定数・命名規則・生成規則） |
| [`pcb-demo/ORDER_CHECKLIST.md`](pcb-demo/ORDER_CHECKLIST.md) | JLCPCB 発注チェックリスト（発注ゲート） |
| [`pcb-demo/PCBA_REVIEW_PROCEDURE.md`](pcb-demo/PCBA_REVIEW_PROCEDURE.md) | PCBA のチェック結果の反映と再レビューの手順 |
| [`pcb-demo/index.md`](pcb-demo/index.md) | 型番別 KiCAD プロジェクト一覧 |

![図5　DIP-14・16・20 を 20 ピンソケットへ挿したときの、ピン番号と接点番号の対応](docs/design/images/tile_contacts.png)

![図6　ピン仕様からタイルの設計データとタイル一覧ができ、現物とショールームがそれを使う流れ](docs/design/images/tile_pipeline.png)

タイルの一覧 [`pcb-demo/_carrier/tiles/index.json`](pcb-demo/_carrier/tiles/index.json) は、型番ごとの接点の構成（接点の名前・向き・部品）を機械で読める形にしたものです。VRChat のショールームなど、現物以外の展示もこの一覧を読みます。書式は [`pcb-demo/_carrier/README.md`](pcb-demo/_carrier/README.md) にあります。

図7 は 12 月 15 日に追加した 14 型番（[検証記録](work-in-progress/2026-12-15_sample_pcba.md)）を含みます。残りは [未設計型番の一覧](pcb-demo/_carrier/remaining.md) を参照してください。

![図7　仮想 IC の型番のうち、タイルがあるもの・今の規則で作れるもの・規則の追加が要るもの](docs/design/images/tile_coverage.png)

</details>

<details>
<summary><b>回路構造と仮想 IC（<code>structures/</code>）</b>　ゲートとトランジスタの構造、Unity・.NET・JavaScript の仮想 IC</summary>

回路の中身（図鑑の全 743 型番から、資料で分かる範囲を確認できる。ゲートレベルの構造の型と、ロジックファミリ別のトランジスタレベルの構造）は、サブモジュール [7400SeriesStructures](https://github.com/radiann-kswg/7400SeriesStructures) にあります。Unity・.NET・JavaScript で動く仮想 IC も Structures 側で配布しています（導入方法は [`structures/unity/Documentation~/usage.md`](structures/unity/Documentation~/usage.md)）。収集済みの型番のうち仮想 IC にした範囲は [作業記録](work-in-progress/2026-12-10_expand_virtual_7400_catalog.md) にあります。

</details>

<details>
<summary><b>データ整合性と禁止事項</b>　JSON を直すときの決まり</summary>

### データ整合性の維持

このプロジェクトは複数の JSON ファイル間で整合性を保つ必要があります：

- **PartNumber**: すべてのファイルで`74x`形式を使用
- **文字エンコーディング**: UTF-8 を厳守
- **配列順序**: PartNumber 昇順を維持
- **型番表記**: 汎用表記（`74x00`）と実際の型番（`SN74HC00N`）を区別

### 禁止事項

1. 既存データの意図しない改変
2. PartNumber 体系の破壊（`74x`形式の維持）
3. 文字コードの変更（UTF-8 厳守）
4. JSON スキーマの勝手な変更
5. ファイル間の不整合を引き起こす操作

</details>

<details>
<summary><b>参照リソース</b>　外部の一覧と開発ガイドライン</summary>

- [List of 7400-series integrated circuits - Wikipedia](https://en.wikipedia.org/wiki/List_of_7400-series_integrated_circuits)
- [AGENTS.md](AGENTS.md) - 詳細な開発ガイドライン（Codex・Claude・Copilot 共通の単一の正本）

</details>

## ライセンス

MIT License（[LICENSE](LICENSE)）。

**創作ロールプレイプロンプトは、このリポジトリの MIT ライセンスの対象に含みません。** 外部またはプロジェクト設定から参照するキャラクター設定とプロンプトは、出典で示された権利者の利用条件に従います。百花繚乱研究所のキャラクターについては、[百花繚乱研究所ガイドライン](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/develop/guideline.md)を参照してください。このリポジトリに置く [`SOUL.md`](SOUL.md)（「六花雙葉」のロールプレイプロンプトの写し）は CC BY-NC 4.0 で、条件は [ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) にあります。

**ハードウェア設計データ（`pcb-demo/` 配下の KiCAD プロジェクト・Gerber・BOM を含む）も同じく MIT License** で提供します。

---

**管理者**: radiann-kswg
**最終更新**: 2026 年 12 月 12 日
