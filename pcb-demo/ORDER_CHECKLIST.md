# JLCPCB 発注チェックリスト

**発注前の A〜E がすべて確認済みになるまで発注しない。** 適用外は理由を記録する。F は製造後の記録で、前回試作の実機確認が次の発注条件なら E で確認する。 これが発注ゲート（[`REQUIREMENTS.md`](REQUIREMENTS.md) D11）。

1 回の発注ごとに本ファイルをコピーし、`_carrier/tiles/{型番}/ORDER.md`（非パネル。D26）または `_carrier/panels/{パネル名}/ORDER.md`（混載パネル。D27）として結果を記録する。本ファイル自体はテンプレートなので `[ ]` のまま維持する。

- 対象型番（パネルの場合はパネル名と配置）:
- 発注日:
- 発注枚数:

---

## A. 設計データ

- [ ] 対象全型番について **VCC / GND のピン位置を一次資料で確認**した（→ REQUIREMENTS §2.5、`_carrier/README.md` §6.4）
- [ ] 対象全型番について**ピン数**を確認した（接点マッピング §6.1 の入力になる）
- [ ] 対象全型番の `_carrier/pinspec/{型番}.json` があり、各ピンの方向を一次資料で確認した（信頼度 85% 以上、または目視確認済み）
- [ ] 電源接点に I/O セルが載っていない（載っていると VCC/GND が LED とスイッチに繋がる）
- [ ] 未使用接点の I/O セルが DNP 指定されている
- [ ] 出力接点の `SWk`・`R(20+k)` が DNP、通常入力接点の `Rk`（Rled）・`Dk`（LED）が DNP になっている（D25。入力接点はスイッチのみ）
- [ ] リファレンス指定子が命名規則どおり（`Dk` / `Rk` / `R(20+k)`）
- [ ] `Rd` が 220Ω（省略・220Ω 未満への変更がない。→ D16、`_carrier/README.md` §2.2 安全規則）
- [ ] クロック接点は D17 の回路で押しボタン・RC・シュミット入力と LED の接続、電源と NC を確認した
- [ ] シルクの型番・機能名・ピン名が対象 IC と一致している
- [ ] SMD 部品がすべて**上面**にある（設計ルール。単体タイルを Economic 組立にする条件でもある）
- [ ] スイッチのランド・位置決め穴を MSS12C02LS の寸法図で照合した（`_carrier/Specimen.pretty` は MSK12C02 の流用。R8。パイロットでは本項目を意図的に未チェックとし実発注を最終確認とする方針を採った場合、その旨を記録する）

## B. 検証

