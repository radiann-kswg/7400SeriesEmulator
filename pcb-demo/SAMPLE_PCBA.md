# 74 系展示用サンプル PCBA の設計手順

新規設計、再開、既存タイルの修正、発注前レビューに使う。作業場所は独立した 7400SeriesCollection のルート。[作業規則](../AGENTS.md) と [SOUL.md](../SOUL.md) を先に読む。

## 依頼文の例

> pcb-demo/SAMPLE_PCBA.md に従い、〈対象番号または未設計分〉の単体タイルを〈新規設計・再開・レビュー〉してください。
> 〈メーカー・実型番・外形、指定がなければ確認できた候補〉の根拠と保留理由を示し、設計分は回路図・基板・BOM・一覧・試験手順を揃えてください。
> 発注済みの版を保存し、検査結果と未確認事項を記録して変更目的ごとにローカルコミットしてください。発注・push・PR は行わないでください。

## 1. 対象を決める

1. `git status -sb` と [作業ログ](../work-in-progress/) の直近の「残課題」を確認する。他の作業者の差分、発注履歴、`ORDER.md` のある版を識別する。レビューだけなら生成を省き、保存済みデータを検査する。
2. [要件・リスク](REQUIREMENTS.md) → [キャリア仕様](_carrier/README.md) → [発注チェックリスト](ORDER_CHECKLIST.md) を読む。`74x` で始まる互換品もここで扱う。
3. [未設計一覧](_carrier/remaining.md) は作成時点の記録。[マスター](../overview/7400_series_ic_overview.json) と [タイル一覧](_carrier/tiles/index.json) から下の PowerShell で候補を取り直す。`board` と `schematic` の実在・配線、BOM の有無を別途調べ、欠品は修復候補にする。雛形、最小デモ、pinspec だけの型番も未設計に含める。

```powershell
$master = Get-Content -Raw -Encoding utf8 overview/7400_series_ic_overview.json | ConvertFrom-Json
$tiles = (Get-Content -Raw -Encoding utf8 pcb-demo/_carrier/tiles/index.json | ConvertFrom-Json).tiles
$covered = @($tiles | ForEach-Object { $_.parts } | Sort-Object -Unique)
$missing = @($master | Where-Object { $_.PartNumber -notin $covered })
"設計 $($tiles.Count) 件、収録 $($covered.Count) 型番、未収録 $($missing.Count) 型番"
$missing | Select-Object PartNumber, isDIP, Category
```

共通設計は `parts` を展開して重複を除く。`isDIP` は候補を絞る参考に使い、実品の外形は別に確認する。入手済みの照合は候補選定に限りローカルで行う。台帳・写真・購入情報を公開物や外部サービスへ写さない。未入手品の資料収集や無断ダウンロードは行わない。

## 2. 工程ごとに使うスキル

着手する工程の `SKILL.md` を読む。一覧にない場合はローカルのプラグインも探す。ログには今回使った手順・対象・結果、代替検査と限界、対象外の理由を残す。過去の記録や CLI の実行だけで使用済みにしない。

| 工程 | 見る箇所と残す証拠 |
|---|---|
| mattpocock 系 | `writing-for-agents` で読み順と合格条件を明示。検査変更時は `tdd` で誤った端子名や旧 BOM を検出し、正しい例が通ることを試す。 |
| ponytail 系 | `ponytail-review` で端子仕様から生成器、実パッド、BOM、一覧まで追う。既存処理で足りる箇所と意図しない差分を調べる。 |
| kicad-happy 系 | `kicad`・`emc` で回路図と PCB を突き合わせ、給電、帰路、デカップリング、熱、実装と DNP を確認する。推定・解析対象外・実測を区別する。 |
| emil-design-eng | 実寸の表裏、操作図、試験手順で型番 → 1 番 → 電源 → 極性 → 操作をたどる。Claude Design と連携する資料は元図・担当範囲と引き継ぎ記録を確認し、依頼・受領・反映を区別する。 |
| jlcpcb | `kicad-happy` 配下も探す。部品選定時から公式の基板・組立条件、実装区分、提出データを照合し、参照日と未確認点を記録する。条件が食い違う場合は現行の公式資料を優先する。 |

## 3. 実型番から端子仕様を作る

