# JLCPCB 発注チェックリスト — 74x157 / 74x257 共通

**全項目が `[x]` になるまで発注しない。** [要件定義 D11・D35](../../../REQUIREMENTS.md)

[発注チェックリストのテンプレート](../../../ORDER_CHECKLIST.md) に基づく 2026-12-10 の再ビルド記録。

- 発注設定 `Single PCB`・`Different Design 1`・`Economic`、上面実装
- 基板 50 × 50 mm、2 層、厚さ 1.6 mm
- PCB Qty 5、Assembly Qty 2（実装済みは各型番 1 枚）、部品未実装 3 枚
- 発注日 未定
- [Gerber・ドリル ZIP](74x157_74x257_tile_gerbers.zip)・[BOM](74x157_74x257_bom.csv)・[CPL](74x157_74x257_cpl.csv)・[上面プレビュー](tile_top.png)

表面右側の型番 2 件は「でんきチップ」v1.100。1 ドット 0.20 mm、文字高 2.00 mm の塗りつぶし図形として Gerber に出力した。[シルク原版](../../shared_mux_silkscreen.svg)・[作者の配布元](https://github.com/hicchicc/x8y12pxDenkiChip/releases/tag/v1.100)

## A. 設計データ

- [x] 対象全型番について **VCC / GND のピン位置を一次資料で確認**した（→ REQUIREMENTS §2.5、`_carrier/README.md` §6.4）
- [x] 対象全型番について**ピン数**を確認した（接点マッピング §6.1 の入力になる）
- [x] 対象全型番の `_carrier/pinspec/{型番}.json` があり、各ピンの方向を一次資料で確認した（信頼度 85% 以上、または目視確認済み）
- [x] 電源接点に I/O セルが載っていない（載っていると VCC/GND が LED とスイッチに繋がる）
- [x] 未使用接点の I/O セルが DNP 指定されている
- [x] 出力接点の `SWk`・`R(20+k)` が DNP、入力接点の `Rk`（Rled）・`Dk`（LED）が DNP になっている（D25。入力接点はスイッチのみ）
- [x] リファレンス指定子が命名規則どおり（`Dk` / `Rk` / `R(20+k)`）
- [x] `Rd` が 220Ω（省略・220Ω 未満への変更がない。→ D16、`_carrier/README.md` §2.2 安全規則）
- [x] シルクの型番・機能名・ピン名が対象 IC と一致している
- [x] SMD 部品がすべて**上面**にある（設計ルール。単体タイルを Economic 組立にする条件でもある）
- [ ] スイッチのランド・位置決め穴を MSS12C02LS の寸法図で照合した（`_carrier/Specimen.pretty` は MSK12C02 の流用。R8。パイロットでは本項目を意図的に未チェックとし実発注を最終確認とする方針を採った場合、その旨を記録する）
  - 共通フットプリントを使用。先行試作の外観・操作は確認済み。今回の実装現物は未確認。

## B. 検証

- [x] ERC エラー 0（`scripts/verify_kicad_sch.py`、または KiCAD MCP が使える環境では `run_erc`）
- [x] 回路図と基板の等価性 0（`kicad-cli pcb drc --schematic-parity`）
- [x] DRC エラー 0（`kicad-cli pcb drc --severity-all`。JLCPCB の設計ルールを適用した状態で。silk 系 warning の許容は REQUIREMENTS §9 R9 に従う）
- [x] Edge.Cuts が閉じている
- [x] 銅箔が基板端から 0.5mm 以上離れている
- [x] 最小パターン幅が 0.25mm 以上

## C. 部品

- [x] 全部品に LCSC 部品番号（`Cxxxxx`）が付いている
- [ ] Basic / Extended の別を確認した（JLCONE の部品検索、または `https://jlcpcb.com/partdetail/{Cxxxxx}`。Cowork では Web 調査で代替する）
- [ ] Extended 部品の種類数と追加費用を JLCONE の見積もりで確認した
- [ ] 全部品の在庫を確認した（発注直前に再確認すること。LCSC 在庫と JLCPCB 組立在庫は別なので両方見る）
- [x] 抵抗値が 220Ω（Rd）/ 4.7kΩ（Rled）の 2 種類に収まっている（D16。クロックセルの RCK=10kΩ は別枠）

## D. 製造データ

- [x] Gerber + ドリルを出力した（`kicad-cli pcb export gerbers` / `drill`）
- [x] BOM を出力した（`kicad-cli sch export bom`）。列名が `Comment` / `Designator` / `Footprint` / `LCSC Part #`
- [x] CPL を出力した（`kicad-cli pcb export pos`）。列が `Designator` / `Mid X` / `Mid Y` / `Layer` / `Rotation`
- [x] BOM と CPL のリファレンスが 29 点で完全一致した（基板 1 枚あたり、上面のみ）
- [ ] JLCONE の配置プレビューで LED の極性とスイッチの回転を確認した（CPL の全座標・回転は KiCad と照合済み）
- [x] Gerber ビューアで全レイヤーを目視確認した

## E. 発注

- [ ] JLCONE で `Single PCB`・`Different Design 1`・`Economic`・上面実装になっている
- [ ] JLCONE で PCB Qty 5・Assembly Qty 2 と数量不足時の扱いを確認した
- [ ] 4 件をまとめた送料・税等込みの総額が予算内に収まる
- [ ] JLCPCB の部品マッチング結果を確認し、未マッチの部品がない
- [ ] 手はんだ部品（DIP-20 ソケット × タイル数、2 ピンヘッダ × タイル数）を別途手配した

## F. 発注後

- [ ] 見積もり内訳（基板・組立・治具・部品・送料・税等）を本書に記録した
- [ ] 実機検証の結果を記録し、不具合があれば `REQUIREMENTS.md` と `_carrier/README.md` に反映して版を上げた
- [ ] R8（MSS12C02LS のランド・外形・3D モデル）について、実装された現物での確認結果を記録した

---

## 関連ドキュメント

- [4 設計の発注構成と検証記録](../../../../work-in-progress/2026-12-10_data_selectors_economic_rebuild.md)
- [要件定義](../../../REQUIREMENTS.md)・[共通キャリア設計仕様](../../README.md)
- [チェック結果の反映と再レビュー](../../../PCBA_REVIEW_PROCEDURE.md)
- [ERC レポート](erc.rpt)・[DRC レポート](drc.rpt)
