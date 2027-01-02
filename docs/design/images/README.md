# 概要の図と画面

[7400SeriesCollection の図の約束](https://github.com/radiann-kswg/7400SeriesCollection/tree/3c64dec1a7849b90c4a387cf1fd92d432b0fc0c4/docs/design/images) に合わせ、基板の緑に白の文字、データに金、制御に水色を使っています。Claude Design のキャンバス「7400SeriesEmulator README 図解」で作図し、幅 1,128 px の 2 倍で書き出して 64 色に減色しています。

- 図を直すときは、キャンバスのアートボード（Ripple・EmulatorMap・Td4Branch・Unsettled・Td4Trace・CpuMachines・Sccp8Trace・CpuRegister・Phases）を直してから書き出し直します。この PNG を画像編集で直しません。
- 図1〜3 の値は、下の `render.ps1` がエミュレータの CLI と試験表から確かめたものです。値が変わって `render.ps1` が止まったら、キャンバスの図も直します。図4〜図9 は `render.ps1` の確認対象に入っていません。図5〜図8 の値は、下の「書き出しの記録」の方法で確かめます。

| 図 | 対応する箇所 |
| --- | --- |
| [ripple.png](ripple.png) | [3 ビットカウンタ](../../../emulator/examples/ripple.json) を CLI で実行し、最初の立ち下がりで変わる信号を描きます。横軸は論理段です |
| [emulator_map.png](emulator_map.png) | [カードの端子接続](../../../emulator/cards.mjs) を [JSON の部品定義](../../../emulator/packages.json)で動かし、[Structures の仮想 IC](../../../emulator/reference-cards.mjs) と [Digital の比較試験](../../../emulator/compare.mjs) に同じ結線と入力列を渡す関係を示します |
| [td4_branch.png](td4_branch.png) | [TD4 の試験表](../../../emulator/trainers.mjs) から、クロックの立ち上がり後の PC と CF を読み、JNC が分岐する場合と次の番地に進む場合を並べます。番地は十進表記です |
| [unsettled.png](unsettled.png) | [帰還 NAND](../../../emulator/examples/feedback.json) を CLI で実行した結果です。EN を 1 にすると Δ1 から 1 段ごとに Y が反転し、Δ512 で `unsettled` になります |
| [td4_trace.png](td4_trace.png) | 画面の「TD4 · 命令と波形」で `JNC 15` を選んだときの見え方です。[TD4 の登録](../../../emulator/cpu/td4/manifest.json)の試験表 5〜10 行目から CLK・CF0・PC0・PC1・A0 と PC の値を写しています |
| [cpu_machines.png](cpu_machines.png) | Phase 4 の 4 機種 5 組の固定試験です。入力・出力の列数、行数、負例の最初の不一致は [Phase 4 の記録](../../../work-in-progress/2026-12-21_phase4.md)の表と同じです。下の 3 つは画面で選べる試験・観測点・BANK です |
| [sccp8_trace.png](sccp8_trace.png) | 画面の「7400sCCP8 · 命令と波形」で試験「全 16 OP」、観測点「RAM15」、命令 `ST 15` を選んだときの見え方です。[7400sCCP8 の登録](../../../emulator/cpu/7400sccp8/manifest.json)の試験表 25〜32 行目から CLK・Q0・Q1・WRn0 と RAM15・PC の値を写しています |
| [cpu_register.png](cpu_register.png) | [CPU の登録](../../../emulator/cpu/registry.mjs)が読むファイルと、`verify-cpu` の確認、画面のタブの関係です。右の 5 枚は [TD4](../../../emulator/cpu/td4/manifest.json)・[TTM8](../../../emulator/cpu/ttm8/manifest.json)・[7400sCCP8](../../../emulator/cpu/7400sccp8/manifest.json)・[X5Y2DP](../../../emulator/cpu/x5y2dp/manifest.json)・[Mini4](../../../emulator/cpu/mini4/manifest.json) の照合結果です。7400sCCP8 の 732 行は乗算 558 行と全 16 OP 174 行の合計です |
| [phases.png](phases.png) | [設計仕様](../EMULATOR.md) の Phase 1〜5 の順番と、各段階で最初に確認する操作です。進み具合は図に書かず、README の表に書きます |

## 画面の画像

README の画面1〜9 は、動いている画面をそのまま撮ったもの。図とは番号を分けている。画面の見た目や例を変えたら撮り直す。

| 画像 | 撮る画面 |
| --- | --- |
| [sandbox_counter.png](sandbox_counter.png) | 画面1。例「4 ビットカウンタ」を開いたところ |
| [sandbox_ripple.png](sandbox_ripple.png) | 画面2。例「3 ビットのリップルカウンタ」で Δ2 を選んだところ |
| [sandbox_jk.png](sandbox_jk.png) | 画面3。例「JK ラッチ」を開いたところ |
| [sandbox_mixed.png](sandbox_mixed.png) | 画面4。例「LS から HC へつなぐ」で注意の 1 行目を選んだところ |
| [sandbox_symbol.png](sandbox_symbol.png) | 画面5。例「7400sCCP8 acc」を論理シンボルにし、`R` に `10100101` を入れて `ACK` を 1 回打ったところ |
| [sandbox_cpu.png](sandbox_cpu.png) | 画面6。例「TD4 の全回路」を開いたところ |
| [sandbox_inside.png](sandbox_inside.png) | 画面8。例「半加算器」の 74HC86 で「中を開く」を押し、`G3` を選んだところ |
| [cpu_elapsed.png](cpu_elapsed.png) | 画面7。検証例の TD4 で `JNC 14` を選んだところ |
| [lustroussignal.png](lustroussignal.png) | 画面9。LustrousSignal の画面で「実物の位置」を「上の端」にしたところ |

`npm run gui` を起動したまま、[shoot.mjs](shoot.mjs) で撮る。幅 1,280 px の 2 倍で、`.temp/shots/` に出る。サンドボックスの画面は 256 色（64 色では凡例と線の色が崩れる）、画面7 は 64 色に減色してからここに置く。サンドボックスの書体は [emulator/ui/fonts/](../../../emulator/ui/fonts/) のものを使うので、端末によって字の形は変わらない。画面7 は端末の書体で描く。

```powershell
node docs/design/images/shoot.mjs .temp/shots
```

## 値の確認と下書き

`render.ps1` は図の値をエミュレータから読み直して確かめ、同じ図の下書きを `.temp/figures/`（Git 管理外）に描きます。この PNG は上書きしません。Windows の PowerShell 7 と Node.js を使います。リポジトリのルートで以下を実行します。

```powershell
git submodule update --init -- collection
git -C collection submodule update --init -- third_party/fonts/x12y12pxMaruMinya third_party/fonts/x8y12pxDenkiChip
./docs/design/images/render.ps1
```

別途取得した同じ版の Collection を使う場合は、[render.ps1](render.ps1) に `-FontRoot ../7400SeriesCollection/third_party/fonts` を指定できます。

本文は [マルミーニャ](https://github.com/hicchicc/x12y12pxMaruMinya)、英字の信号名と数値は [でんきチップ](https://github.com/hicchicc/x8y12pxDenkiChip) で描きました。どちらも患者長ひっく（hicc）さんの書体で、SIL Open Font License 1.1 です。図を描き直すときのフォントは、上のサブモジュールから取ります。画面用のフォントは [emulator/ui/fonts/](../../../emulator/ui/fonts/) に別に置いています。

## 書き出しの記録

2026-12-16 に 3 枚をキャンバスで清書し、書き出し直しました。図1は CLK の変化が次の段へ伝わる向きを点線の矢印で示し、途中の `000` に印を付けました。図2は試験の流れに矢印を付けました。図3は分岐した理由（CF の値）を結果の枠に書きました。値は 2026-12-16 の `render.ps1` の確認と同じです。

2026-12-21 に図2を描き直し、図4・図5 を足しました。図2は Phase 1 で出力カードの実行が JSON の部品定義に移ったことに合わせ、Structures を比較専用の相手として描いています。図4の値は `node emulator/cli.mjs run emulator/examples/feedback.json` の `changes`（513 件。Δ0 で EN が 1、Δ1〜512 で Y が交互に反転）と突き合わせました。図5は設計仕様の表から写しています。

2026-12-21 に Phase 2・3 の実装に合わせて図5（td4_trace）と図6（cpu_register）を足し、phases を図5 から図7 に送りました。図5 の波形は、[TD4 の登録](../../../emulator/cpu/td4/index.mjs)が返す期待値の 5〜10 行目（PC は 1・2・2・3・3・4、CF は 0・1・1・0・0・0、A は 15・0・0・0・0・9）と突き合わせました。図6 の行数と負例は `node emulator/cli.mjs verify-cpu td4 --negative`、`node emulator/cli.mjs verify-cpu mini4 --negative` の出力と同じです。

2026-12-21 に Phase 4 の実装に合わせて図6（cpu_machines）と図7（sccp8_trace）を足し、cpu_register を図8 に、phases を図9 に送りました。図8 は右側を 5 機種のタブにし、下の説明を add4 v1 と bench v1 の違いに書き換えました。図6・図7 の値は、画面と同じ処理（`cpuRegistry().open` と `programWave`）で取り出した行と突き合わせました。図7 の 25〜32 行目は、CLK が 0・1 の交互、Q が 0・1・1・3・3・2・2・0（T0・T1・T1・T2・T2・T3・T3・T0）、WRn0 が 28・29 行目だけ 0、RAM15 が 30 行目から 03h、PC が 32 行目で 2 から 3 です。図6 の件数は `node emulator/cpu-integration.mjs` の出力（5 組 980 行、負例 5）と同じです。