1. `usage/{分類}/{型番}/` と [資料の出典](../datasheets/datasheet_sources.json) を開き、メーカー・ファミリ・外形が合う資料の上面図、機能表、推奨動作条件、静特性、タイミング、未使用入力を照合する。画像資料は `scripts/render_datasheet_pages.py` で該当ページを目視する。OCR は検索に限る。
2. [端子仕様の例](_carrier/pinspec/74x595.json) と要件 4.1 に沿い `pcb-demo/_carrier/pinspec/{型番}.json` に `part`、`package_pins`、`source`、`pins` を記録する。メーカー、実型番、外形、URL、資料番号、改訂、ページ、確認日、方法、信頼度と根拠を残す。データブックは印刷・PDF 両ページを記す。85% 未満は目視確認を依頼し、未確定の型番は保留する。
3. IC の全ピンに `name`・`dir` と該当する `attr` を付ける。DIP-14/16/20（300 mil）を U1 の 1 番に揃え、n 本の IC のピン i を前半は接点 k = i、後半は k = i + 20 − n に対応させる。`power` と `ground` は各 1 本を原図で特定する。74x73 などの電源位置を角と仮定しない。
4. 5 V での VIH/VIL とスイッチ両位置の電圧、VOH/VOL と IOH/IOL、LED の Vf、同時駆動、クロック・リセット・出力許可の条件を実型番ごとに照合する。特に TTL の輝度と `|IIL| × Rd` による L 電圧を確認する（R12・R13）。規格外なら対象を限定または保留する。

## 4. 接点と部品を割り当てる

50 mm 角、2 層、1.6 mm、1 oz、外部 5 V、C1 は 100 nF。D5 に従い、型番別の差分は電源接点・セル種別と DNP・シルクに絞る。参照番号には接点 k を使う。

| 接点 | 実装・確認 |
|---|---|
| 電源、空き、`nc` | 電源には I/O セルを置かず、空き・NC はセル全体を未実装（DNP）にする。 |
| 通常 `input` | SPDT の `SWk` と直列 `R(20+k)` 220 Ω。D16 の下限を守る。`Rk` と `Dk` は DNP。切替中の入力も検討する。 |
| `output`・`tri_state`・`open_collector` | `SWk` と直列入力抵抗は DNP。`Rk` 4.7 kΩ と `Dk` は通常白で H 点灯。`active_low` とオープンコレクタは +5 V 側の赤で L 点灯。`complement` と負論理を区別し、消灯だけで高インピーダンスと判定しない。 |
| `clock` | `SWTk`、`RCk` 10 kΩ、`CKk` 1 µF、`UGk` SN74LVC1G14 と赤の表示 LED（H 点灯）・抵抗。押下・解放と有効エッジ、NC、電源を照合。自動リセットはなく、必要な初期化操作を明記する。 |

シルクの短い説明は pinspec の `silk_desc`・`silk_desc_jp` に入れ、マスターの説明は維持する。基板の最小配線幅・間隔は各 0.25 mm。工具穴と取付穴は要件 D23・D27 に従う。

双方向、DIP-24、接点 20 が電源・接地以外（DNP も含む）は現行方式で生成しない。クロックは深いセルが 1・11、小型が 2～7・9・12～19。同じ辺の小型セル隣接は 74x595 の 15・16 だけを検証済み。[生成器](../scripts/generate_specimen_tile.py) の停止条件を維持し、未対応配置は D19・R10・R11 と照らして理由を記録する。

## 5. 単体生成と検査

PowerShell で KiCad 10 の同梱 Python（`import pcbnew` が通る環境）と `kicad-cli` を PATH に置く。検証例は 10.0.3。各コマンドの終了コードと対象件数を確認し、失敗した工程から修正する。

生成前に、`generate_specimen_tile.py` の `KICAD_FP` と `kicad_sch_gen.py` の `KICAD_LIB_DIR` が実際のフットプリント・シンボルの場所と一致するか確認する。現行の設定は Windows の KiCad 10.0 標準配置を前提とする。

**保存済みの検査**。`$parts` にタイル名を指定する。共通基板は `74x157_74x257` のようにディレクトリ名を使う。

```powershell
$parts = @('74x595')
python scripts/check_specimen_tiles.py @parts
python scripts/export_tile_catalog.py --check
python scripts/audit_tile_assembly.py --via-gap --legend @parts
python scripts/audit_tile_assembly.py
python -m unittest discover -s scripts -p test_export_tile_catalog.py
```

**新規・改版のみ**。対象名を明示し、既存の注文版や他の変更がないことを確かめる。生成は同名プロジェクトと共通フットプリントを書き換える。`ORDER.md` による保護は検査時の BOM 転記に限る。`tiles/`・`panels/` の修正は生成元で行う。

```powershell
$parts = @('74xNN')  # 照合済みの新規タイル名に置き換える
if ($parts -contains '74xNN') { throw '対象名を指定する' }
python scripts/generate_specimen_tile.py @parts
if ($LASTEXITCODE) { throw '生成失敗' }
python scripts/check_specimen_tiles.py --write-bom @parts
if ($LASTEXITCODE) { throw '検査または BOM 出力失敗' }
python scripts/export_tile_catalog.py
```

生成後は上の検査例の対象を新しいタイル名に替えて再実行する。`pcb-demo/_carrier/tiles/{タイル名}/` に `_tile.kicad_pro`、`.kicad_sch`、`.kicad_pcb`、`.kicad_dru`、`fp-lib-table`、`{タイル名}_bom.csv` を揃える。一覧の `--check` では BOM 欠落が未照合として残り得るため、件数も確認する。

