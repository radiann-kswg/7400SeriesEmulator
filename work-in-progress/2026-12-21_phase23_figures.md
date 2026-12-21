# 2026-12-21　README に Phase 2・3 の図と手順を足す

`main` の `b993569`（Phase 3 の実装と再点検の記録まで）から。所有者の依頼は、Phase 2・3 の図解を作り、初めて読む人が TD4 の画面と CPU の登録を追える README にすること。エンジン・画面・試験・サブモジュールは変えていない。

## 変えたこと

| 対象 | 内容 |
| --- | --- |
| [README](../README.md) | 「まず試す」に「TD4 の命令を追う」（JNC 15、JNC 14、IN の変更の 3 手順）、「これから」の前に「CPU を登録する」（置くファイル 5 つと `verify-cpu`）を追加。「できること」「どこから触るか」「言葉の早見表」（前・後、命令モデル、回路未定義、全列照合・部分照合）「ディレクトリ構造」に行を追加。「これから」の表で Phase 2・3 を実装済みに変更 |
| [図5](../docs/design/images/td4_trace.png) | TD4 の命令と波形。新規。一覧で JNC 15 を選ぶと波形の 7・8 行目と前後の値がそろう |
| [図6](../docs/design/images/cpu_register.png) | CPU の登録と確認。新規。`emulator/cpu/<id>/` に置く JSON、`verify-cpu`、画面のタブ |
| [図7](../docs/design/images/phases.png) | 図5 から図7 に番号を送った。画像は変えていない |
| [設計仕様](../docs/design/EMULATOR.md) | 「決定と実装範囲」の進み具合の 1 文を、Phase 1 から Phase 3 は実装済みに変更。ほかは変えていない |
| [図の一覧](../docs/design/images/README.md) | アートボード名、2 枚の対応箇所、書き出しの記録を追加 |

図の編集元は Claude Design のキャンバス「7400SeriesEmulator README 図解」（アートボード Td4Trace・CpuRegister）。

## 確かめたこと

- 図5 の値: [TD4 の登録](../emulator/cpu/td4/index.mjs)が返す期待値の 5〜10 行目は、PC が 1・2・2・3・3・4、CF が 0・1・1・0・0・0、A が 15・0・0・0・0・9。図の CLK・CF0・PC0・PC1・A0 の波形と一致。
- README の手順 3: 9 行目で IN を 5 にして計算し直すと、10 行目の A が 5、最終行の OUT が 5（[`editCPU`](../emulator/phase.mjs) で確認）。
- 図6 と README の出力例: `node emulator/cli.mjs verify-cpu td4 --negative` は「全列一致 32 行 × 17 出力 負例検出　行 6 CF0　期待 1　実際 0」、`verify-cpu mini4 --negative` は「全列一致 16 行 × 17 出力 負例検出　行 6 A1　期待 0　実際 1」。
- 画面の語: [画面](../emulator/ui/processor.mjs) の「命令モデル（回路未定義）」「部分照合（実行後のみ）」「入力・実行履歴を変更済み」、ボタン「JNC 15」「JNC 14」「次の命令へ」、タブ 9 つの名前と一致。
- README の相対リンクと画像の参照先、ページ内リンクの見出しがすべて存在すること。
- `b993569` とコードが同じ `6d53441` を別フォルダーに取り出して `npm test` 51 件成功、失敗・スキップ 0（文書と図だけの変更）。`verify-cpu --help` の手順 4（`blocks` を「回路」にし、負例を `net`・`drive` で指定）と README の表の 5 行目が一致。

## 残課題

- `render.ps1` の値の確認は図1〜3 だけ。図4〜6 を対象に足すかは未定。
- Phase 4 で機種が増えたら、図6 の右の 2 枚と「CPU を登録する」の最後の箇条書きを直す。
