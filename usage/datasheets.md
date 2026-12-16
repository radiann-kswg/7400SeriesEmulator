# IC 図鑑からデータシートを読む

[使用例の索引](index.md) · [TI 35品種の端子と測定条件](datasheet-notes.md) · [4000 系の使用例](https://github.com/radiann-kswg/4000SeriesCollection/blob/main/usage/index.md)

図鑑の型番は機能を探すための番号。たとえば [74x00](02_nand_and_gates/74x00/74x00.md) の動作図は XBLW の SN74HC00N を使う。TI の同名品を調べるときは [TI 品で測る端子](datasheet-notes.md#74x00)と SCLS181H の欄を開く。外形と発行元の違いを確かめてから、各社の表を読む。

| 知りたいこと | どこを読むか |
|---|---|
| 何番ピンで観測するか | 端子図の上面・下面、パッケージ記号と端子数を確認する。[74x54](05_flipflops_latches/74x54/74x54.md) は LS 版と無印で出力位置が違う |
| いつ出力が切り替わるか | 機能表で有効レベルとクロックの矢印を読む。[74x245](09_registers/74x245/74x245.md) では転送方向の切替と出力の解放を区別する |
| 別の IC をつなげるか | 推奨動作条件で電源と温度をそろえ、電気特性の出力電圧と負荷電流を相手の入力条件と比較する。絶対最大定格は通常の動作を保証する範囲に使わない |
| 速度の値を比べたい | 時間条件のセットアップ・ホールド、伝搬遅延、測定回路の電源・負荷容量・波形の測定位置を一緒に読む。代表値と保証限界を区別する |
| 記載の製品に対応する部品を探したい | メーカー、末尾記号を含む発注型番、外形を照合する。[74x132](02_nand_and_gates/74x132/74x132.md)・[74x164](09_registers/74x164/74x164.md) は PDF 配布元の登録品が DTR、動作例が N |

[部品表の書き方](https://jlcpcb.com/help/article/bill-of-materials-for-pcb-assembly) · [JLCPCB の部品照合](https://jlcpcb.com/help/article/component-matching-guidelines-for-pcba-orders)。流通コードは登録品を確認する手掛かり。特性や端子の根拠はメーカー資料で確かめる。

## 端子図の読み方

各型番の「ピン配置と配線」で図を選ぶと拡大できる。切欠きを上にした上面図で、左上が 1 番。金色の英字は右の配線例と左の端子を結ぶ目印で、同じ英字の端子同士をつなぐ指示ではない。図の下の「端子名と配線例を文字で読む」を開けば番号を検索できる。

- [74x77](05_flipflops_latches/74x77/74x77.md) の例では、動作図と端子図で実型番と外形が違う。図ごとにメーカー、末尾記号、電源位置を照合する。
- [74x481](10_arithmetic/74x481/74x481.md) は内列と外列が交互に並ぶ QUIP の例。DIP 品もある。外形が異なる場合は番号を転用しない。
- [74x334](13_programmable_logic/74x334/74x334.md)・[74x336](13_programmable_logic/74x336/74x336.md) の IN\* は資料の表と図で記号の順序が違う。入力としての位置だけを示した。
- [74x819](09_registers/74x819/74x819.md) のように同じ資料に別品種の図が載ることもある。ページ内の品種名を見てから配線例と比べる。

端子図は DIP 711 件、QUIP 1 件。残り 31 型番は[未掲載の理由](../docs/design/pinout_pending.json)を記録した。外形の判定は 2026-12-15 の調査による。外形が不明でも原図に番号のある 7 件は、信号を探せるように番号索引を付けた。実配線への適用は保留している。

| 確認範囲 | 型番 |
|---|---|
| DIP 品の端子割当を調査中 | [74x694](07_data_selectors_mux_demux/74x694/74x694.md)・[74x695](07_data_selectors_mux_demux/74x695/74x695.md) |
| 資料中の番号のみ確認、外形未確定 | [74x216](12_memory_storage/74x216/74x216.md)・[74x311](05_flipflops_latches/74x311/74x311.md)・[74x312](12_memory_storage/74x312/74x312.md)・[74x313](12_memory_storage/74x313/74x313.md)・[74x316](12_memory_storage/74x316/74x316.md)・[74x388](09_registers/74x388/74x388.md)・[74x559](08_counters/74x559/74x559.md) |
| 外形と端子の照合待ち | [74x59](02_nand_and_gates/74x59/74x59.md)・[74x117](05_flipflops_latches/74x117/74x117.md)・[74x119](05_flipflops_latches/74x119/74x119.md)・[74x430](11_error_detection_correction/74x430/74x430.md)・[74x480](11_error_detection_correction/74x480/74x480.md)・[74x515](06_encoders_decoders/74x515/74x515.md)・[74x936](06_encoders_decoders/74x936/74x936.md)・[74x937](16_analog_mixed_signal/74x937/74x937.md) |
| 確認した外形は対象外 | [74x67](05_flipflops_latches/74x67/74x67.md)・[74x146](06_encoders_decoders/74x146/74x146.md)・[74x306](15_interfaces_links/74x306/74x306.md)・[74x556](10_arithmetic/74x556/74x556.md)・[74x705](10_arithmetic/74x705/74x705.md)・[74x887](10_arithmetic/74x887/74x887.md)・[74x889](10_arithmetic/74x889/74x889.md)・[74x891](14_system_controllers_timing/74x891/74x891.md)・[74x895](12_memory_storage/74x895/74x895.md)・[74x897](10_arithmetic/74x897/74x897.md)・[74x899](05_flipflops_latches/74x899/74x899.md)・[74x968](12_memory_storage/74x968/74x968.md)・[74x979](15_interfaces_links/74x979/74x979.md)・[74x1018](15_interfaces_links/74x1018/74x1018.md) |

## 掲載範囲とページの読み方

- 全743型番のうち、[動作図付きの607型番](index.md)は「動作例の照合」欄に対象、版、目視した範囲と日付がある。使用例の「資料を開く」から該当箇所へ移れる。
- 「見出し候補」は2026-12-15に PDF の文字層と目次を検索した案内。古いスキャンには文字の読み違いがあり、同じ冊子内でも系列ごとに表が分かれる。表題、品種欄、試験条件は原本で確認する。別資料の条件は動作図の照合範囲に含めない。
- リンク先の頁は PDF の先頭から数える。移動しない閲覧ソフトでは表示した頁を入力する。メーカーの改訂で頁が移動した場合は文書番号、版、印刷頁を手掛かりに探す。
- 「構造解説」は信号がどう伝わるかをたどる入口。分類とディレクトリ名は従来の図鑑リンクを保つため維持している。機能は各ページの実型番と出典で確認する。

## 個別仕様の確認が残る4型番

| 型番 | 分かっている範囲 | 未確認の点 |
|---|---|---|
| [74x59](02_nand_and_gates/74x59/74x59.md) | Sprague の型番と D.A.T.A. の 2 版の対照 | 直接置換、入力の組合せ |
| [74x117](05_flipflops_latches/74x117/74x117.md) | Motorola の選択ガイドと互換表の図 198 | J・K 入力の極性とクロック条件 |
| [74x119](05_flipflops_latches/74x119/74x119.md) | D.A.T.A.・Towers・Hoebeek における図の相違 | 回路数、セットとリセットの優先順位 |
| [74x515](06_encoders_decoders/74x515/74x515.md) | 74HCT515 の二次資料と参考書の書誌 | 原典、許可条件の設定と初期状態 |

## 機能と掲載箇所を確認した132型番

実型番を選ぶと、資料を読むときの要点と確認範囲を開ける。表の掲載は、配線や電気特性の照合完了を意味しない。選択表の3型番には個別仕様の確認が残る。

| 型番 | 照合した品種 | 資料 | 掲載箇所 |
|---|---|---|---|
| [74x67](05_flipflops_latches/74x67/74x67.md) | BL74L67Y | TI NASA 収録 Report 03-72-27、図21（1972） | [PDF 51 頁](https://ntrs.nasa.gov/api/citations/19720020596/downloads/19720020596.pdf#page=51) |
| [74x79](05_flipflops_latches/74x79/74x79.md) | MC7479 | Motorola 1971 Motorola TTL Integrated Circuits Data Book | [PDF 388 頁](https://archive.org/download/bitsavers_motoroladaTTLIntegratedCircuitsDataBook_38442857/1971_Motorola_TTL_Integrated_Circuits_Data_Book.pdf#page=388) |
| [74x115](05_flipflops_latches/74x115/74x115.md) | TL74115N | Telefunken TL74111N / TL74115N（版記号未確認） | [PDF 1 頁](https://web.archive.org/web/20180727181024id_/http://www.fecegypt.com/uploads/dataSheet/1481104190_tl74115n.pdf#page=1) |
| [74x118](05_flipflops_latches/74x118/74x118.md) | ITT74118 | ITT 1974 ITT Semiconductor Product Catalog | [PDF 162 頁](https://archive.org/download/bitsavers_ittdataBootorProductCatalog_54440015/1974_ITT_Semiconductor_Product_Catalog.pdf#page=162) |
| [74x146](06_encoders_decoders/74x146/74x146.md) | MCE74H146 | Motorola 1971 Motorola TTL Integrated Circuits Data Book | [PDF 79 頁](https://archive.org/download/bitsavers_motoroladaTTLIntegratedCircuitsDataBook_38442857/1971_Motorola_TTL_Integrated_Circuits_Data_Book.pdf#page=79) |
| [74x202](12_memory_storage/74x202/74x202.md) | SN74LS202 | TI The TTL Data Book 第2版 §5（1976） | [PDF 52 頁](https://archive.org/download/bitsavers_tidataBook2ed05_2617547/05.pdf#page=52) |
| [74x206](12_memory_storage/74x206/74x206.md) | DM74S206 | National 1976 National TTL Databook | [PDF 303 頁](https://archive.org/download/bitsavers_nationaldaTTLDatabook_42712617/1976_National_TTL_Databook.pdf#page=303) |
| [74x207](12_memory_storage/74x207/74x207.md) | SN74LS207 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 206 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=206) |
| [74x208](12_memory_storage/74x208/74x208.md) | SN74LS208 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 206 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=206) |
| [74x211](05_flipflops_latches/74x211/74x211.md) | 74F211 | Fairchild 1985 Fairchild FAST Data Book | [PDF 183 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=183) |
| [74x212](12_memory_storage/74x212/74x212.md) | 74F212 | Fairchild 1985 Fairchild FAST Data Book | [PDF 187 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=187) |
| [74x213](12_memory_storage/74x213/74x213.md) | 74F213 | Fairchild 1985 Fairchild FAST Data Book | [PDF 191 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=191) |
| [74x214](12_memory_storage/74x214/74x214.md) | SN74LS214 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 200 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=200) |
| [74x215](12_memory_storage/74x215/74x215.md) | SN74LS215 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 200 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=200) |
| [74x216](12_memory_storage/74x216/74x216.md) | SN74LS216 | TI LS216–218 / LS316–318 製品予告（抜粋、版記号未確認） | [PDF 2 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-112/DSAP0044696.pdf#page=2) |
| [74x217](12_memory_storage/74x217/74x217.md) | SN74ALS217 | TI 1983 TI ALS AL Logic Circuits Data Book | [PDF 174 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=174) |
| [74x218](12_memory_storage/74x218/74x218.md) | SN74ALS218 | TI 1983 TI ALS AL Logic Circuits Data Book | [PDF 174 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=174) |
| [74x234](12_memory_storage/74x234/74x234.md) | SN74ALS234 | TI 1996 High-Performance FIFO Memories Databook | [PDF 64 頁](https://archive.org/download/bitsavers_tidataBookeFIFOMemoriesDatabook_63352841/1996_High-Performance_FIFO_Memories_Databook.pdf#page=64) |
| [74x235](12_memory_storage/74x235/74x235.md) | SN74ALS235 | TI 1996 High-Performance FIFO Memories Databook | [PDF 110 頁](https://archive.org/download/bitsavers_tidataBookeFIFOMemoriesDatabook_63352841/1996_High-Performance_FIFO_Memories_Databook.pdf#page=110) |
| [74x236](12_memory_storage/74x236/74x236.md) | SN74ALS236 | TI SDAS107C（1998-04） | [PDF 1 頁](https://media.digikey.com/pdf/data%20sheets/texas%20instruments%20pdfs/sn74als236n.pdf#page=1) |
| [74x239](06_encoders_decoders/74x239/74x239.md) | SN74HC239 | TI 1984 High-speed CMOS Logic Data Book | [PDF 243 頁](https://archive.org/download/bitsavers_tidataBookogicDataBook_23574286/1984_High-speed_CMOS_Logic_Data_Book.pdf#page=243) |
| [74x255](06_encoders_decoders/74x255/74x255.md) | 74LS255J | Raytheon 1977 Raytheon Digital Low-Power Schottky | [PDF 183 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/raytheon/1977_Raytheon_Digital_Low-Power_Schottky.pdf#page=183) |
| [74x262](12_memory_storage/74x262/74x262.md) | SN74S262N | TI SN74S262N 文字発生器（抜粋、版記号未確認） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-112/DSAP0044628.pdf#page=1) |
| [74x303](01_buffers_inverters/74x303/74x303.md) | SN74AS303 | TI Advanced Logic and Bus Interface Logic（1991） | [PDF 516 頁](https://archive.org/download/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR.pdf#page=516) |
| [74x304](01_buffers_inverters/74x304/74x304.md) | SN74AS304 | TI Advanced Logic and Bus Interface Logic（1991） | [PDF 519 頁](https://archive.org/download/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR.pdf#page=519) |
| [74x305](01_buffers_inverters/74x305/74x305.md) | SN74AS305 | TI Advanced Logic and Bus Interface Logic（1991） | [PDF 522 頁](https://archive.org/download/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR.pdf#page=522) |
| [74x306](15_interfaces_links/74x306/74x306.md) | SN74GTLPH306 | TI SCES284E（2005-04） | [PDF 1 頁](https://www.ti.com/lit/gpn/SN74GTLPH306#page=1) |
| [74x311](05_flipflops_latches/74x311/74x311.md) | 74F311 | Fairchild 1981 Fairchild FAST Data Book | [PDF 304 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=304) |
| [74x312](12_memory_storage/74x312/74x312.md) | 74F312 | Fairchild 1981 Fairchild FAST Data Book | [PDF 305 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=305) |
| [74x313](12_memory_storage/74x313/74x313.md) | 74F313 | Fairchild 1981 Fairchild FAST Data Book | [PDF 305 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=305) |
| [74x316](12_memory_storage/74x316/74x316.md) | SN74LS316 | TI LS216–218 / LS316–318 製品予告（抜粋、版記号未確認） | [PDF 2 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-112/DSAP0044696.pdf#page=2) |
| [74x317](12_memory_storage/74x317/74x317.md) | SN74ALS317 | TI 1983 TI ALS AL Logic Circuits Data Book | [PDF 223 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=223) |
| [74x318](12_memory_storage/74x318/74x318.md) | SN74ALS318 | TI 1983 TI ALS AL Logic Circuits Data Book | [PDF 223 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=223) |
| [74x324](16_analog_mixed_signal/74x324/74x324.md) | SN74LS324 | TI The TTL Data Book 第2版 §7（1976） | [PDF 444 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=444) |
| [74x325](16_analog_mixed_signal/74x325/74x325.md) | SN74LS325 | TI The TTL Data Book 第2版 §7（1976） | [PDF 444 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=444) |
| [74x326](16_analog_mixed_signal/74x326/74x326.md) | SN74LS326 | TI The TTL Data Book 第2版 §7（1976） | [PDF 444 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=444) |
| [74x327](16_analog_mixed_signal/74x327/74x327.md) | SN74LS327 | TI The TTL Data Book 第2版 §7（1976） | [PDF 444 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=444) |
| [74x334](13_programmable_logic/74x334/74x334.md) | SN74LS334 | TI LS333–336（抜粋、版記号未確認） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-111/DSAP0036733.pdf#page=1) |
| [74x336](13_programmable_logic/74x336/74x336.md) | SN74LS336 | TI LS333–336（抜粋、版記号未確認） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-111/DSAP0036733.pdf#page=1) |
| [74x337](01_buffers_inverters/74x337/74x337.md) | SN74ABT337 | TI Advanced Logic and Bus Interface Logic（1991） | [PDF 486 頁](https://archive.org/download/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR.pdf#page=486) |
| [74x361](12_memory_storage/74x361/74x361.md) | SN74LS361 | TI TIB0203（1978-11） | [PDF 25 頁](https://archive.computerhistory.org/resources/access/text/2023/12/102776540-05-01-acc.pdf#page=25) |
| [74x362](14_system_controllers_timing/74x362/74x362.md) | SN74LS362 | TI The TTL Data Book 第2版 §7（1976） | [PDF 459 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=459) |
| [74x363](05_flipflops_latches/74x363/74x363.md) | SN74LS363 | TI The TTL Data Book 第2版 §7（1976） | [PDF 466 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=466) |
| [74x364](09_registers/74x364/74x364.md) | SN74LS364 | TI The TTL Data Book 第2版 §7（1976） | [PDF 466 頁](https://archive.org/download/bitsavers_tidataBook2ed07_23301973/07.pdf#page=466) |
| [74x383](09_registers/74x383/74x383.md) | SN74S383 | MMI Bipolar LSI Databook（1984） | [PDF 434 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=434) |
| [74x388](09_registers/74x388/74x388.md) | Am74S388 | AMD Am54S/74S388（抜粋、版記号未確認） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/scans/Scans-000/Scans-0017104.pdf#page=1) |
| [74x405](06_encoders_decoders/74x405/74x405.md) | UCY74S405N | UNITRA CEMI UCY 74S405N（CE 71、版記号未確認） | [PDF 1 頁](https://web.archive.org/web/20180831035337id_/http://pdf.datasheetcatalog.com/datasheet/CEMI/mXyztyxt.pdf#page=1) |
| [74x409](12_memory_storage/74x409/74x409.md) | SN74S409 | MMI Bipolar LSI Databook（1984） | [PDF 292 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=292) |
| [74x411](12_memory_storage/74x411/74x411.md) | 74F411 | Fairchild 1985 Fairchild FAST Data Book | [PDF 358 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=358) |
| [74x413](12_memory_storage/74x413/74x413.md) | 74F413 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 418 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=418) |
| [74x414](14_system_controllers_timing/74x414/74x414.md) | UCY74S414N | UNITRA CEMI UCY 74S414N（CE 73、版記号未確認） | [PDF 2 頁](https://web.archive.org/web/20180831035405id_/http://pdf.datasheetcatalog.com/datasheet/CEMI/mXyztyxr.pdf#page=2) |
| [74x417](08_counters/74x417/74x417.md) | MC74417P | Motorola Phase-Locked Loop Systems Data Book · 第 2 版 1973-08 | [PDF 86 頁](https://www.bitsavers.org/components/motorola/_dataBooks/Motorola_Phase-Locked_Loop_Systems_Data_Book_2ed_Aug73.pdf#page=86) |
| [74x429](12_memory_storage/74x429/74x429.md) | N74LS429N | Signetics 74LS429（1987-12、予備仕様） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-111/DSAP0037196.pdf#page=1) |
| [74x430](11_error_detection_correction/74x430/74x430.md) | 74F430 | Fairchild 1981 Fairchild FAST Data Book | [PDF 310 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=310) |
| [74x469](14_system_controllers_timing/74x469/74x469.md) | SN74LS469 | MMI Bipolar LSI Databook（1984） | [PDF 193 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=193) |
| [74x476](12_memory_storage/74x476/74x476.md) | SN74S476 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 179 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=179) |
| [74x477](12_memory_storage/74x477/74x477.md) | SN74S477 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 179 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=179) |
| [74x478](12_memory_storage/74x478/74x478.md) | SN74S478 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 179 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=179) |
| [74x479](12_memory_storage/74x479/74x479.md) | SN74S479 | TI 1977 TI Bipolar Microcomputer Components Data Book | [PDF 179 頁](https://archive.org/download/bitsavers_tidataBookcomputerComponentsDataBook_16851665/1977_TI_Bipolar_Microcomputer_Components_Data_Book.pdf#page=179) |
| [74x480](11_error_detection_correction/74x480/74x480.md) | SN74S480 | MMI 1985 MMI LSI Databook 6ed | [PDF 729 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=729) |
| [74x500](16_analog_mixed_signal/74x500/74x500.md) | 74F500 | Fairchild 1985 Fairchild FAST Data Book | [PDF 410 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=410) |
| [74x502](09_registers/74x502/74x502.md) | 74LS502 | Fairchild 1978 Fairchild TTL Data Book | [PDF 499 頁](https://archive.org/download/bitsavers_fairchilddldTTLDataBook_39509923/1978_Fairchild_TTL_Data_Book.pdf#page=499) |
| [74x503](09_registers/74x503/74x503.md) | 74LS503 | Fairchild 1978 Fairchild TTL Data Book | [PDF 503 頁](https://archive.org/download/bitsavers_fairchilddldTTLDataBook_39509923/1978_Fairchild_TTL_Data_Book.pdf#page=503) |
| [74x504](09_registers/74x504/74x504.md) | 74LS504 | Fairchild 1978 Fairchild TTL Data Book | [PDF 506 頁](https://archive.org/download/bitsavers_fairchilddldTTLDataBook_39509923/1978_Fairchild_TTL_Data_Book.pdf#page=506) |
| [74x505](16_analog_mixed_signal/74x505/74x505.md) | 74F505 | Fairchild 1985 Fairchild FAST Data Book | [PDF 414 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=414) |
| [74x516](08_counters/74x516/74x516.md) | SN74S516 | MMI Bipolar LSI Databook（1984） | [PDF 366 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=366) |
| [74x524](09_registers/74x524/74x524.md) | 74F524 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 451 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=451) |
| [74x537](06_encoders_decoders/74x537/74x537.md) | MC74F537 | Motorola 1992 Motorola FAST and LS TTL Data | [PDF 249 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1992_Motorola_FAST_and_LS_TTL_Data.pdf#page=249) |
| [74x538](06_encoders_decoders/74x538/74x538.md) | SN74ALS538 | TI 1984 The TTL Data Book Vol 3 | [PDF 390 頁](https://archive.org/download/bitsavers_tidataBookVol3_25840031/1984_The_TTL_Data_Book_Vol_3.pdf#page=390) |
| [74x546](09_registers/74x546/74x546.md) | SN74LS546 | MMI 1985 MMI LSI Databook 6ed | [PDF 591 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=591) |
| [74x547](05_flipflops_latches/74x547/74x547.md) | SN74LS547 | MMI 1985 MMI LSI Databook 6ed | [PDF 591 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=591) |
| [74x548](09_registers/74x548/74x548.md) | SN74LS548 | MMI 1985 MMI LSI Databook 6ed | [PDF 639 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=639) |
| [74x549](05_flipflops_latches/74x549/74x549.md) | SN74LS549 | MMI 1985 MMI LSI Databook 6ed | [PDF 639 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=639) |
| [74x556](10_arithmetic/74x556/74x556.md) | 74S556 | MMI 1986 MMI LSI Handbook 7ed | [PDF 569 頁](https://archive.org/download/bitsavers_mmidataBook7ed_126879625/1986_MMI_LSI_Handbook_7ed.pdf#page=569) |
| [74x557](10_arithmetic/74x557/74x557.md) | SN74S557 | MMI Bipolar LSI Databook（1984） | [PDF 382 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=382) |
| [74x558](10_arithmetic/74x558/74x558.md) | SN74S558 | MMI Bipolar LSI Databook（1984） | [PDF 382 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=382) |
| [74x559](08_counters/74x559/74x559.md) | 74F559 | Fairchild 1981 Fairchild FAST Data Book | [PDF 313 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1981_Fairchild_FAST_Data_Book.pdf#page=313) |
| [74x566](09_registers/74x566/74x566.md) | SN74LS566 | MMI 1985 MMI LSI Databook 6ed | [PDF 591 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=591) |
| [74x567](05_flipflops_latches/74x567/74x567.md) | SN74LS567 | MMI 1985 MMI LSI Databook 6ed | [PDF 591 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=591) |
| [74x582](10_arithmetic/74x582/74x582.md) | 74F582 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 552 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=552) |
| [74x583](10_arithmetic/74x583/74x583.md) | 74F583 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 556 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=556) |
| [74x658](09_registers/74x658/74x658.md) | SN74HC658 | TI 1984 High-speed CMOS Logic Data Book | [PDF 397 頁](https://archive.org/download/bitsavers_tidataBookogicDataBook_23574286/1984_High-speed_CMOS_Logic_Data_Book.pdf#page=397) |
| [74x659](09_registers/74x659/74x659.md) | SN74HC659 | TI 1984 High-speed CMOS Logic Data Book | [PDF 397 頁](https://archive.org/download/bitsavers_tidataBookogicDataBook_23574286/1984_High-speed_CMOS_Logic_Data_Book.pdf#page=397) |
| [74x664](09_registers/74x664/74x664.md) | SN74HC664 | TI 1984 High-speed CMOS Logic Data Book | [PDF 411 頁](https://archive.org/download/bitsavers_tidataBookogicDataBook_23574286/1984_High-speed_CMOS_Logic_Data_Book.pdf#page=411) |
| [74x665](09_registers/74x665/74x665.md) | SN74HC665 | TI 1984 High-speed CMOS Logic Data Book | [PDF 411 頁](https://archive.org/download/bitsavers_tidataBookogicDataBook_23574286/1984_High-speed_CMOS_Logic_Data_Book.pdf#page=411) |
| [74x694](07_data_selectors_mux_demux/74x694/74x694.md) | SN74ALS694 | Motorola IC Master 1984 Vol. 1 掲載 ALS TTL 選択表（選択表） | [PDF 621 頁](https://archive.org/download/bitsavers_icMaster19_159569496/1984_IC_Master_Volume_1.pdf#page=621) |
| [74x695](07_data_selectors_mux_demux/74x695/74x695.md) | SN74ALS695 | Motorola IC Master 1984 Vol. 1 掲載 ALS TTL 選択表（選択表） | [PDF 621 頁](https://archive.org/download/bitsavers_icMaster19_159569496/1984_IC_Master_Volume_1.pdf#page=621) |
| [74x700](12_memory_storage/74x700/74x700.md) | SN74S700 | MMI Bipolar LSI Databook（1984） | [PDF 316 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=316) |
| [74x701](09_registers/74x701/74x701.md) | 74F701 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 617 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=617) |
| [74x702](09_registers/74x702/74x702.md) | 74F702 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 619 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=619) |
| [74x707](15_interfaces_links/74x707/74x707.md) | 74F707 | National 1988 National FAST Databook | [PDF 623 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/national/_dataBooks/1988_National_FAST_Databook.pdf#page=623) |
| [74x710](15_interfaces_links/74x710/74x710.md) | 74F710 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 623 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=623) |
| [74x715](12_memory_storage/74x715/74x715.md) | 74ACT715 | Fairchild DS010137（1998-12） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-303/53948.pdf#page=1) |
| [74x716](12_memory_storage/74x716/74x716.md) | SN74LS716 | Motorola 1983 Motorola Schottky TTL Data | [PDF 399 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1983_Motorola_Schottky_TTL_Data.pdf#page=399) |
| [74x718](12_memory_storage/74x718/74x718.md) | SN74LS718 | Motorola 1983 Motorola Schottky TTL Data | [PDF 399 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1983_Motorola_Schottky_TTL_Data.pdf#page=399) |
| [74x724](16_analog_mixed_signal/74x724/74x724.md) | SN74LS724 | Motorola 1983 Motorola Schottky TTL Data | [PDF 410 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1983_Motorola_Schottky_TTL_Data.pdf#page=410) |
| [74x730](12_memory_storage/74x730/74x730.md) | SN74S730 | MMI Bipolar LSI Databook（1984） | [PDF 316 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=316) |
| [74x731](12_memory_storage/74x731/74x731.md) | SN74S731 | MMI Bipolar LSI Databook（1984） | [PDF 316 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=316) |
| [74x732](07_data_selectors_mux_demux/74x732/74x732.md) | 74F732 | Signetics 1987 FAST Data Manual | [PDF 791 頁](https://archive.org/download/bitsavers_signeticsdaManual_57966640/1987_FAST_Data_Manual.pdf#page=791) |
| [74x733](07_data_selectors_mux_demux/74x733/74x733.md) | 74F733 | Signetics 1987 FAST Data Manual | [PDF 791 頁](https://archive.org/download/bitsavers_signeticsdaManual_57966640/1987_FAST_Data_Manual.pdf#page=791) |
| [74x734](12_memory_storage/74x734/74x734.md) | SN74S734 | MMI Bipolar LSI Databook（1984） | [PDF 316 頁](https://archive.org/download/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR/MonolithicMemories-MMI-BipolarLSI1984DatabookOCR.pdf#page=316) |
| [74x740](01_buffers_inverters/74x740/74x740.md) | SN74S740 | TI DLS 12711（1979-08） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/scans/Scans-056/DSAIH000137088.pdf#page=1) |
| [74x764](12_memory_storage/74x764/74x764.md) | 74F764 | Signetics 1987 FAST Data Manual | [PDF 796 頁](https://archive.org/download/bitsavers_signeticsdaManual_57966640/1987_FAST_Data_Manual.pdf#page=796) |
| [74x765](05_flipflops_latches/74x765/74x765.md) | 74F765 | Signetics 1987 FAST Data Manual | [PDF 796 頁](https://archive.org/download/bitsavers_signeticsdaManual_57966640/1987_FAST_Data_Manual.pdf#page=796) |
| [74x783](07_data_selectors_mux_demux/74x783/74x783.md) | SN74LS783 | Motorola 1983 Motorola Schottky TTL Data | [PDF 413 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1983_Motorola_Schottky_TTL_Data.pdf#page=413) |
| [74x784](10_arithmetic/74x784/74x784.md) | 74F784 | Fairchild 1985 Fairchild FAST Data Book | [PDF 585 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/fairchild/_dataBooks/1985_Fairchild_FAST_Data_Book.pdf#page=585) |
| [74x785](07_data_selectors_mux_demux/74x785/74x785.md) | SN74LS785 | Motorola ADI-595R2（1984） | [PDF 1 頁](https://maltedmedia.com/6809/Sheets/Data/MC6883.pdf#page=1) |
| [74x790](11_error_detection_correction/74x790/74x790.md) | MC74F2960（旧称 SN74ALS790） | Motorola 1983 Motorola Schottky TTL Data | [PDF 631 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1983_Motorola_Schottky_TTL_Data.pdf#page=631) |
| [74x793](05_flipflops_latches/74x793/74x793.md) | SN74LS793 | MMI 1985 MMI LSI Databook 6ed | [PDF 651 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=651) |
| [74x794](09_registers/74x794/74x794.md) | SN74LS794 | MMI 1985 MMI LSI Databook 6ed | [PDF 651 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/mmi/_dataBooks/1985_MMI_LSI_Databook_6ed.pdf#page=651) |
| [74x800](01_buffers_inverters/74x800/74x800.md) | SN74AS800 | TI 1984 The TTL Data Book Vol 3 | [PDF 538 頁](https://archive.org/download/bitsavers_tidataBookVol3_25840031/1984_The_TTL_Data_Book_Vol_3.pdf#page=538) |
| [74x802](01_buffers_inverters/74x802/74x802.md) | SN74AS802 | TI 1984 The TTL Data Book Vol 3 | [PDF 542 頁](https://archive.org/download/bitsavers_tidataBookVol3_25840031/1984_The_TTL_Data_Book_Vol_3.pdf#page=542) |
| [74x819](09_registers/74x819/74x819.md) | SN74ALS819JT | TI SDAS105A · 1986-10 | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-19/DSA-376773.pdf#page=1) |
| [74x827](01_buffers_inverters/74x827/74x827.md) | MC74F827 | Motorola 1992 Motorola FAST and LS TTL Data | [PDF 305 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1992_Motorola_FAST_and_LS_TTL_Data.pdf#page=305) |
| [74x828](01_buffers_inverters/74x828/74x828.md) | MC74F828 | Motorola 1992 Motorola FAST and LS TTL Data | [PDF 305 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/motorola/_dataBooks/1992_Motorola_FAST_and_LS_TTL_Data.pdf#page=305) |
| [74x833](09_registers/74x833/74x833.md) | SN74ABT833 | TI SCBS195C（1997-01） | [PDF 1 頁](https://www.ti.com/lit/gpn/sn74abt833#page=1) |
| [74x834](09_registers/74x834/74x834.md) | IDT74FCT834A/B | IDT 1989 IDT High Performance CMOS Data Book | [PDF 1073 頁](https://archive.org/download/bitsavers_idtdataBoomanceCMOSDataBook_66222191/1989_IDT_High_Performance_CMOS_Data_Book.pdf#page=1073) |
| [74x853](05_flipflops_latches/74x853/74x853.md) | SN74ABT853 | TI SCBS198G（2010-10） | [PDF 1 頁](https://www.ti.com/lit/gpn/sn74abt853#page=1) |
| [74x854](05_flipflops_latches/74x854/74x854.md) | IDT74FCT854A/B | IDT 1989 IDT High Performance CMOS Data Book | [PDF 1073 頁](https://archive.org/download/bitsavers_idtdataBoomanceCMOSDataBook_66222191/1989_IDT_High_Performance_CMOS_Data_Book.pdf#page=1073) |
| [74x861](09_registers/74x861/74x861.md) | SN74ABT861 | TI 1993 TI ABT Data Book | [PDF 264 頁](https://archive.org/download/bitsavers_tidataBook_80793740/1993_TI_ABT_Data_Book.pdf#page=264) |
| [74x862](09_registers/74x862/74x862.md) | SN74ABT862 | TI 1993 TI ABT Data Book | [PDF 270 頁](https://archive.org/download/bitsavers_tidataBook_80793740/1993_TI_ABT_Data_Book.pdf#page=270) |
| [74x863](09_registers/74x863/74x863.md) | SN74ABT863 | TI 1993 TI ABT Data Book | [PDF 274 頁](https://archive.org/download/bitsavers_tidataBook_80793740/1993_TI_ABT_Data_Book.pdf#page=274) |
| [74x864](09_registers/74x864/74x864.md) | 74F864 | Signetics 1987 FAST Data Manual | [PDF 869 頁](https://archive.org/download/bitsavers_signeticsdaManual_57966640/1987_FAST_Data_Manual.pdf#page=869) |
| [74x889](10_arithmetic/74x889/74x889.md) | SN74AS889 | TI 1983 TI ALS AL Logic Circuits Data Book | [PDF 642 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=642) |
| [74x891](14_system_controllers_timing/74x891/74x891.md) | SN74AS891 | TI 1983 TI ALS AL Logic Circuits Data Book | [PDF 687 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/ti/_dataBooks/1983_TI_ALS_AL_Logic_Circuits_Data_Book.pdf#page=687) |
| [74x899](05_flipflops_latches/74x899/74x899.md) | 74AC899 | National 1990 National FACT Databook | [PDF 433 頁](https://archive.org/download/bitsavers_nationaldaFACTDatabook_39311242/1990_National_FACT_Databook.pdf#page=433) |
| [74x933](16_analog_mixed_signal/74x933/74x933.md) | MM74C933 | National CMOS Databook（1981） | [PDF 195 頁](https://archive.org/download/NationalSemiconductor-CMOSDatabook1981/NationalSemiconductor-CMOSDatabook1981.pdf#page=195) |
| [74x936](06_encoders_decoders/74x936/74x936.md) | MM74C936 | National 1977 National CMOS Databook | [PDF 173 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/national/_dataBooks/1977_National_CMOS_Databook.pdf#page=173) |
| [74x937](16_analog_mixed_signal/74x937/74x937.md) | MM74C937 | National 1977 National CMOS Databook | [PDF 173 頁](https://ftpmirror.your.org/pub/misc/bitsavers/components/national/_dataBooks/1977_National_CMOS_Databook.pdf#page=173) |
| [74x978](05_flipflops_latches/74x978/74x978.md) | 74F978 | National National Semiconductor 1988 FAST Advanced Schottky Databook | [PDF 669 頁](https://archive.org/download/NationalSemiconductor1988FASTAdvancedSchottkyDatabook/National%20Semiconductor%201988%20FAST%20Advanced%20Schottky%20Databook.pdf#page=669) |
| [74x979](15_interfaces_links/74x979/74x979.md) | SN74BCT979 | TI Advanced Logic and Bus Interface Logic（1991） | [PDF 448 頁](https://archive.org/download/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR/TexasInstruments-TI-Data-AdvancedLogicandBusInterfaceLogic1991OCR.pdf#page=448) |
| [74x1018](15_interfaces_links/74x1018/74x1018.md) | SN74F1018 | TI SDFS094（1993-12） | [PDF 1 頁](https://datasheet.datasheetarchive.com/originals/distributors/Datasheets-36/DSA-706945.pdf#page=1) |
