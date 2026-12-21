# 2026-12-21　Phase 4 の図解と README

[Phase 4 の記録](2026-12-21_phase4.md)（a8c270a〜d8e8e8b）に合わせ、README・設計仕様の進捗・図の一覧を更新した。基準は 5aa2ad6。

## 変更

- 図6 [cpu_machines](../docs/design/images/cpu_machines.png) と図7 [sccp8_trace](../docs/design/images/sccp8_trace.png) を追加し、図8 [cpu_register](../docs/design/images/cpu_register.png) の右側を 5 機種のタブにした。phases は図9 に送った。
- README に「4 機種の命令と波形を開く」を追加し、冒頭、できること、ブラウザの照合結果、どこから触るか、タブの数（12）、CPU を登録する、これからの表を Phase 4 に合わせた。
- 設計仕様の進捗を「Phase 1 から Phase 4 は実装済み（Phase 4 の Issue は確認中）。Phase 5 は計画段階。」にした。

## 確認

- 図の値は `cpuRegistry().open` と `programWave` で取り出した行と突き合わせた。7400sCCP8 の全 16 OP の 25〜32 行目は Q が 0・1・1・3・3・2・2・0、WRn0 が 28・29 行目だけ 0、RAM15 が 30 行目から 03h、PC が 32 行目で 3。乗算は 558 行目で OUT1 01h、OUT0 43h。TTM8 は JNZ 27h で 21h → 27h、CALL で SP FFh → FEh、RET で FEh → FFh。X5Y2DP は 14 行目で OUT 00・OC 1・VALID 1、21 行目で VALID 0。
- 参照先（サブモジュール）を取得していない `git archive` の展開先で、TTM8 は `cpuRegistry().open('ttm8')` と `verifyCPU(..., true)` が 38 行 × 34 出力で通った。7400sCCP8 と X5Y2DP は collection の取得を求めて止まる。README の「TTM8 は追加の取得なしで開けます」はこの結果による。
- 画面の文言（試験・観測点の選択肢、命令の一覧の `PC 02h · ST 15`、TTM8 の命令ボタン）は emulator/ui/processor.mjs と app.mjs から確かめた。ブラウザでの目視は Codex の記録による。
