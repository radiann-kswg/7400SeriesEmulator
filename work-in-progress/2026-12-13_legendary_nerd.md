# LegendaryNerd(LU) の新設と 74x508 を基準にした流通調査

## 目的と調査範囲

2026-12-13、個人が収集用に同じロジック番号の IC を少量入手できるかを Codex の Web 検索で比較した。743件のマスターから従来の UR 77件・SSR 87件を中心に、SR+ 以下の乗除算器、メモリ、旧製品なども確認した。すべての系列・外形・販売国を網羅した調査ではない。

- 基準は MMI の SN74S508。1985 年版の注文表にあるが、同番号を小口で買える出品や具体的な調達数量は確認できなかった。[互換表記のある出品](https://prom.ua/Integralnye-mikroshemy%3B26789-Integral_1)は別型番。54 系、同機能の別番号、テスターの対応表、過去の広告も販売実績に算入しない。
- 各番号についてメーカー資料で実型番を確認し、接頭辞、系列、外形を替えて検索した。例として `"SN74S508" OR "74S508"` に `stock`・`price`・`buy`・`在庫` を組み合わせ、資料や一覧が多い場合は `-wiki -pdf` も使った。DigiKey、Mouser、Findchips、Partstack、netCOMPONENTS、eBay、国内販売店なども検索対象にした。
- 同じ番号のいずれかの系列・外形で小口販売や具体的な調達数が見つかれば昇格を見送った。見積のみの在庫数も反証候補として保守的に扱う。索引への掲載だけでは購入可能とは判定しない。判断が分かれるものは元のレア度に保留した。
- 基準と同程度に小口入手が難しいと判断した16件を LU にした。調査時点の相対評価であり、絶対的な入手不能や全メーカーでの廃番を意味しない。数量は検索結果や各ページに表示された値で、実在庫・真贋・個人取引・日本配送は未確認。

## LU 判定

メーカー資料の欄は印刷ページ / PDF ページ。調査日はいずれも 2026-12-13。新たに照合したスキャンは型番と品種名を目視（読み取り信頼度 90% 以上）。既存の照合を使った箇所は該当する usage にもリンクした。暫定版や予告版に記載の品は量産実績未確認。

| 汎用型番 | 旧区分 | 機能 | 照合した実型番とメーカー資料 | 小口入手の比較 |
|---|---|---|---|---|
| 74x361 | UR | バブルメモリ用タイミング生成 | TI SN74LS361、[TIB0203、1978-11、23 / 25](https://archive.computerhistory.org/resources/access/text/2023/12/102776540-05-01-acc.pdf#page=25) | [Skycraft](https://skycraftsurplus.com/products/texas-instruments-tib-0203-magnetic-bubble-memory-board.html) は搭載基板で品切れ。[SN74LS361N](https://www.iso-parts.com/Inventory/2820) は索引のみ。 |
| 74x411 | UR | FIFO RAM 制御 | Fairchild 74F411、[FAST 1985、4-313 / 358](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=358) | 74F411PC・DC・N 等でも旧資料が中心。下記の 74LS429N は別番号。 |
| 74x420 | UR | チェックビット生成 | Fairchild 74F420、[FAST 1985、4-337 / 382](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=382)・[National 1990](../usage/12_memory_storage/74x420/74x420.md) | National・Fairchild と PC・DC・QC 表記でも販売数量を確認できず。 |
| 74x430 | UR | CRC 検査・訂正 | Fairchild 74F430、[FAST 1981、5-13 / 310](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=310) | 74F430PC・DC・N も調査。色コードや別製品の部分一致を除外。 |
| 74x463 | UR | 光データリンク受信 | TI SN74LS463、[1979-08、4-3 / 1](https://datasheet.datasheetarchive.com/originals/scans/Scans-067/DSA2IH00215108.pdf#page=1)・[照合記録](../usage/15_interfaces_links/74x463/74x463.md) | [国内一覧](https://www.seidai.net/stock/page/p2172.html)と[卸売一覧](https://www.abraa.com/item/74ls-series-ttl-ics-18664)に型番あり。品種別の販売数・価格は確認できず。送信側 462 は別判定。 |
| 74x480 | UR | バースト誤り回復 | MMI SN74S480、[LSI 第6版 1985、15-6 / 729](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=729) | SiBER の予告資料と旧広告が中心。74S480N・J でも販売先未確認。 |
| 74x488 | SSR | GPIB インタフェース | Fairchild 74ACT488、[FACT 1987、5-195 / 262](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1987_Fairchild_FACT_Logic_Data_Book.pdf#page=262)・[照合記録](../usage/15_interfaces_links/74x488/74x488.md) | 74ACT488PC・QC 等で資料が中心。IEEE-488 一般の機器は除外。 |
| 74x500 | UR | フラッシュ ADC | Fairchild 74F500、[FAST 1985、4-365 / 410](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=410) | PC・DC・SC・QC 等も調査。型番索引、別の半導体の末尾一致を除外。 |
| 74x505 | SSR | 逐次比較 ADC | Fairchild 74F505、[FAST 1985、4-369 / 414](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=414) | 予備資料と旧型番表が中心。74F505PC・DC・QC 等でも販売数未確認。 |
| 74x508 | UR | 8ビット乗除算 | MMI SN74S508、[LSI 第6版 1985、10-8 / 459](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=459)・[第4版の照合](../usage/08_counters/74x508/74x508.md) | 判定基準。[型番検索](https://www.datasheetarchive.com/?q=74s508)は主に資料。相当品と同じ文字列を使う雑貨を除外。 |
| 74x516 | UR | 16ビット乗除算 | MMI SN74S516、[LSI 第6版 1985、10-21 / 472](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=472)・[個別資料](https://datasheets.chipdb.org/MMI/SN74S516.pdf) | 74S516 と SN 付きの両方で同社の旧資料が中心。販売数未確認。 |
| 74x559 | SR+ | 拡張可能な乗除算 | Fairchild 74F559、[FAST 1981、5-16 / 313](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=313) | 74F559PC・DC・N 等も検索。過去の型番表以外の具体的な在庫を確認できず。 |
| 74x707 | SSR | TTL–ECL レジスタ | National 74F707、[FAST 1988、4-562 / 623](https://ftpmirror.your.org/pub/misc/bitsavers/components/national/_dataBooks/1988_National_FAST_Databook.pdf#page=623) | 予告資料が中心。PC・DC・N と DM 付きでも小口販売未確認。 |
| 74x710 | SSR | 単電源 TTL–ECL シフトレジスタ | National 74F710、[FAST 1988、4-564 / 625](https://ftpmirror.your.org/pub/misc/bitsavers/components/national/_dataBooks/1988_National_FAST_Databook.pdf#page=625) | 74F710PC の当時の広告価格は現行の販売情報から除外。 |
| 74x889 | UR | 8ビットプロセッサスライス | TI SN74AS889、[ALS/AS 1983、4-6 / 642](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=642) | FN・FK 等でも当該番号の販売数未確認。[SN74AS888-1GB](https://www.digikey.com/en/products/detail/rochester-electronics-llc/SN74AS888-1GB/12136699) の在庫は別番号。 |
| 74x1017 | SSR | 16×16ビット並列乗算 | Fairchild 74AC1017・74ACT1017、[FACT 1987、5-413 / 480](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1987_Fairchild_FACT_Logic_Data_Book.pdf#page=480)・[照合記録](../usage/10_arithmetic/74x1017/74x1017.md) | [74AC1017 と表示される販売例](https://www.findchips.com/search/g6k-2f-rf-v%20dc3)はリレーの販売店コード。乗算器の在庫に算入しない。 |

## 昇格を見送った例

| 型番 | 理由 |
|---|---|
| 74x211〜213、311〜313 | [Fairchild FAST 1981、1-11 / 18](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=18) の F 系のほか、TI の LS 系に数量表示がある。[SN74LS211N](https://partstack.com/p/texas-instruments/sn74ls211n/1167352643)、[SN74LS213N](https://partstack.com/p/texas-instruments/sn74ls213n/1167352659)、[SN74LS313N](https://www.datasheetarchive.com/?q=SN74LS313) など。 |
| 74x429 | [Signetics 1987-12、3-38 / 1](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-111/DSAP0037196.pdf#page=1) の N74LS429N に対応する [74LS429N](https://www.digipart.com/part/74LS4) に8個と単価の表示。 |
| 74x462、481、482 | [SN74LS462N](https://www.datasheetarchive.com/?q=s462n)、[SN74S481 系](https://www.datasheetarchive.com/?q=74s481)、[SN74S482N](https://partstack.com/p/texas-instruments/sn74s482n/1437894124) に業者の数量情報。個人が買えるかは未確認。 |
| 74x556、557、558 | [MMI 74S556、10-37 / 488](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=488) に対し [netCOMPONENTS の関連型番欄](https://www.netcomponents.com/zh/sitemap/SN74S558J.html) の検索結果に SN74S556P 29個、SN74S557J 2個、SN74S557N 1個。実在庫未照合。さらに [Fairchild 74F558、4-438 / 483](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=483) は[若松通商](https://wakamatsu.biz/products/list?category_id=1406)に数量と単価の表示。 |
| 74x705、839、840 | [74AC705QC](https://www.oemsemi.com/ic/74AC705QC/533955.html) や [SN74PL840NT](https://partstack.com/p/texas-instruments/sn74pl840nt/102288752) など別系列の調達情報あり。[SN74PL839NT](https://findcomponents.net/SN74PL839NT) も掲載。 |
| 74x784 | [Find Components](https://findcomponents.net/74F784) に在庫・調達可能の表示があるが、数量幅が広く要見積。[国内一覧](https://www.nacelle.co.jp/mitsukaru/partslist4464.html)も含め実在庫を要確認。 |
| 74x790 | [Motorola Schottky TTL Data 1983、6-116 / 631](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1983_Motorola_Schottky_TTL_Data.pdf#page=631) は SN74ALS790 を MC74F2960 の旧称として記載。790 刻印の市販実績を確認できず、単なる改称を希少性として評価するのは保留。 |

## 変更と検証

- `AGENTS.md` と `README.md` に10番目の区分と専用台帳を記載。マスター、分類別 JSON 6 ファイル、usage 16 ページのレア度を同期した。旧区分は UR 10件、SSR 5件、SR+ 1件。ほかの727件はレア度を維持した。
- `scripts/merge_fp.py` に LU 専用の出力を追加し、`scripts/sync_category_fields.py` の対象に加えた。手元では既存の対象行だけを移し、対象外の選別内容を保持した。全件生成はテストの一時ディレクトリだけで実施。
- 目視の再現例は `python scripts/render_datasheet_pages.py --pdf "datasheets/_download/MMI(MonolithicMemories)/_databooks/1985_MMI_LSI_Databook_6ed.pdf" --pages 459,472,488,729 --outdir .temp/lu_mmi`。PDF と作業画像は Git 管理外。
- `python -m unittest discover -s scripts` で14件成功。専用台帳への移動、再実行時の情報保持、SSR/UR との分離、未知の区分の拒否、注意表示の真偽値と省略の区別を含む。`python ../4000SeriesCollection/scripts/check_overview.py --crossref overview/7400_series_ic_overview.json` で互換27組一致。
- 全10区分の743件でマスターと分類別 JSON の分類・レア度・日英の説明、型番別ページのレア度が一致した。手元にある購入予定・希望は、各行の分類、所属する台帳、順序、重複を読み取り専用で検査する。
- 販売情報は型番、価格、数量、注文操作、販売終了表示を比較した。個別の購入先や台帳の照合記録は Git 管理外。

## 贋作注意の表示

利用者指定の 74x34・74x36 に `FakeCaution: true` を付け、分類別 JSON と型番別ページに反映した。いずれも Abolition(R+) のまま。番号に対する注意喚起であり、メーカーや特定の個体の真贋を断定しない。[TI の偽造防止案内](https://www.ti.com/ja-jp/quality-reliability/quality/anti-counterfeit.html) は一般的な調達上の参考情報。個別品の鑑定結果ではない。

`scripts/generate_usage_cheatsheets.py` と `scripts/merge_fp.py` は true、false、未判定を区別する。実際の入手経路に基づく判定は、別ロットの保証に使わない。

## 残課題

業者掲載の在庫、現物の刻印、少量での注文可否は未照合。メーカーの予告資料だけが残る品には、量産されなかった可能性もある。販売実績や現物が見つかった時点で判定を見直す。
