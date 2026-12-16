# 7400系のDIP供給状況とレア度の再査定

2026-12-16 JST。743系列を再計数し、対象547系列のうち21件を変更、34件を根拠に基づいて維持、492件を保留した。固定196件に変更はない。汎用番号の分類であり、全メーカーについての生産終了宣言ではない。

| 組 | 変更前 | 変更後 |
|---|---|---|
| Normal / Normal+ | 51 / 68 | 66 / 53 |
| Rare / Abolition(R+) | 190 / 21 | 189 / 22 |
| SuperRare / Maniac(SR+) | 94 / 123 | 95 / 122 |

## 変更した系列

メーカーの注文表で完全型番ごとに状態・外形を照合。終了品は複数メーカーの通知を突き合わせた。表の参照日は全行2026-12-16。TIの注文表は製品の付録更新で頁が動くため注文型番を併記する。

| 番号 | 変更前 → 変更後 | 主な根拠と対象外形 |
|---|---|---|
| 74x07 | Abolition(R+) → Rare | TI [SN74LS07N](https://www.ti.com/lit/ds/symlink/sn74ls07.pdf#page=12)、PDIP-14 (N)、Active |
| 74x16 | Normal+ → Normal | TI [SN7416N](https://www.ti.com/lit/ds/symlink/sn7416.pdf#page=5)、PDIP-14 (N)、Active |
| 74x17 | Normal+ → Normal | TI [SN7417N](https://www.ti.com/lit/ds/symlink/sn7417.pdf#page=13)、PDIP-14 (N)、Active |
| 74x19 | Normal+ → Normal | TI [SN74LS19AN](https://www.ti.com/lit/ds/symlink/sn74ls19a.pdf#page=5)、PDIP-14 (N)、Active |
| 74x26 | Normal+ → Normal | TI [SN74LS26N](https://www.ti.com/lit/ds/symlink/sn74ls26.pdf#page=5)、PDIP-14 (N)、Active |
| 74x47 | Normal+ → Normal | TI [SN7447AN](https://www.ti.com/lit/ds/symlink/sn7447a.pdf#page=14)、PDIP-16 (N)、Active |
| 74x90 | Normal+ → Normal | TI [SN74LS90N.A](https://www.ti.com/lit/ds/symlink/sn74ls90.pdf#page=13)、PDIP-14 (N)、Active |
| 74x97 | Maniac(SR+) → SuperRare | TI [SN7497N](https://www.ti.com/lit/ds/symlink/sn7497.pdf#page=8)、PDIP-16 (N)、Active |
| 74x136 | Normal+ → Normal | TI [SN74LS136N](https://www.ti.com/lit/ds/symlink/sn74ls136.pdf#page=4)、PDIP-14 (N)、Active |
| 74x145 | Normal+ → Normal | TI [SN74145N](https://www.ti.com/lit/ds/symlink/sn74145.pdf#page=4)、PDIP-16 (N)、Active |
| 74x156 | Normal+ → Normal | TI [SN74LS156N](https://www.ti.com/lit/ds/symlink/sn74ls156.pdf#page=9)、PDIP-16 (N)、Active |
| 74x247 | Normal+ → Normal | TI [SN74LS247N](https://www.ti.com/lit/ds/symlink/sn74ls247.pdf#page=10)、PDIP-16 (N)、Active |
| 74x294 | Maniac(SR+) → SuperRare | TI [SN74LS294N](https://www.ti.com/lit/ds/symlink/sn74ls294.pdf#page=16)、PDIP-16 (N)、Active |
| 74x563 | Normal+ → Normal | TI [CD74HC563E](https://www.ti.com/lit/ds/symlink/cd74hc563.pdf#page=9)、PDIP-20 (N)、Active |
| 74x598 | Normal+ → Normal | TI [SN74LS598N](https://www.ti.com/lit/ds/symlink/sn74ls597.pdf#page=9)、PDIP-20 (N)、Active |
| 74x646 | Rare → Abolition(R+) | TI [SN74AS646NT](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/26/PCN20150406000.pdf#page=6)、PDIP、PCN 20150406000 |
| 74x648 | Rare → Abolition(R+) | TI [SN74AS648NT](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/26/PCN20150406000.pdf#page=6)、PDIP、PCN 20150406000 |
| 74x652 | SuperRare → Maniac(SR+) | TI [CD74HC652EN](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/26/PCN20150406000.pdf#page=3)、PDIP-24、PCN 20150406000 |
| 74x804 | Normal+ → Normal | TI [SN74AS804BN](https://www.ti.com/lit/ds/symlink/sn74as804b.pdf#page=6)、PDIP-20 (N)、Active |
| 74x808 | Normal+ → Normal | TI [SN74AS808BN](https://www.ti.com/lit/ds/symlink/sn74as808b.pdf#page=5)、PDIP-20 (N)、Active |
| 74x832 | Normal+ → Normal | TI [SN74AS832BN](https://www.ti.com/lit/ds/symlink/sn74as832b.pdf#page=6)、PDIP-20 (N)、Active |

74x646・652はTIの通知に加え、[onsemi PD20029](https://tech.ebv.com/PCN/20029_1366986297.pdf#page=5)のMC74ACT646NG・MC74ACT652NGを照合した。74x648は[Philips DN-40](https://b-kainka.de/Daten/CMOS/dn40exha.pdf#page=7)に74HC648Nもある。TI PCN 20150406000の最終受注は2015-10-08、最終出荷は2016-10-08。表面実装品の継続はDIPの継続に含めていない。

## 保留と例外

- 492件の内訳は対象DIPの現廃未確認352、混在93、個別廃止に限られるもの28、同一注文型番で店頭表示と現行表示が異なるもの16、最終購入3。未確認のうち228件は索引・既存資料の照合にとどまる。非掲載から廃止を推定しない。
- 74x622は販売店による特定品の廃止表記のみでRareを保留。74x441も在庫の別日・他店確認が足りずSR+のまま。74x674は[TIのDIP終了](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/26/PCN20150406000.pdf#page=6)と[SOICの継続](https://www.ti.com/product/SN74LS674/part-details/SN74LS674DW)を区別しSR+を維持した。
- 24個案は未採用。同一メーカー・同一注文型番で2店の表示合計が24個以上だった5系列はすべて既にSR。表示数だけでは在庫元の独立性や実在庫は確定しない。
- Commonsの74x4067は一部DIPに終了通知がある。上位固定にも現行品がある。いずれも分類を維持し、該当注文型番は例外表で区別した。

## 変更と検証

マスター・分類別JSON・既存の型番ページのレア度を32ファイルで同期した（追加63行・削除63行）。JSONの構文・順序・一意性、全743件の分類と表示、組外変更ゼロ、変更箇所以外のバイト一致を確認。購入予定の移管なし。真贋・所持・注文・監視設定は変更していない。

`npm --prefix tools/ledger run check` で入手・注文の整合、`git diff --check` で空白を検査。4000系との互換27組は独立した4000系作業コピーの `scripts/check_overview.py --crossref` で一致した。調査明細、例外、差分案はGit管理外に置いた。

## 残課題

混在・最終購入の期限と保留品のメーカー通知、数量表示の別日確認。個別包装の端子ピッチ・実在庫・真贋・動作の保証は行っていない。外部の監視や公開カタログの取込状態は別に確認する。
