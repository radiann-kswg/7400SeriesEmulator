# 概要の図

[7400SeriesCollection の図の約束](https://github.com/radiann-kswg/7400SeriesCollection/tree/3c64dec1a7849b90c4a387cf1fd92d432b0fc0c4/docs/design/images) に合わせ、基板の緑に白の文字、データに金、制御に水色を使っています。幅 1,128 px の 2 倍で書き出します。

| 図 | 対応する箇所 |
| --- | --- |
| [ripple.png](ripple.png) | [3 ビットカウンタ](../../../emulator/examples/ripple.json) を CLI で実行し、最初の立ち下がりで変わる信号を描きます。横軸は論理段です |
| [emulator_map.png](emulator_map.png) | [カードの端子接続](../../../emulator/cards.mjs) と [比較試験](../../../emulator/compare.mjs) の関係を示します |
| [td4_branch.png](td4_branch.png) | [TD4 の試験表](../../../emulator/trainers.mjs) から、クロックの立ち上がり後の PC と CF を読み、JNC が分岐する場合と次の番地に進む場合を並べます。番地は十進表記です |

## 再生成

Windows の PowerShell 7 と Node.js を使います。リポジトリのルートで以下を実行します。

```powershell
git submodule update --init -- collection
git -C collection submodule update --init -- third_party/fonts/x12y12pxMaruMinya third_party/fonts/x8y12pxDenkiChip
./docs/design/images/render.ps1
```

別途取得した同じ版の Collection を使う場合は、[render.ps1](render.ps1) に `-FontRoot ../7400SeriesCollection/third_party/fonts` を指定できます。

本文は [マルミーニャ](https://github.com/hicchicc/x12y12pxMaruMinya)、英字の信号名と数値は [でんきチップ](https://github.com/hicchicc/x8y12pxDenkiChip) で描きました。どちらも患者長ひっく（hicc）さんの書体で、SIL Open Font License 1.1 です。フォントファイルはこのリポジトリに同梱しません。