## 6. 設計、発注、実機を別々に判定する

- **単体の設計検査**　`--severity-all` で ERC、DRC、未配線、回路図との不一致（`--schematic-parity`）を各 0 件にする。`.temp/tile-check/` の報告を読み、除外・既知の警告・解析のスキップを記録する。`--write-bom` は合格した単体ごとに BOM を出力する。`ORDER.md` があれば一時 BOM と保存版を比較する。
- **実装**　BOM、一覧、PCB の上面実装 SMD の参照番号集合を一致させ、重複、値、フットプリント、LCSC 番号と実パッドのネットを確認する。DNP、手はんだの U1 ソケットと J1 ヘッダ、挿入 IC、穴、マークは実装対象から外す。
- **表示・製造余裕**　新版は文字高 1.0 mm、線幅とパッドからシルクまでの間隔は各 0.15 mm 以上。`.kicad_dru` を同梱する。`--legend` で端子の順と設定、`--via-gap` で実装パッド外接矩形からビア穴縁まで公称 0.10 mm 以上を検査する。後者はプロジェクトの追加条件。旧版は対象と結果を分ける。
- **目視**　表裏のシルクをマスク・外形と重ね、端子名、上線、和文、挿入方向、LED 極性、操作時の干渉を実寸で確認する。スイッチの STEP は概形。ランド・穴・高さは寸法図と照合する。表示だけの修正なら銅箔・穴・部品位置・ネットと BOM が不変か比較する。
- **発注前**　[チェックリスト](ORDER_CHECKLIST.md) を対象の `ORDER.md` に複製する。発注前の A（設計）、B（検証）、C（部品）、D（製造データ）、E（見積・先行試作の条件）を確認する。該当項目に未確認があれば発注保留。適用外は理由を添える。
- **JLCPCB**　[基板](https://jlcpcb.com/capabilities/Capab)・[組立](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[工具穴](https://jlcpcb.com/help/article/how-to-add-tooling-holes-for-pcb-assembly-order) の現行条件で外形・層・厚さ・配線幅・間隔・穴径・マスク開口を照合する。上面 SMD の単体は Economic 候補。V-cut 混載は Standard の条件を別途確認する。見積時にメーカー型番、Basic / Extended、LCSC と実装側の在庫、追加費用を再確認する。
- **製造データ**　依頼範囲なら Gerber・ドリル ZIP、実装 BOM、CPL を同じ版から作る。BOM の `Comment`・`Footprint`・`LCSC Part #` を照合し、`Designator` を個別に展開して CPL と両方向で不足・余分・重複を照合する。`Mid X`・`Mid Y`、原点、単位、`Layer`、`Rotation`、LED カソード、スイッチと IC の向きを原図・実パッド・プレビューで確認する。ログイン・発注・支払いは所有者が行う。
- **試作後 F**　[通電試験](_carrier/POWER_ON.md) に沿い、対象外の型番には操作・期待値・実測欄を追加する。未解決の異常がある場合は通電を保留する。無給電で短絡・導通・極性を確認し、IC なしで供給電圧と入力を測り、電源を切って挿入する。期待値、シミュレーション、実測電圧・表示・タイミングを分ける。未通電なら動作は未確認とする。

## 7. 引き継ぎとコミット

1. [再レビュー手順](PCBA_REVIEW_PROCEDURE.md) に沿って現物の報告を受理し、同種の基板も調べる。発注時点のデータを保存し、対策を次版に入れ、同じ検査で比較する。
2. 一覧と未設計表、関連 README の件数を照合する。共通処理を変えた場合は 4000 系での影響も独立した作業コピーで確認し、先に共通処理の版を確定する。`work-in-progress/YYYY-MM-DD_*.md` に目的・変更点・コマンド・ツールの版・件数と根拠を書き、末尾を「残課題」にする。[設計記録](../work-in-progress/2026-12-15_sample_pcba.md)・[再検査記録](../work-in-progress/2026-12-15_tile_silk.md) は記入例。
3. 依頼があれば変更目的ごとに検証し、生成元と対応する設計・BOM・一覧・試験・説明を一緒にコミットする。`git add -- <対象パス>` の後、`git diff --cached --check` と `git diff --cached` で対象を確認する。`git commit -m "<変更目的>" -- <対象パス>` で無関係な変更を含めずに記録し、`git log -1 --oneline` と `git status -sb` で履歴・残差分を確かめる。push・PR は個別の依頼に限る。

| タイル／実型番・版 | 照合資料・ページ | ERC／DRC／未配線／不一致 | BOM・一覧・実装数 | 発注 A～E | 実機 F | 保留理由・再開条件 |
|---|---|---|---|---|---|---|
| 〈対象〉 | 〈根拠〉 | 〈件数または未実施〉 | 〈一致／差分〉 | 〈判定〉 | 〈未通電／測定記録〉 | 〈次に確かめる項目〉 |