- [ ] ERC エラー 0（`scripts/verify_kicad_sch.py`、または KiCAD MCP が使える環境では `run_erc`）
- [ ] 回路図と基板の等価性 0（`kicad-cli pcb drc --schematic-parity`）
- [ ] DRC エラー 0（`kicad-cli pcb drc --severity-all`。JLCPCB の設計ルールを適用した状態で。silk 系 warning の許容は REQUIREMENTS §9 R9 に従う）
- [ ] 標準印刷の [文字高さ・線幅・パッド間隔](https://jlcpcb.com/capabilities/Capab) を照合した（2026-12-15 参照時 1.0 / 0.15 / 0.15 mm 以上）。新版は同梱の .kicad_dru を適用し、実寸で上線や /、端子名、極性、和文のつぶれも確認した
- [ ] 単体は [工具穴の寸法とマスク開口](https://jlcpcb.com/help/article/how-to-add-tooling-holes-for-pcb-assembly-order) と位置を確認した。ビア穴が実装パッドにかからず製造公差が足りることを確認した
- [ ] Edge.Cuts が閉じている
- [ ] （パネル発注時のみ）V-cut 線がパネルを端から端まで直線で貫いている
- [ ] 銅箔が基板端から 0.5mm 以上離れている
- [ ] 最小パターン幅が 0.25mm 以上

## C. 部品

- [ ] 全部品に LCSC 部品番号（`Cxxxxx`）が付いている
- [ ] Basic / Extended の別を確認した（JLCONE の部品検索、または `https://jlcpcb.com/partdetail/{Cxxxxx}`。Cowork では Web 調査で代替する）
- [ ] Extended 部品の種類数と見積もり時点の追加費用を把握している
- [ ] 全部品の在庫を確認した（発注直前に再確認すること。LCSC 在庫と JLCPCB 組立在庫は別なので両方見る）
- [ ] 抵抗値が 220Ω（Rd）/ 4.7kΩ（Rled）の 2 種類に収まっている（D16。クロックセルの RCK=10kΩ は別枠）

## D. 製造データ

- [ ] Gerber + ドリルを出力した（`kicad-cli pcb export gerbers` / `drill`）
- [ ] BOM を出力した（`kicad-cli sch export bom`）。列名が `Comment` / `Designator` / `Footprint` / `LCSC Part #`
- [ ] CPL を出力した（`kicad-cli pcb export pos`）。列が `Designator` / `Mid X` / `Mid Y` / `Layer` / `Rotation`
- [ ] **BOM と CPL の実装用 Designator が双方向に一致し、重複がない**（ソケット `U1`・ピンヘッダ `J1`・基準マーク・取付穴を除外したか）
- [ ] CPL の回転を目視確認した（LED のカソード、スイッチの向き、SOT-23-5 の 1 番を原図・パッド・プレビューで確認し、一律の回転補正を避ける）
- [ ] Gerber ビューアで全レイヤーを目視確認した

## E. 発注

- [ ] 先行試作の電気的確認など、今回の前提になっている前回の残課題を解決した。実装する実型番で未解決の入力電圧・出力負荷条件がない
- [ ] 組立サービスを発注形態に合わせた（→ REQUIREMENTS D34）: V-cut パネルに実装する場合は **Standard**（JLCPCB は V-cut を Economic 組立で受けない）。単体タイル（非パネル・SMD 上面のみ）は **Economic** を候補にする
- [ ] （パネル発注時のみ）Standard・「N designs」で見積もり、プレビューで全区画の部品マッチング、部品の位置と回転、V-cut 線の認識、製造に要るレール・基準マーク・外形を確認した
- [ ] PCB の発注枚数が 5 枚以上で、組立枚数と区別して [現行の組立条件](https://jlcpcb.com/capabilities/pcb-assembly-capabilities) と照合した
- [ ] **見積もり総額が予算内**（パイロットは 30,000 円 → REQUIREMENTS §5）
- [ ] （パネル発注で見積もりが予算を超える場合）同じ型番ごとの納品数になる単体タイル（Economic）の見積もりと比べ、どちらで発注するか決めた
- [ ] JLCPCB の部品マッチング結果を確認し、未マッチの部品がない
- [ ] 手はんだ部品（DIP-20 ソケット × タイル数、2 ピンヘッダ × タイル数）を別途手配した

## F. 発注後

- [ ] [単体の通電試験](_carrier/POWER_ON.md) に沿って測定値・期待値・実際の動作・不一致を対象ごとに記録した
- [ ] 見積もり内訳（基板 / 組立 / 治具 / 部品 / 送料 / 関税）を `_carrier/tiles/{型番}/ORDER.md` または `_carrier/panels/{パネル名}/ORDER.md` に記録した
- [ ] 実機検証の結果を記録し、不具合があれば `REQUIREMENTS.md` と `_carrier/README.md` に反映して版を上げた
- [ ] R8（MSS12C02LS のランド・外形・3D モデル）について、実装された現物での確認結果を記録した

---

## 関連ドキュメント

- PCBA のチェック結果を受領したとき: [チェック結果の反映と再レビュー](PCBA_REVIEW_PROCEDURE.md)
- 要件定義: [`REQUIREMENTS.md`](REQUIREMENTS.md)
- 共通キャリア設計仕様: [`_carrier/README.md`](_carrier/README.md)
