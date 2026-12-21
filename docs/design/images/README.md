# 概要の図

[7400SeriesCollection の図の約束](https://github.com/radiann-kswg/7400SeriesCollection/tree/3c64dec1a7849b90c4a387cf1fd92d432b0fc0c4/docs/design/images) に合わせ、基板の緑に白の文字、データに金、制御に水色を使っています。Claude Design のキャンバス「7400SeriesEmulator README 図解」で作図し、幅 1,128 px の 2 倍で書き出して 64 色に減色しています。

- 図を直すときは、キャンバスのアートボード（Ripple・EmulatorMap・Td4Branch・Unsettled・Td4Trace・CpuRegister・Phases）を直してから書き出し直します。この PNG を画像編集で直しません。
- 図1〜3 の値は、下の `render.ps1` がエミュレータの CLI と試験表から確かめたものです。値が変わって `render.ps1` が止まったら、キャンバスの図も直します。図4〜図7 は `render.ps1` の確認対象に入っていません。図5・図6 の値は、下の「書き出しの記録」の方法で確かめます。

| 図 | 対応する箇所 |
| --- | --- |
| [ripple.png](ripple.png) | [3 ビットカウンタ](../../../emulator/examples/ripple.json) を CLI で実行し、最初の立ち下がりで変わる信号を描きます。横軸は論理段です |
| [emulator_map.png](emulator_map.png) | [カードの端子接続](../../../emulator/cards.mjs) を [JSON の部品定義](../../../emulator/packages.json)で動かし、[Structures の仮想 IC](../../../emulator/reference-cards.mjs) と [Digital の比較試験](../../../emulator/compare.mjs) に同じ結線と入力列を渡す関係を示します |
| [td4_branch.png](td4_branch.png) | [TD4 の試験表](../../../emulator/trainers.mjs) から、クロックの立ち上がり後の PC と CF を読み、JNC が分岐する場合と次の番地に進む場合を並べます。番地は十進表記です |
| [unsettled.png](unsettled.png) | [帰還 NAND](../../../emulator/examples/feedback.json) を CLI で実行した結果です。EN を 1 にすると Δ1 から 1 段ごとに Y が反転し、Δ512 で `unsettled` になります |
| [td4_trace.png](td4_trace.png) | 画面の「TD4 · 命令と波形」で `JNC 15` を選んだときの見え方です。[TD4 の登録](../../../emulator/cpu/td4/manifest.json)の試験表 5〜10 行目から CLK・CF0・PC0・PC1・A0 と PC の値を写しています |
| [cpu_register.png](cpu_register.png) | [CPU の登録](../../../emulator/cpu/registry.mjs)が読むファイルと、`verify-cpu` の確認、画面のタブの関係です。右の 2 枚は [TD4](../../../emulator/cpu/td4/manifest.json) と [Mini4](../../../emulator/cpu/mini4/manifest.json) の照合結果です |
| [phases.png](phases.png) | [設計仕様](../EMULATOR.md) の Phase 1〜5 の順番と、各段階で最初に確認する操作です。進み具合は図に書かず、README の表に書きます |

## 値の確認と下書き

`render.ps1` は図の値をエミュレータから読み直して確かめ、同じ図の下書きを `.temp/figures/`（Git 管理外）に描きます。この PNG は上書きしません。Windows の PowerShell 7 と Node.js を使います。リポジトリのルートで以下を実行します。

```powershell
git submodule update --init -- collection
git -C collection submodule update --init -- third_party/fonts/x12y12pxMaruMinya third_party/fonts/x8y12pxDenkiChip
./docs/design/images/render.ps1
```

別途取得した同じ版の Collection を使う場合は、[render.ps1](render.ps1) に `-FontRoot ../7400SeriesCollection/third_party/fonts` を指定できます。

本文は [マルミーニャ](https://github.com/hicchicc/x12y12pxMaruMinya)、英字の信号名と数値は [でんきチップ](https://github.com/hicchicc/x8y12pxDenkiChip) で描きました。どちらも患者長ひっく（hicc）さんの書体で、SIL Open Font License 1.1 です。フォントファイルはこのリポジトリに同梱しません。

## 書き出しの記録

2026-12-16 に 3 枚をキャンバスで清書し、書き出し直しました。図1は CLK の変化が次の段へ伝わる向きを点線の矢印で示し、途中の `000` に印を付けました。図2は試験の流れに矢印を付けました。図3は分岐した理由（CF の値）を結果の枠に書きました。値は 2026-12-16 の `render.ps1` の確認と同じです。

2026-12-21 に図2を描き直し、図4・図5 を足しました。図2は Phase 1 で出力カードの実行が JSON の部品定義に移ったことに合わせ、Structures を比較専用の相手として描いています。図4の値は `node emulator/cli.mjs run emulator/examples/feedback.json` の `changes`（513 件。Δ0 で EN が 1、Δ1〜512 で Y が交互に反転）と突き合わせました。図5は設計仕様の表から写しています。

2026-12-21 に Phase 2・3 の実装に合わせて図5（td4_trace）と図6（cpu_register）を足し、phases を図5 から図7 に送りました。図5 の波形は、[TD4 の登録](../../../emulator/cpu/td4/index.mjs)が返す期待値の 5〜10 行目（PC は 1・2・2・3・3・4、CF は 0・1・1・0・0・0、A は 15・0・0・0・0・9）と突き合わせました。図6 の行数と負例は `node emulator/cli.mjs verify-cpu td4 --negative`、`node emulator/cli.mjs verify-cpu mini4 --negative` の出力と同じです。
