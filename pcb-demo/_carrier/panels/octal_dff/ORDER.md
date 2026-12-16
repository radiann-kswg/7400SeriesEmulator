# JLCPCB 発注チェックリスト — octal_dff パネル

**全項目が `[x]` になるまで発注しない。** これが発注ゲート（[`REQUIREMENTS.md`](REQUIREMENTS.md) D11）。

1 回の発注ごとに本ファイルをコピーし、`_carrier/tiles/{型番}/ORDER.md`（非パネル。D26）または `_carrier/panels/{パネル名}/ORDER.md`（混載パネル。D27）として結果を記録する。本ファイルは `pcb-demo/ORDER_CHECKLIST.md` のコピー（2026-09-25 作成）。

- 対象型番（パネルの場合はパネル名と配置）: octal_dff（100×100mm、2×2、V-cut） A=74x273（左上）/ B=74x374（右上）/ C=74x574（左下）/ D=74x377（右下）
- 発注の前提: テスト発注その1（74x00 / 74x244 / 74x273 の単体タイル）の実機動作確認が済んでから発注する（2026-09-25 ユーザー決定）
- 発注日:
- 発注枚数:

---

## A. 設計データ

- [x] 対象全型番について **VCC / GND のピン位置を一次資料で確認**した（→ REQUIREMENTS §2.5、`_carrier/README.md` §6.4） （4型番とも VCC=20 / GND=10。pinspec の TI SN74HC データシート目視、信頼度95%）
- [x] 対象全型番について**ピン数**を確認した（接点マッピング §6.1 の入力になる） （4型番とも DIP-20）
- [x] 対象全型番の `_carrier/pinspec/{型番}.json` があり、各ピンの方向を一次資料で確認した（信頼度 85% 以上、または目視確認済み） （2026-09-16 / 2026-09-25 作成、各 source 欄に DocID と確認日）
- [x] 電源接点に I/O セルが載っていない（載っていると VCC/GND が LED とスイッチに繋がる） （generate_specimen_tile.py の生成ログで確認）
- [x] 未使用接点の I/O セルが DNP 指定されている （生成ログの DNP 数で確認）
- [x] 出力接点の `SWk`・`R(20+k)` が DNP、入力接点の `Rk`（Rled）・`Dk`（LED）が DNP になっている（D25。入力接点はスイッチのみ） （BOM の数: LED・Rled = 出力数、SW・Rd = 入力数で一致）
- [x] リファレンス指定子が命名規則どおり（`Dk` / `Rk` / `R(20+k)`） （generate_specimen_tile.py の機械的付与。パネルでは A_〜D_ 接頭辞）
- [x] `Rd` が 220Ω（省略・220Ω 未満への変更がない。→ D16、`_carrier/README.md` §2.2 安全規則） （C22962）
- [x] シルクの型番・機能名・ピン名が対象 IC と一致している（2026-12-10、`panel_top.png` と表面シルクの Gerber を目視。4 区画の型番を D11 / R11 から離した。R9）
- [x] SMD 部品がすべて**上面**にある（設計ルール。単体タイルを Economic 組立にする条件でもある） （CPL の Layer が全件 Top）
- [ ] スイッチのランド・位置決め穴を MSS12C02LS の寸法図で照合した（`_carrier/Specimen.pretty` は MSK12C02 の流用。R8。パイロットでは本項目を意図的に未チェックとし実発注を最終確認とする方針を採った場合、その旨を記録する）

## B. 検証

- [x] ERC エラー 0（`scripts/verify_kicad_sch.py`、または KiCAD MCP が使える環境では `run_erc`） （kicad-cli sch erc、4タイル 0 errors / 0 warnings、2026-09-25）
- [x] 回路図と基板の等価性エラー 0（`kicad-cli pcb drc --schematic-parity`。2026-12-10。UG11 の NC ネット名の既知警告は各タイル 1 件）
- [x] DRC エラー 0（`kicad-cli pcb drc --severity-all`。2026-12-10、パネルと全 4 タイルで基板 DRC 違反・未配線は 0 件。シルク重なりとマスク開口へのはみ出しはパネル計 16 件から 0 件。R9）
- [x] Edge.Cuts が閉じている （DRC で確認）
- [ ] （パネル発注時のみ）V-cut 線がパネルを端から端まで直線で貫いている
- [ ] 銅箔が基板端から 0.5mm 以上離れている
- [ ] 最小パターン幅が 0.25mm 以上

## C. 部品

