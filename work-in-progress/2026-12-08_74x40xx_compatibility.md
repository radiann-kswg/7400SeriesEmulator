# 4000 CMOS 系機能を持つ 74 系列 IC の台帳調査

調査日 2026-12-08。英語版 Wikipedia の [74x4000–74x5999](https://en.wikipedia.org/wiki/List_of_7400-series_integrated_circuits#74x4000_–_74x5999) と [74x6000 and above](https://en.wikipedia.org/wiki/List_of_7400-series_integrated_circuits#74x6000_and_above) から、`74x40nn` の24件と `74x4010n` の4件を抽出した。機能はメーカー資料、希少度はメーカーの供給状態と販売店の取り扱いを照合した。`CD74HC` は RCA、Harris、TI などの74系列型番。番号部分から [英語版4000シリーズ一覧](https://en.wikipedia.org/wiki/List_of_4000-series_integrated_circuits) の同番号を引ける。`4061` のように同番号で機能が異なる例や、`4046` と `40105` のように置換条件が異なる例がある。

## 型番・機能・希少度

希少度は74系列製品側の小口入手性を、台帳の汎用型番単位で判定した。`Commons` は小口で買いやすい主要品、`Normal` は通常流通で入手できる品、`Normal+` は供給条件や入手できるパッケージに制約がある品、`Rare` は専門店や保守流通が中心の品。`Abolition(R+)` は確認した主要製品で生産終了の根拠がある品、`ManiacRare(SSR)` は現行メーカーや通常ルートで確認できず、専門の調達・在庫情報に限られる品。表の店頭情報は参照時点の表示で、メーカーのライフサイクルとは別に扱う。

| 汎用型番 | 機能 | 希少度 | 確認した74系列の資料と流通 |
| --- | --- | --- | --- |
| `74x4002` | 4入力NORゲート×2 | `Normal` | TI `CD74HC4002E`（PDIP-14）、[SCHS197F](https://www.ti.com/lit/gpn/cd74hc4002)、[TI現行品](https://www.ti.com/product/CD74HC4002/part-details/CD74HC4002E)・[Spirit在庫](https://spiritelectronics.com/shop/logic-voltage-translation/cd74hc4002e/) |
| `74x4015` | 4ビット直列入力・並列出力シフトレジスタ×2 | `Normal` | TI `CD74HC4015E`（PDIP-16）、[SCHS198C](https://www.ti.com/lit/ds/symlink/cd74hc4015.pdf)・[Mouser在庫](https://www.mouser.co.uk/en/ProductDetail/Texas-Instruments/CD74HC4015E?qs=sGAEpiMZZMswyCOIqqEme7pOKVtB6diyqQmfZYST5WI%3D) |
| `74x4016` | 双方向アナログスイッチ×4 | `Normal+` | TI `CD74HC4016E`（PDIP-14）、[SCHS199C](https://www.ti.com/lit/gpn/cd74hc4016)・[TI 新規設計非推奨](https://www.ti.com/product/CD74HC4016)・[DigiKey](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4016E/376729) |
| `74x4017` | 5段ジョンソンカウンタ、10分周、10デコード出力 | `Commons` | TI `CD74HC4017E`（PDIP-16）、[SCHS200D](https://www.ti.com/lit/gpn/cd74hc4017)・[Mouser在庫](https://www.mouser.com/en/ProductDetail/Texas-Instruments/CD74HC4017E?qs=spW5eSrOWB5vviXLi8qByQ%3D%3D) |
| `74x4020` | 14段リップル二進カウンタ | `Commons` | TI `SN74HC4020N`（PDIP-16）[SCLS158F](https://www.ti.com/lit/gpn/sn54hc4020)、`CD74HC4020E`（PDIP-16）[SCHS201D](https://www.ti.com/lit/gpn/cd74hc4020)・[DigiKey在庫](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4020E/1507095) |
| `74x4022` | 4段ジョンソンカウンタ、8分周、8デコード出力 | `Rare` | TI `SN74HC4022N`（PDIP-16）、1984年版データブック D2831（印刷4-149、PDF 613頁）。Renesas `HD74HC4022P`／`FPEL`（DILP-16／SOP-16）[データシート](https://www.renesas.com/en/document/dst/hd74hc4022-datasheet?r=525066)・[フルタカパーツのSOP在庫表示](https://www.furutaka-netsel.co.jp/maker/renesas/logic) |
| `74x4024` | 7段リップル二進カウンタ | `Normal` | TI `CD74HC4024E`（PDIP-14）／`M96`（SOIC-14）、[SCHS202D](https://www.ti.com/lit/gpn/cd74hc4024) 付録でともに Active。Nexperia `74HC4024D`（SO14）[Rev. 11](https://assets.nexperia.com/documents/data-sheet/74HC4024.pdf)・[Avnet在庫](https://www.avnet.com/americas/product/nexperia/74hc4024d-653/evolve-3601295/) |
| `74x4028` | BCD→10進デコーダ | `Rare` | Toshiba `TC74HC4028P`／`F`（DIP-16／MFP-16）、1986年版データブックの予備資料（印刷570–573、PDF 573–576頁）・[P品の少量在庫表示](https://win-source.net/category/featured-products/hot-sales-and-eol-components/hot-sales-and-eol-components-t/353) |
| `74x4040` | 12段リップル二進カウンタ | `Commons` | TI `SN74HC4040N`（PDIP-16）、[SCLS160E](https://www.ti.com/lit/gpn/sn74hc4040)・[DigiKey](https://www.digikey.com/en/products/detail/texas-instruments/SN74HC4040N/376736) |
| `74x4046` | 電圧制御発振器と位相比較器を内蔵するPLL用IC | `Normal` | TI `CD74HC4046AE`（PDIP-16）、[SCHS204J](https://www.ti.com/lit/gpn/cd74hc4046a)・[Mouser在庫](https://www.mouser.com/en/ProductDetail/Texas-Instruments/CD74HC4046AE?qs=ZA235jQDfbovGlDkc%2F7dBg%3D%3D) |
| `74x4049` | 反転バッファ×6、レベル変換対応 | `Normal` | TI `CD74HC4049E`（PDIP-16）、[SCHS205I](https://www.ti.com/lit/gpn/cd74hc4049)・[TI製品・購入ページ](https://www.ti.com/product/CD74HC4049/part-details/CD74HC4049E) |
| `74x4050` | 非反転バッファ×6、レベル変換対応 | `Normal` | TI `CD74HC4050E`（PDIP-16）、[SCHS205I](https://www.ti.com/lit/gpn/cd74hc4050)・[DigiKey在庫](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4050E/376792) |
| `74x4051` | 双方向8:1アナログマルチプレクサ／デマルチプレクサ | `Commons` | TI `CD74HC4051E`（PDIP-16）、[SCHS122O](https://www.ti.com/lit/gpn/cd74hc4051)・[DigiKey](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4051E/475938) |
| `74x4052` | 双方向4:1アナログマルチプレクサ／デマルチプレクサ×2 | `Normal` | TI `CD74HC4052E`（PDIP-16）、[SCHS122O](https://www.ti.com/lit/gpn/cd74hc4052)・[BC Robotics在庫](https://bc-robotics.com/shop/seriel-analog-mux-demux/) |
| `74x4053` | 双方向2:1アナログマルチプレクサ／デマルチプレクサ×3 | `Normal` | TI `CD74HC4053E`（PDIP-16）、[SCHS122O](https://www.ti.com/lit/gpn/cd74hc4053)・[DigiKey](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4053E/376767) |
| `74x4059` | プリセット可能な可変分周カウンタ | `Normal+` | TI `CD74HC4059M96`（SOIC-24）、[SCHS206B](https://www.ti.com/lit/gpn/cd74hc4059)・[TI現行品](https://www.ti.com/product/CD74HC4059/part-details/CD74HC4059M96)・[DigiKey在庫](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4059M96/390284) |
| `74x4060` | 発振回路付き14段リップル二進カウンタ | `Commons` | TI `SN74HC4060N`（PDIP-16）／`D`（SOIC-16）、[SCLS161D](https://www.ti.com/lit/gpn/sn74hc4060)・[MouserのD品在庫](https://www.mouser.com/en/c/semiconductors/integrated-circuits-ics/counter-ics/?series=SN74HC4060) |
| `74x4061` | 発振回路付き14段リップル二進カウンタ、カウンタのクリア中も発振を継続 | `ManiacRare(SSR)` | TI `SN74HC4061N`（PDIP-16）、1984年版データブック D2804（印刷3-403、PDF 451頁）・[独立系の見積もり掲載](https://findcomponents.net/SN74HC4061N) |
| `74x4066` | 双方向SPSTアナログスイッチ×4 | `Commons` | TI `SN74HC4066D`（SOIC-14）、[SCLS325K](https://www.ti.com/lit/gpn/sn74hc4066)・[TI製品・購入ページ](https://www.ti.com/product/SN74HC4066/part-details/SN74HC4066DR) |
| `74x4067` | 双方向16:1アナログマルチプレクサ／デマルチプレクサ | `Commons` | TI `CD74HC4067M96`（SOIC-24）／`SM96`（SSOP-24）、[SCHS209D](https://www.ti.com/lit/gpn/cd74hc4067)・[LCSCのM96在庫](https://www.lcsc.com/product-detail/C496123.html)・[DigiKey日本のSM96単品在庫](https://www.digikey.jp/en/products/detail/texas-instruments/CD74HC4067SM96/390310) |
| `74x4072` | 4入力ORゲート×2 | `Abolition(R+)` | Toshiba `TC74HC4072AP`／`AF`（DIP-14／SOP-14）、[2014-03-01データシート](https://xonstorage.z8.web.core.windows.net/pdf/2636352_TC74HC4072AFF_link.pdf)・[東芝X34終息通知の写し、PDF 24頁](https://www.toshiba-chip.com/pdf-c1/rn2970fe%28te85l%2Cf%29.pdf#page=24)。ST `M74HC4072RM13TR`（SO-14）は[DigiKeyでObsolete](https://www.digikey.com/en/products/detail/stmicroelectronics/M74HC4072RM13TR/1852299) |
| `74x4075` | 3入力ORゲート×3 | `Normal` | TI `CD74HC4075E`（PDIP-14）、[SCHS210H](https://www.ti.com/lit/gpn/cd74hc4075)・[DigiKey在庫](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4075E/1507240) |
| `74x4078` | 8入力のOR出力とNOR出力を持つゲート | `Rare` | National Semiconductor `MM74HC4078N`（PDIP-14）、1984年版 Logic Databook Vol. 1、TL/F/5135（印刷3-405、PDF 702頁）。TI型番 `SN74HC4078AD` は[RochesterのMarketplace在庫](https://www.digikey.com/en/products/detail/rochester-electronics-llc/SN74HC4078AD/12711006) |
| `74x4094` | 8段シフトレジスタ、ストレージレジスタ、3ステート並列出力 | `Normal` | TI `CD74HC4094E`（PDIP-16）、[SCHS211F](https://www.ti.com/lit/gpn/cd74hc4094)・[DigiKey在庫](https://www.digikey.com/en/products/detail/texas-instruments/CD74HC4094E/1507253) |
| `74x40102` | プリセット可能なBCD 2桁同期ダウンカウンタ | `Abolition(R+)` | RCA `CD74HC40102E`／`M`（PDIP-16／SO-16）、1986年版データブック File 1596（印刷604、PDF 605頁）。Philips `74HC40102N`（DIP-16）は[終息通知DN-40の155行目](https://b-kainka.de/Daten/CMOS/dn40exha.pdf#page=6) |
| `74x40103` | プリセット可能な8ビット二進同期ダウンカウンタ | `Normal` | TI `CD74HC40103E`（PDIP-16）、[SCHS221D](https://www.ti.com/lit/gpn/cd74hc40103)。Nexperia `74HC40103D`／`PW`（SO16／TSSOP16）、[Rev. 6](https://assets.nexperia.com/documents/data-sheet/74HC40103.pdf)・[DigiKeyのD品在庫](https://www.digikey.com/en/products/detail/nexperia-usa-inc/74HC40103D-653/1230353) |
| `74x40104` | 3ステート出力付き4ビット双方向ユニバーサルシフトレジスタ | `Abolition(R+)` | RCA `CD74HC40104E`／`M`（PDIP-16／SO-16）、1986年版データブック File 1661（印刷613、PDF 614頁）。Philips `74HC40104N`（DIP-16）は[終息通知DN-40の159行目](https://b-kainka.de/Daten/CMOS/dn40exha.pdf#page=6) |
| `74x40105` | 4ビット×16ワードのFIFOレジスタ、3ステート出力 | `Normal` | TI `CD74HC40105E`（PDIP-16）、[SCHS222C](https://www.ti.com/lit/gpn/cd74hc40105)・[マルツ](https://www.marutsu.co.jp/GoodsDetail.jsp?salesGoodsCode=11916370)。Nexperia `74HC40105D`（SO16）[製品ページ](https://www.nexperia.com/product/74HC40105D) |

## 型番・互換性の照合で判明したこと

- `74x4022` は一覧の14ピン表記に対し、TI `SN74HC4022N` と Renesas `HD74HC4022P` は16ピン。パッケージとピン配置は実型番の資料で照合する。 [TI 1984年版データブック](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1984_TI_High-speed_CMOS_Logic_Data_Book.pdf#page=613)・[Renesasデータシート](https://www.renesas.com/en/document/dst/hd74hc4022-datasheet?r=525066)
- `74x4046` の例では TI `CD74HC4046A` に位相比較器が3種、`CD4046B` に2種ある。同じPLL用途でも、使用する位相比較器と端子を確認する。 [TI SCHS204J](https://www.ti.com/lit/gpn/cd74hc4046a)・[TI CD4046B Rev. B](https://www.ti.com/lit/gpn/cd4046b)
- `74x4061` は `74x4060` と同系統の発振回路付き14段リップル二進カウンタ。TI `SN74HC4060` のクリアは発振部にも作用し、`SN74HC4061` のクリアはカウンタ部だけに作用する。同番号の RCA `CD4061A`（`CD4061AD`、CDIP-16）は 256ワード×1ビットの SRAM。 [TI SCLS161D](https://www.ti.com/lit/gpn/sn74hc4060)・[TI 1984年版データブック PDF 451頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1984_TI_High-speed_CMOS_Logic_Data_Book.pdf#page=451)・[RCA 1982年版 CD4061A、File 786、印刷383、PDF 1頁](https://www.cryptomuseum.com/burst/speicher/files/CD4061A_datasheet.pdf)
- SGS-Thomson の `M74HC4102` と `M74HC4103` は、1984年7月の予備資料でそれぞれ BCD 2桁と二進8ビットのプリセット付き同期ダウンカウンタ。英語版一覧にも `74x4102`／`74x4103` の表記がある。今回の台帳拡張範囲は `74x40nn`／`74x4010n` とした。 [SGS-Thomson予備資料、印刷530、PDF 1頁](https://datasheet.datasheetarchive.com/originals/scans/Scans-055/DSAIH000112054.pdf)
- `CD40102B` と `CD40103B` は TI の標準4000 CMOS別製品。`74x40102` の希少度に `CD40102B` の流通は加味しない。Nexperia `74HC40103` の改版履歴には `74HCT40103` と DIP `74HC40103N` の掲載終了がある。 [TI CD40102B/CD40103B Rev. B](https://www.ti.com/lit/gpn/cd40102b)・[Nexperia 74HC40103 Rev. 6](https://assets.nexperia.com/documents/data-sheet/74HC40103.pdf)
- Philips DN-40 の `74HC40104N` は機能欄のビット数が個別資料と食い違う。機能は RCA の4ビットを採り、終息は Philips の型番・パッケージ指定を根拠とした。 [RCA 1986年版データブック PDF 614頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/rca/_dataBooks/1986_RCA_High_Speed_CMOS.pdf#page=614)・[Philips DN-40](https://b-kainka.de/Daten/CMOS/dn40exha.pdf#page=6)
- TI は `CD74HC40105`／`CD74HCT40105` と `CD40105B` の互換性から、シフトアウト回路を例外としている。 [TI SCHS222C](https://www.ti.com/lit/gpn/cd74hc40105)

## 検証と再現

- 抽出した28件は `Commons` 7件、`Normal` 12件、`Normal+` 2件、`Rare` 3件、`Abolition(R+)` 3件、`ManiacRare(SSR)` 1件。[マスター](../overview/7400_series_ic_overview.json)の既存715件を維持し、計743件になった。追加28件が既存8カテゴリのいずれか1つに属し、カテゴリの機能・希少度がマスターと一致し、型番順であることを確認した。
- `.venv/Scripts/python.exe -X utf8 -m unittest discover -s scripts -v` は5件合格。`git -c diff.ignoreSubmodules=all diff --check` は合格。追加28件を抽出した JSON に対して `.venv/Scripts/python.exe -X utf8 scripts/generate_usage_cheatsheets.py --overview .temp/74x40xx_catalog/registry-only.json --output .temp/74x40xx_catalog/usage` を実行し、`.temp/` でチートシート28件の生成を確認した。
- 画像主体の資料は `pdftoppm -f <PDFページ> -l <PDFページ> -r 110 -png -singlefile <PDF> <出力名>` でレンダリングし、表の機能と型番を目視した。機能を確認した先頭ページは [TI 1984 High-Speed CMOS Logic Data Book（PDF 451、613頁）](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1984_TI_High-speed_CMOS_Logic_Data_Book.pdf)・[RCA 1986 High Speed CMOS（PDF 605、614頁）](https://ftpmirror.your.org/pub/misc/bitsavers/components/rca/_dataBooks/1986_RCA_High_Speed_CMOS.pdf)・[National 1984 Logic Databook Vol. 1（PDF 702頁）](https://archive.org/details/bitsavers_nationaldaLogicDatabookVolume1_95500749/page/n701)・[Toshiba 1986 Logic TC74HC Series（PDF 573頁）](https://bitsavers.trailing-edge.com/components/toshiba/_dataBook/1986_Toshiba_Logic_TC74HC_Series.pdf#page=573)。

## 残課題

- `74x4022`、`74x4028`、`74x4061`、`74x4078` はメーカーの現行品や終息通知が確認できた範囲に限り、今後の流通証拠に応じて希少度を見直す。
- 実装に使う場合は対象のメーカー・実型番・パッケージを決めて、ピン配置、機能表および動作条件を照合する。
