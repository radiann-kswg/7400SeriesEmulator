# JLCPCB 発注チェックリスト — data_selectors パネル

**全項目が `[x]` になるまで発注しない。** これが発注ゲート（[`REQUIREMENTS.md`](../../../REQUIREMENTS.md) D11）。

**比較用パネル（D33・D34）。2026-12-12 時点で実見積もりは保留中。** 現在の発注候補は [D35 の単体 Economic 4 設計](../../../../work-in-progress/2026-12-10_data_selectors_economic_rebuild.md)。このパネルは [Issue #5](https://github.com/radiann-kswg/7400SeriesCollection/issues/5) の比較に使う。

- 対象型番（パネルの場合はパネル名と配置）: data_selectors（100×100mm、2×2、V-cut、カテゴリ 07_data_selectors_mux_demux） A=74x157（左上） / B=74x257（右上） / C=74x151（左下） / D=74x153（右下）
- 見積もりの前提は [74x00](../../tiles/74x00/ORDER.md)・[74x244](../../tiles/74x244/ORDER.md)・[74x273](../../tiles/74x273/ORDER.md) の電気的な動作確認（各 §F）。外観・スイッチの機械動作まで確認済み。確認後も、まず本レイアウトだけを見積もる。
- 発注日:
- 発注枚数:

---

## A. 設計データ

- [x] 対象全型番について **VCC / GND のピン位置を一次資料で確認**した（→ REQUIREMENTS §2.5、`_carrier/README.md` §6.4） （74x157 は VCC=接点20（ピン16）・GND=接点8、74x257 は VCC=接点20（ピン16）・GND=接点8、74x151 は VCC=接点20（ピン16）・GND=接点8、74x153 は VCC=接点20（ピン16）・GND=接点8。いずれも角ピンで非標準なし）
- [x] 対象全型番について**ピン数**を確認した（接点マッピング §6.1 の入力になる） （74x157=DIP-16、74x257=DIP-16、74x151=DIP-16、74x153=DIP-16）
- [x] 対象全型番の `_carrier/pinspec/{型番}.json` があり、各ピンの方向を一次資料で確認した（信頼度 85% 以上、または目視確認済み） （2026-11-28 作成。信頼度 74x157 95%、74x257 95%、74x151 95%、74x153 95%。各 source 欄に DocID と確認日）
- [x] 電源接点に I/O セルが載っていない（載っていると VCC/GND が LED とスイッチに繋がる） （generate_specimen_tile.py の生成ログで確認）
- [x] 未使用接点の I/O セルが DNP 指定されている （生成ログの DNP 数で確認）
- [x] 出力接点の `SWk`・`R(20+k)` が DNP、入力接点の `Rk`（Rled）・`Dk`（LED）が DNP になっている（D25。入力接点はスイッチのみ） （BOM の数: LED・Rled = 出力数、SW・Rd = 入力数で一致）
- [x] リファレンス指定子が命名規則どおり（`Dk` / `Rk` / `R(20+k)`） （generate_specimen_tile.py の機械的付与。パネルでは A_〜D_ 接頭辞）
- [x] `Rd` が 220Ω（省略・220Ω 未満への変更がない。→ D16、`_carrier/README.md` §2.2 安全規則） （C22962）
- [x] シルクの型番・機能名・ピン名が対象 IC と一致している （panel_top.png を目視、2026-11-28）
- [x] SMD 部品がすべて**上面**にある（設計ルール。単体タイルを Economic 組立にする条件でもある） （CPL の Layer が全件 Top）
- [ ] スイッチのランド・位置決め穴を MSS12C02LS の寸法図で照合した（`_carrier/Specimen.pretty` は MSK12C02 の流用。R8。パイロットでは本項目を意図的に未チェックとし実発注を最終確認とする方針を採った場合、その旨を記録する）

## B. 検証

- [x] ERC エラー 0（`scripts/verify_kicad_sch.py`、または KiCAD MCP が使える環境では `run_erc`） （kicad-cli sch erc --severity-all、4 タイル 0 errors / 0 warnings、2026-11-28）
- [x] 回路図と基板の等価性 0（`kicad-cli pcb drc --schematic-parity`） （4 タイルとも footprint errors 0）
- [x] DRC エラー 0（`kicad-cli pcb drc --severity-all`。JLCPCB の設計ルールを適用した状態で。silk 系 warning の許容は REQUIREMENTS §9 R9 に従う） （4 タイルとも violations 0 / unconnected 0（warning 含む）。パネルも violations 0）
- [x] Edge.Cuts が閉じている （DRC で確認）
- [x] （パネル発注時のみ）V-cut 線がパネルを端から端まで直線で貫いている（2026-12-05。発注 ZIP の `User_Comments.gbr` と `Edge_Cuts.gm1` を照合。中心の縦横 2 本が各端を 3 mm 越える）
- [x] 銅箔が基板端から 0.5mm 以上離れている（2026-12-05。KiCad 10.0.3 の DRC 違反・未配線ともに 0。配線・ビア・パッド・塗りつぶしゾーンの外形から、外周 4 辺と V-cut 中心線 2 本までの最小距離は 0.50 mm）
- [x] 最小パターン幅が 0.25mm 以上（2026-12-05。基板の全 1,196 配線区間を確認し、最小 0.25 mm）

## C. 部品

- [x] 全部品に LCSC 部品番号（`Cxxxxx`）が付いている （C14663 / C2290 / C23162 / C22962 / C3008585）
- [x] Basic / Extended の別を確認した（JLCONE の部品検索、または `https://jlcpcb.com/partdetail/{Cxxxxx}`。Cowork では Web 調査で代替する） （2026-09-25 Web 調査。`Claude outputs/2026-09-25_order_gate_parts_check.md`。クロックセルなし）
- [ ] Standard のフィーダー費を BOM の全 5 品番について見積画面で確認した（[公開料金表](https://jlcpcb.com/help/article/pcb-assembly-price)では Basic・Extended とも対象。2026-12-12 参照）
- [ ] 全部品の在庫を確認した（発注直前に再確認すること。LCSC 在庫と JLCPCB 組立在庫は別なので両方見る）
- [x] 抵抗値が 220Ω（Rd）/ 4.7kΩ（Rled）の 2 種類に収まっている（D16。クロックセルの RCK=10kΩ は別枠） （クロックセルなし）

## D. 製造データ

- [x] Gerber + ドリルを出力した（`kicad-cli pcb export gerbers` / `drill`） （gerbers/ と data_selectors_panel_gerbers.zip）
- [x] BOM を出力した（`kicad-cli sch export bom`）。列名が `Comment` / `Designator` / `Footprint` / `LCSC Part #` （build_mixed_panel.py がタイル BOM をマージ。同一部品は 1 行、5 行）
- [x] CPL を出力した（`kicad-cli pcb export pos`）。列が `Designator` / `Mid X` / `Mid Y` / `Layer` / `Rotation` （kicad-cli pcb export pos → data_selectors_cpl.csv に整形）
- [x] **CPL に BOM へ無い designator が含まれていない**（ソケット `U1`・ピンヘッダ `J1`・基準マーク・取付穴を除外したか） （BOM 116 = CPL 116、完全一致）
- [ ] CPL の回転を目視確認した（特に LED の極性とスイッチの向き。SOT-23-5 は JLCPCB 側で +180° 補正が必要になりやすい）
- [x] Gerber の全レイヤーを目視確認した（2026-12-05。発注 ZIP と展開済みデータの全 13 ファイルが一致。Gerbonara で表裏の銅箔・マスク・ペースト・シルク、外形、V-cut 指示、ドリルとドリルマップを描画し、4 区画の配置と 324 穴を確認）

## E. 発注

> **現行 ZIP の V-cut 指示に注意。** 外形は `Edge_Cuts.gm1`、縦横 2 本の分割線は `User_Comments.gbr` に分かれている。[JLCPCB 発注ガイド §7・§12](https://jlcpcb.com/help/article/instructions-for-ordering) は同じ外形層に置くよう指定している。§B の確認は線の長さと位置に限る。提出前に生成工程で外形層へ分割線を含めて再検証するか、現行形式での受付可否を製造側に確認する。

- [ ] 組立サービスが **Standard** になっている（V-cut パネルへの実装は Economic では受けない。→ REQUIREMENTS D34）
- [ ] Standard・「4 designs」（Panel by Customer）で見積もり、PCB 製造数（5 パネル以上）と実装数をそれぞれ確認した
- [ ] プレビューで A〜D 各 29 点、計 116 点に未マッチがなく、位置、面、回転、LED の極性とスイッチの向きが正しいことを確認した
- [ ] 縦横の V-cut 線が両方認識され、製造に必要なレール・工具穴・基準マークと追加後の外形を確認した
- [ ] 下表に見積もりの内訳と総額を記録した
- [ ] **見積もり総額が予算内**（パイロットは 30,000 円 → REQUIREMENTS §5。4 パネル同時発注の予算はユーザー判断）
- [ ] （見積もりが予算を超える場合）同じ型番ごとの納品数になる単体タイル（Economic）の見積もりと比べ、どちらで発注するか決めた
- [ ] 手はんだ部品（DIP-20 ソケット × 4、2 ピンヘッダ × 4。パネル 1 枚あたり）を別途手配した

### 同じ 4 型番での見積もり記録

比較例は各型番 5 枚製造・うち 2 枚実装。混載は 5 パネル製造・2 パネル実装、単体は型番別に各 5 枚製造・2 枚実装とする。数量を変更する場合は両案の型番別納品数を揃える。[D35](../../../../work-in-progress/2026-12-10_data_selectors_economic_rebuild.md) は 74x157 と 74x257 が各 1 枚実装で、74x354 も含むため、その総額は下表に流用しない。

| 項目 | 混載 Standard | 単体 Economic 4 型番合計 |
|---|---|---|
| 見積日・通貨・製造数・実装数 | 未取得 | 未取得 |
| 基板・異種設計加算・分割 | — | — |
| 組立（初期費・混載加算・実装費） | — | — |
| ステンシル・治具・フィーダー | — | — |
| 部品 | — | — |
| 梱包・送料・税・割引 | — | — |
| 総額 | — | — |

「—」は未取得。実額がゼロの項目は 0 と記録する。

## 未チェック項目の補足

- R8（スイッチ寸法）はパイロット方針どおり実発注を最終確認とするため意図的に未チェック。
- CPL の 116 点は BOM の部品指定子および基板の位置・回転・面と一致した（2026-12-05）。LED の極性とスイッチの向きは部品資料と実装プレビューで照合する。
- JLCPCB 側での V-cut 認識確認が残っている。表面ペーストデータには DNP 部品のパッドも含まれる。SMT 同時発注のステンシルには実装対象のパッドが使われるため、プレビューで 116 点の実装対象を照合する。[JLCPCB の SMT ステンシル準備手順](https://jlcpcb.com/help/article/smt-stencil-data-prepared-for-smt-orders)
- 在庫は発注直前に LCSC と JLCPCB 組立在庫の両方で再確認する。
- REQUIREMENTS R12（2026-11-28 レビュー）: TTL 品を挿すと出力 H の白 LED が暗いか消えて見え、負論理出力の赤 LED は非選択でも薄く点くことがある。発注前にテスト発注その 1 のタイルで見え方を確かめることを推奨（対策の要否はユーザー判断）。
- REQUIREMENTS R13（2026-11-28 レビュー）: 74x157 に 74S157 を挿すと ~{A}/B・~{G} の L が 0.88V になり VIL(max) 0.8V を超える（IIL 最大 −4mA × Rd 220Ω）。HC / F 品では問題なし。

## F. 発注後

- [ ] 実機検証の結果を記録し、不具合があれば `REQUIREMENTS.md` と `_carrier/README.md` に反映して版を上げた
- [ ] R8（MSS12C02LS のランド・外形・3D モデル）について、実装された現物での確認結果を記録した

---

## 関連ドキュメント

- 要件定義: [`REQUIREMENTS.md`](../../../REQUIREMENTS.md)
- 共通キャリア設計仕様: [`_carrier/README.md`](../../README.md)
