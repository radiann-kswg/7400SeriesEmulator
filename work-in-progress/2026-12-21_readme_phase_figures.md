# 2026-12-21　README に言葉の早見表と Phase の表、図4・図5 を足す

`main` の `dfdd16a`（Phase 1 の実装と仕様の改訂まで）から。所有者の依頼は、初めて読む人が機能を追える README にすること。エンジン・画面・試験・サブモジュールは変えていない。

## 変えたこと

| 対象 | 内容 |
| --- | --- |
| [README](../README.md) | 「言葉の早見表」（段・遷移中・整定・未整定・X・Z・駆動元・PIN の列・行・誤配線の検出）を「しくみ」の前に追加。「今後の設計」を「これから」に改め、Phase 1〜5 を表にして「まず試す」の後へ移動。「できること」に JSON の部品定義、「どこから触るか」に帰還 NAND の行を追加 |
| [図2](../docs/design/images/emulator_map.png) | Phase 1 で出力カードの実行が JSON の部品定義に移ったので描き直し。Structures の仮想 IC は比較専用、Digital は外部の別シミュレーターとして、同じ結線と入力列を 3 つの実行系に渡す図にした |
| [図4](../docs/design/images/unsettled.png) | 帰還 NAND の整定と未整定。新規 |
| [図5](../docs/design/images/phases.png) | Phase 1〜5 の順番と、段階ごとに最初に確かめる操作。新規。進み具合は図に書かず README の表に書く |

図の編集元は Claude Design のキャンバス「7400SeriesEmulator README 図解」（アートボード EmulatorMap・Unsettled・Phases）。

## 確かめたこと

- 図4 の値: `node emulator/cli.mjs run emulator/examples/feedback.json` は `status` が `unsettled`、終了値 1。`changes` は 513 件で、Δ0 に EN が 0 → 1、Δ1 から Δ512 まで Y が 1 段ごとに反転する（Δ1 で 1 → 0、Δ512 で 0 → 1）。先頭の入力（EN = 0）は Y = 1 で整定。
- 早見表の画面の語: [画面](../emulator/ui/app.mjs) の状態欄（遷移中・整定済み・未整定・Δ）、見出し `t · PIN`、ボタン「1 段進む」「末尾まで」と一致。
- Phase の表: [設計仕様](../docs/design/EMULATOR.md) の表と Issue #2〜#6 の題名・順番（Phase 3 = 追加手順 #6、Phase 5 = JK ラッチ #4）に一致。
- README の相対リンクと画像の参照先がすべて存在すること。
- `npm test` 34 件成功（文書と図だけの変更）。

## 残課題

- `render.ps1` の値の確認は図1〜3 だけ。図4 を対象に足すかは未定。
- Phase が進んだら README の「これから」の表の状態を書き換える。図5 は順番が変わったときだけ直す。