- [x] 全部品に LCSC 部品番号（`Cxxxxx`）が付いている （C14663 / C106248 / C2290 / C2286 / C23162 / C22962 / C25804 / C3008585 / C79161 / C7835）
- [x] Basic / Extended の別を確認した（JLCONE の部品検索、または `https://jlcpcb.com/partdetail/{Cxxxxx}`。Cowork では Web 調査で代替する） （2026-09-25 Web 調査。`Claude outputs/2026-09-25_order_gate_parts_check.md`）
- [x] Extended 部品の種類数と追加費用（$3/種）を把握している （4 種（C3008585 / C79161 / C106248 / C7835）= $12）
- [ ] 全部品の在庫を確認した（発注直前に再確認すること。LCSC 在庫と JLCPCB 組立在庫は別なので両方見る）
- [x] 抵抗値が 220Ω（Rd）/ 4.7kΩ（Rled）の 2 種類に収まっている（D16。クロックセルの RCK=10kΩ は別枠） （クロックセルの RC11=10kΩ は別枠）

## D. 製造データ

- [x] Gerber + ドリルを出力した（`kicad-cli pcb export gerbers` / `drill`）。2026-12-10 に表面シルクを再出力し、`gerbers/` と発注 ZIP を更新。ZIP の全 13 ファイルが展開済みデータと一致し、表面シルク以外の 12 ファイルは更新前とバイト一致。
- [x] BOM を出力した（`kicad-cli sch export bom`）。列名が `Comment` / `Designator` / `Footprint` / `LCSC Part #` （build_mixed_panel.py がタイル BOM をマージ。同一部品は1行、10行）
- [x] CPL を出力した（`kicad-cli pcb export pos`）。列が `Designator` / `Mid X` / `Mid Y` / `Layer` / `Rotation` （kicad-cli pcb export pos → octal_dff_cpl.csv に整形）
- [x] **CPL に BOM へ無い designator が含まれていない**（ソケット `U1`・ピンヘッダ `J1`・基準マーク・取付穴を除外したか） （BOM 164 = CPL 164、完全一致）
- [ ] CPL の回転を目視確認した（特に LED の極性とスイッチの向き。SOT-23-5 は JLCPCB 側で +180° 補正が必要になりやすい）
- [x] Gerber ビューアで全レイヤーを目視確認した（2026-12-10。Gerbonara で表裏の銅箔・マスク・ペースト・シルク、外形、V-cut 指示、ドリルとドリルマップを描画。表面の型番と説明を確認）

## E. 発注

> 異種 4 型番の面付けは JLCPCB で「Different Design」扱いの追加料金になる。V-cut パネルへの実装は **Standard 組立**になる（JLCPCB は V-cut を Economic 組立で受けない。2026-12-03 に JLCPCB の面付けガイドで確認。→ REQUIREMENTS D34）。


- [ ] 組立サービスが **Standard** になっている（V-cut パネルへの実装は Economic では受けない。→ REQUIREMENTS D34）
- [ ] Standard・「4 designs」で見積もり、プレビューで 4 区画すべての部品マッチング、部品の位置と回転、V-cut 線の認識、製造に要るレール・基準マーク・外形を確認した
- [ ] 発注枚数が最小数量 5 枚以上
- [ ] **見積もり総額が予算内**（パイロットは 30,000 円 → REQUIREMENTS §5）
- [ ] （見積もりが予算を超える場合）同じ型番ごとの納品数になる単体タイル（Economic）の見積もりと比べ、どちらで発注するか決めた
- [ ] JLCPCB の部品マッチング結果を確認し、未マッチの部品がない
- [ ] 手はんだ部品（DIP-20 ソケット × タイル数、2 ピンヘッダ × タイル数）を別途手配した

## 未チェック項目の補足

- R8（スイッチ寸法）はテスト発注その1の 3 型番で外観と機械動作を確認済み。電気的な H/L 対応と本パネルの実機確認は未実施。
- V-cut・銅箔と基板端の距離・最小パターン幅の発注条件確認と CPL 回転の目視が残っている。
- 在庫は 2026-09-25 に LCSC で確認済みだが、発注直前に JLCPCB 組立在庫と合わせて再確認する。
- C25804（RC11 10kΩ）は 2026-09-25 時点で LCSC 在庫切れ。JLCPCB 組立在庫を JLCONE で確認し、無ければ同値 0603 の Basic 品へ差し替える。

## F. 発注後

- [ ] 見積もり内訳（基板 / 組立 / 治具 / 部品 / 送料 / 関税）を本ファイルに記録した
- [ ] 実機検証の結果を記録し、不具合があれば `REQUIREMENTS.md` と `_carrier/README.md` に反映して版を上げた
- [ ] R8（MSS12C02LS のランド・外形・3D モデル）について、実装された現物での確認結果を記録した

---

## 関連ドキュメント

- 要件定義: [`REQUIREMENTS.md`](REQUIREMENTS.md)
- 共通キャリア設計仕様: [`_carrier/README.md`](_carrier/README.md)
