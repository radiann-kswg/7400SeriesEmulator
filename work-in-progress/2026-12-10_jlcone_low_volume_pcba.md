# JLCONE で Specimen Tile を少量多品種で作る

調査日 2026-12-10。50×50 mm・2 層・厚さ 1.6 mm のタイルを対象とする。JLCPCB には上面 SMD 実装を依頼し、DIP ソケットとピンヘッダは手はんだする。4 型番の `data_selectors` を比較の基準にした。[Specimen Tiles 要件 D6・D9・D34](../pcb-demo/REQUIREMENTS.md)・[data_selectors 発注チェックリスト](../pcb-demo/_carrier/panels/data_selectors/ORDER.md)

## まず型番ごとに 2 枚だけ実装する

単体タイルは **Economic、PCB Qty ＝ 5、Assembly Qty ＝ 2** を第一候補とする。JLCPCB の公式実見積例は、最低 5 枚を基板製造し、そのうち 2 枚だけ実装できると明記している。各型番で **SMD 実装済み 2 枚と未実装 3 枚**が目安となる。Economic の未実装 3 枚にはリフロー後のはんだが残る場合がある。緑・1.6 mm の Economic 公開対応範囲は 2〜50 枚。青・紫や赤・白などは仕様の組合せにより 5 枚から。実際の基板仕様と部品を入れた状態で 2 枚を選べるかを確かめる。[JLCPCB の少量 PCBA 実見積例](https://jlcpcb.com/blog/reduce-pcb-assembly-cost-prototype)・[組立仕様表](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[組立サービス規約 §5](https://jlcpcb.com/help/article/terms-and-conditions-of-jlcpcb-assembly-service)

4 種混載で 5 パネル製造・2 パネル実装なら、4 型番それぞれで上と同じ枚数を得る。PCBA の数量欄にはパネル数を入れる。公開仕様の実装下限は Economic・Standard とも 2 なので、**各型番ちょうど 1 枚だけ必要な場合は、未実装 PCB を製造して各 1 枚を手元で SMD 実装する**案も比較する。塗布用ステンシルを別注する場合は 4 種のペースト層を自分で面付けして 1 枚にまとめる方法がある。[JLCPCB の少量 PCBA 実見積例](https://jlcpcb.com/blog/reduce-pcb-assembly-cost-prototype)・[組立仕様表](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[別注ステンシルの混載](https://jlcpcb.com/help/article/combine-multiple-pcb-designs-onto-one-smt-stencil)

## 同じ 4 型番を各 2 枚実装する場合の比較

`data_selectors` の 74x157 / 74x257 / 74x151 / 74x153 は各 29 点、パネル全体で 116 点、JLCPCB 部品番号は共通の 5 種。MSS12C02LS（`C3008585`）1 種だけが通常 Extended という以前の確認結果を仮定する。ほかの 6 パネルのうちクロック付きの `octal_dff` は 10 部品番号なので、個別に再計算する。[パネル BOM](../pcb-demo/_carrier/panels/data_selectors/data_selectors_bom.csv)・[パネル CPL](../pcb-demo/_carrier/panels/data_selectors/data_selectors_cpl.csv)・[octal_dff の BOM](../pcb-demo/_carrier/panels/octal_dff/octal_dff_bom.csv)

| 案 | 基板製造 / SMD 実装 | Setup | PCBA Panel | Stencil | Feeder | 比較小計 USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A. 単体 Economic × 4 件 | 各 5 / 2 枚 | 32.72 | 0.00 | 6.12 | 12.28 | **51.12** |
| B. 4 種混載のミシン目付きタブ（mouse bites）＋ Economic | 5 / 2 パネル | 8.18 | 24.54 | 1.53 | 3.07 | **37.32** |
| C. 既存の 4 種 V-cut 混載＋片面 Standard | 5 / 2 パネル | 25.56 | 76.68 | 8.21 | 7.65 | **118.10** |

英語料金表の 2026-10-22 改訂版では、異種面付けの SMT 加算は Economic が `8.18 × (設計数 − 1)`、片面 Standard が `25.56 × (設計数 − 1)`。Feeder は Economic の通常 Extended が 1 品番 $3.07、Basic・Preferred Extended は無料。Standard は Basic・Extended とも 1 品番 $1.53。12 月 4 日の記録にある $102.24 は、片面 Standard の Setup $25.56 と 4 設計の Panel $76.68 の小計。Stencil を含めると $110.45 になる。[JLCPCB PCBA 料金表](https://jlcpcb.com/help/article/pcb-assembly-price)・[少量 PCBA の費用内訳](https://jlcpcb.com/blog/reduce-pcb-assembly-cost-prototype)・[12 月 4 日の記録](2026-12-04_issues_5_7_10.md)

表には基板代とその Different Design 加算、実装はんだ点、部品、治具、分割、梱包、送料、税、割引の額を含めていない。Standard の硬質基板用治具は公開表で 1〜29 枚なら $16.42。適用の有無は見積もりで確認する。B の小計は A より **$13.80** 低い。同じ仕上がり枚数で B 側の基板代・異種加算・分割などの差額が $13.80 に達すると、この仮定での差が消える。単体 100×100 mm 以下の広告価格を面付けにも当てはめずに比較する。JLCPCB は小型の単体基板でも、V-cut やルータ加工で面付けすると通常の基板代と技術料に切り替わり得るとしている。[JLCPCB PCBA 料金表](https://jlcpcb.com/help/article/pcb-assembly-price)・[基板側の追加料金 §1・§7](https://jlcpcb.com/help/article/in-what-cases-will-there-be-charged-extra)・[JLCONE の特価案内](https://jlcpcb.com/news/jlcpcb-jlcone-desktop-app)

## 混載面付けの成立条件

- **B の Economic 受付。** JLCPCB はミシン目付きタブを Economic の納品形態として掲載している。異種 4 設計を同時に指定した場合の受付と価格は JLCONE の `Panel by Customer`、`Different Design = 4` で確認する。50 mm 角を 2×2 に並べると、タイル間隔 1.6〜2 mm でタイル部分は 101.6〜102 mm 四方。対向 2 辺に 5 mm のレールを付けると概算で一辺が 111.6〜112 mm、レールとの加工間隔によってさらに増える。PCBA 概要では Economic のレール・基準マークは必須扱いではないが、硬質基板のミシン目パネルの SMT 向け仕様には 5 mm のレール、φ2 mm の工具穴、φ1 mm の基準マークの指示がある。製造条件を確認した上で外形を決め、タブ位置・分割後のバリと周辺部品への影響を確認する。[組立仕様表](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[硬質基板仕様の Outline](https://jlcpcb.com/capabilities/Capab)・[見積もり画面](https://cart.jlcpcb.com/quote)
- **C の Standard 受付。** D34 に従い `Panel by Customer`、`Different Design = 4`。現行 Gerber の外形はレールなしの 100×100 mm。公開仕様は Standard のレール・基準マークを要求する。組立サービス規約では、工場が不足する工具穴・レール・基準マークを追加・修正する場合があり、Standard のレール不足にはミシン目付きタブなどの方式を選ぶとしている。どの位置・方式で追加するか、V-cut の分割を維持できるかを確認し、必要に応じてレールを含む外形・V-cut 線・工具穴・基準マークを備えたデータを用意する。[要件 D34](../pcb-demo/REQUIREMENTS.md)・[現行の外形 Gerber](../pcb-demo/_carrier/panels/data_selectors/gerbers/data_selectors_panel-Edge_Cuts.gm1)・[組立仕様表](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[組立サービス規約 §5](https://jlcpcb.com/help/article/terms-and-conditions-of-jlcpcb-assembly-service)
- **C の V-cut 指示層。** 現行ファイルの縦横 2 本は `User_Comments.gbr` にある。JLCPCB の発注ガイドでは V-cut 線を基板外形と同じ Gerber 層に置くよう求めている。現行ファイルで 2 本とも認識されるかと製造側で許容する指示方法を確認する。必要な場合は製造データの生成段階で指示層を調整する。[data_selectors の照合記録](../pcb-demo/_carrier/panels/data_selectors/ORDER.md)・[JLCPCB の発注ガイド §7・§12](https://jlcpcb.com/help/article/instructions-for-ordering)
- **配置プレビュー。** 混載ではパネル全体の Gerber・BOM・CPL を組で使い、4 区画の 116 点までマッチすることを確認する。A_〜D_ の各区画で位置・面・回転・LED の極性、スイッチの向き、未実装指定、分割線を照合する。D26 の単体 BOM/CPL を使った試行では 4 区画のうち 1 区画分だけが反映された。[要件 D26・D34](../pcb-demo/REQUIREMENTS.md)・[data_selectors の製造データ記録](../pcb-demo/_carrier/panels/data_selectors/ORDER.md)・[JLCPCB 組立 FAQ](https://jlcpcb.com/help/article/pcb-assembly-faqs)

## 16 型番以上へ広げる場合

- D33 の 16 型番なら `data_selectors` で A と C の価格を取得し、B の受付条件と差額を見て、残り 3 組に展開する。4 組で同じ部品区分と費用を仮定すると、表の比較小計は A が $204.48、B が $149.28、C が $472.40。単体は同じカートでチェックアウトし、別日に追加する場合は合算配送も比較する。合算配送は送料の比較に使い、各設計のセットアップ費は別々に計上する。JLCONE の割引・配送費はアカウントと注文の条件で変わるため、同じ配送先・通貨・割引条件で総額を比べる。[要件 D33・D34](../pcb-demo/REQUIREMENTS.md)・[JLCPCB 合算配送](https://jlcpcb.com/help/article/combine-shipping-service)・[JLCONE の特典案内](https://jlcpcb.com/news/jlcpcb-jlcone-desktop-app)
- 4 種の B が通り、基板側の加算を含めて安ければ、必要な予備枚数が同じ型番をまとめる。例えば 9 種の 3×3 は 2 mm の隙間でレールを除き 154×154 mm。PCBA パネルの公開寸法上限 250×250 mm と、PCB 発注での `Panel by Customer` の 10 設計上限内に収まる。9 種での Economic 受付は見積もりで確かめる。分割加工なしの一枚板を自分で切り分ける特例は基板料金の別条件で、公式も実装前の切り分けを推奨している。[組立仕様表](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[発注ガイド §14](https://jlcpcb.com/help/article/instructions-for-ordering)・[JLCPCB 面付けガイド](https://jlcpcb.com/help/article/pcb-panelization)
- 型番ごとの印刷が不要なら、回路と実装指定が同じタイルを共通化し、受領後に型番ラベルを付ける余地がある。生成済み 41 型番を IC のパッケージピン数と、電源ピンを含むピン接続・部品・DNP の一致で照合すると候補は 24 群。74x00 / 74x08 と 74x157 / 74x257 は、KiCad から出力した表裏の銅箔・マスク・ペーストと外形の図形、およびドリルの加工データが組ごとに一致した。DNP を除いた表面の部品位置も組ごとに全行一致した（各 25 点、各 29 点）。共通化の可否は実型番のパッケージ、電圧条件、動作、表示を確認して判断する。同一の Gerber・BOM・CPL を 1 設計として使い、個別シルクを刷り分けて切り離すと Different Design の判定対象になる。[74x00](../pcb-demo/_carrier/tiles/74x00/74x00_tile.kicad_pcb)・[74x08](../pcb-demo/_carrier/tiles/74x08/74x08_tile.kicad_pcb)・[74x157](../pcb-demo/_carrier/tiles/74x157/74x157_tile.kicad_pcb)・[74x257](../pcb-demo/_carrier/tiles/74x257/74x257_tile.kicad_pcb)・[タイル生成スクリプト](../scripts/generate_specimen_tile.py)・[JLCPCB の異種設計判定](https://jlcpcb.com/help/article/different-design-in-your-pcb-files)
- `data_selectors` で 74x157 / 74x257 の共通タイルが成立し、4 枚実装を指定できれば、共通タイルは製造 5・実装 4、74x151 と 74x153 はそれぞれ製造 5・実装 2。計 15 枚を製造し、実装済み 8 枚を各型番 2 枚に振り分ける。比較小計は 3 件分の **$38.34** で、B より $1.02 高い。各 1 枚だけ必要なら、共通タイル 2 枚を 74x157 用・74x257 用に 1 枚ずつ割り当てられる。[JLCPCB PCBA 料金表](https://jlcpcb.com/help/article/pcb-assembly-price)

## 5 枚すべてを実装する場合の予算

公式の小ロット事例では、基板の製造下限は 5 枚で、実装数は 2 枚から選べる。V-cut 面付けは Standard が条件。片面の単体タイルは Economic の候補で、スイッチ C3008585 も両サービスの対応品として掲載されている。下表は実装数の選択可否に左右されないよう、**製造 5・実装 5** を前提とする。4 型番混載で数量 5 は 5 パネル、分割後は 20 タイル。[JLCPCB の少量実装例](https://jlcpcb.com/blog/reduce-pcb-assembly-cost-prototype)・[組立仕様表](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)・[C3008585 の組立対応](https://jlcpcb.com/partdetail/MSS12C02LS-BB2.0/C3008585)

| 全数 SMD 実装 | 4 型番・計 20 タイル | 16 型番・計 80 タイル |
| --- | ---: | ---: |
| 既存 4 種 V-cut を使う片面 Standard | **約 3.4 万〜4.2 万円** | **約 13 万〜15.5 万円** |
| 型番別の単体 Economic が使える場合 | **約 1.9 万〜2.3 万円** | **約 6.9 万〜7.9 万円** |

- **換算と固定費**　1 USD ＝ 160.92 円（日銀 2026-12-09 中心相場）。4 種片面 Standard では比較小計 $118.10 に硬質基板用治具 $16.42 と 100 cm² 相当の梱包費約 $0.50 を計上し、約 21,730 円／パネル設計。単体 Economic 4 件の固定費は約 8,230 円。各パネルは BOM 5 品番、Economic は通常 Extended 1 品番と仮定し、16 型番は 4 組として積算した。[日銀の外国為替市況](https://www.boj.or.jp/en/statistics/market/forex/fxdaily/fxlist/fx261209.pdf)・[JLCPCB PCBA 料金表](https://jlcpcb.com/help/article/pcb-assembly-price)
- **基板・実装の変動分**　単体 PCB は 2026-09-17 の JLCONE 実見積もりから 5 枚で 624 円／型番を参照。クロックのない 74x00・74x244 の PCBA 追加費は各 3,129 円・3,221 円で、今回の単体固定費約 2,060 円を引いた概算を参考に、4 型番・各 5 枚の部品・実装作業費として 4,000〜6,000 円を置いた。Standard のパネル基板代・PCB 側の異種設計加算は未取得のため、4,000〜8,000 円／パネル設計を予算上の仮枠とした。[先行発注の実見積もり](2026-09-16_specimen_tile_phase1.md)・[PCB 側の追加料金](https://jlcpcb.com/help/article/in-what-cases-will-there-be-charged-extra)
- **着地予算**　日本への送料・税等の予備費は 4 型番で 4,000〜6,000 円、16 型番同梱で 10,000〜12,000 円を仮置きした。クーポンと国内で手配するソケット・ピンヘッダは予算外。上表は計画用の概算で、送料・税の実額や混載の基板代は JLCONE の見積もりに差し替える。従来のパイロット枠 30,000 円と同じ予算を使う場合、4 型番でも Standard 案には追加予算を見込む。[JLCPCB の送料案内](https://jlcpcb.com/jp/help/article/how-much-does-shipping-cost)・[要件 D4](../pcb-demo/REQUIREMENTS.md)

## Jameco グラブパックの利用

74x157 / 74x257 の共通化とあわせ、グラブパックの手持ち品を展示・動作確認用の候補にする。現物の刻印、パッケージ、リードの状態を確認し、メーカー資料で電源・ピン配置・ロジックファミリを照合してから既存の共通基板候補へ割り当てる。袋の内容一覧だけでは手持ち個体の適合は確定しない。各基板設計を 5 枚ずつ実装する前提でも、共通基板の 5 枚を 2 枚と 3 枚に分ければ、グラブパックの複数型番を個別の設計として発注する件数を減らせる。異なる IC を各 5 枚展示する場合は、共通基板を計 10 枚用意する。[Jameco のグラブパック資料](https://www.jameco.com/BuyersGuide/Electronics-Component-Grab-Bags.pdf)・[Specimen Tile 要件 §2.4・§9](../pcb-demo/REQUIREMENTS.md)

## V-cut を使わず実装枚数を抑える案

`data_selectors` の 4 型番を対象に、実際に並べる枚数を 1〜2 枚／型番として比較する。共通基板案では 74x157 / 74x257 のそれぞれを 1 枚ずつ、74x151 と 74x153 を各 2 枚展示できる。

| Economic の構成 | PCB 製造合計 | SMD 実装合計 | 日本向け予算の概算 |
| --- | ---: | ---: | ---: |
| 4 型番を単体で発注、各設計 5 製造・2 実装 | 20 枚 | 8 枚 | 約 1.6 万〜1.9 万円 |
| 74x157 / 74x257 を共通化、3 設計を各 5 製造・2 実装 | 15 枚 | 6 枚 | 約 1.3 万〜1.6 万円 |
| 4 種マウスバイト混載、5 パネル製造・2 パネル実装 | 20 枚相当 | 8 枚相当 | 約 1.6 万〜2.2 万円（異種 4 設計の受付は未確認） |

前節と同じ換算・固定費・基板・送料等の仮枠を使い、部品・実装作業費 4,000〜6,000 円（20 枚実装）を実装枚数に比例させた。部品手配の最低数量や予備部品があるため、少量時の実額は JLCONE で確認する。マウスバイトの基板代・異種加算は前節のパネル向け予算枠を比較用に流用した。共通基板案には専用シルクを作る工数とラベル材料費を含めていない。[JLCPCB 料金表](https://jlcpcb.com/help/article/pcb-assembly-price)・[少量実装例](https://jlcpcb.com/blog/reduce-pcb-assembly-cost-prototype)・[部品の最小手配数量に関する FAQ](https://jlcpcb.com/help/article/pcb-assembly-faqs-part-2)

D33 の 16 型番に同じ部品・ピン接続・DNP の照合を適用すると、共通化候補は 11 群だった。候補すべてが成立した場合は、5 枚／設計のまま PCB 製造合計が 80 枚から 55 枚となり、単体 Economic での固定費も 5 設計分の約 10,300 円を圧縮できる。3 型番で共通化できる群は、例えば 5 枚実装して 2・2・1 枚に振り分けられる。[要件 D33](../pcb-demo/REQUIREMENTS.md)・[タイル生成スクリプト](../scripts/generate_specimen_tile.py)

独立した設計ごとに 5 枚未満の基板を受け取りたい場合は別業者を比較する。AISLER は実装基板 1 枚からと案内している。現行スイッチを調達できるか、基板代・実装費と納品数を別途確認する。自分で実装する場合は OSH Park の 2 層基板 3 枚セットも候補で、50 mm 角なら公開単価で約 $19.38／設計（部品・実装費別）。[AISLER の実装条件](https://aisler.net/en/products/assembly)・[OSH Park の 2 層基板料金](https://docs.oshpark.com/services/two-layer/)

## 4 設計目の追加候補

追加候補は **74x354（CD74HC354E）**。入力・選択ラッチを備えた 8 入力マルチプレクサで、所蔵の 20 ピン PDIP を想定する。TI SCHS277D（2003 年 5 月改訂）の PDF 1–2 ページを 2026-12-10 に目視照合した（ピン配置・方向の読取信頼度 95%）。既存の生成スクリプトで一時設計を作成し、KiCad 10.0.3 の ERC・DRC・回路図等価性は違反 0 件。SMD は 37 点、品番は既存の data_selectors と同じ 5 種。現物への挿入・通電、最終版の発注データは未確認。[TI SCHS277D](https://www.ti.com/lit/ds/symlink/cd74hc354.pdf#page=1)・[生成スクリプト](../scripts/generate_specimen_tile.py)

74x157 / 74x257 共通、74x151、74x153、74x354 の 4 設計をそれぞれ PCB Qty 5・Assembly Qty 2 とすると、**5 型番を対象に、製造 20 枚、SMD 実装 8 枚、未実装 12 枚**。実装済みは 74x157 と 74x257 に 1 枚ずつ、残り 3 型番に 2 枚ずつ割り当てる。前節の単体 Economic・4 設計と固定費の構成は同じで、部品・組立作業費を新しい BOM と CPL で再見積もりする。

## 未実装分の納品状態

PCB Qty 5・Assembly Qty 2 の Economic は、通常、SMD 実装済み 2 枚と部品未実装の PCB 3 枚が納品される。未実装分もリフロー工程を通ってパッド等にはんだが付く場合がある。5 枚そろえる場合は発注時の数量設定で `Require Full Quantity` を確認する（生産時の欠品は組立規約に従う）。[JLCPCB 組立サービス規約 §5](https://jlcpcb.com/help/article/terms-and-conditions-of-jlcpcb-assembly-service)・[不足許容の設定](https://jlcpcb.com/help/article/shortage-preference-guide)

## 残課題

- 共通基板を含む単体 Economic 4 設計の製造データは再ビルド済み。各設計を製造 5・実装 2 で見積もり、PCB Qty・Assembly Qty、部品区分・在庫、位置・回転、送料・税・割引と総額を発注チェックリストに記録する。[4 設計の製造データと検証記録](2026-12-10_data_selectors_economic_rebuild.md)
- マウスバイト混載の比較を再開する場合は、Economic 受付と基板側の異種加算を確認して製造データを用意する。
