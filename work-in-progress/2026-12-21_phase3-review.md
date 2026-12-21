# 2026-12-21　Phase 3 再点検（#6）

対象は ec6c0b4 から fe4fe4b までの 6 コミット。mattpocock の code-review で規約と仕様を別々に確認し、TDD で再現して修正した。ponytail に沿って add4 の遷移規則は 1 か所とし、回路の状態は観測だけに使った。

## Standards

3 件（最重要は書き込み先の誤表示）、未解決 0。負例が未整定のときは未検出と区別し、停止行を報告する。検証時は書き込み先、保持、CF を含む各レジスタの値を照合する。全機種の負例を 6 行目と仮定する試験を廃止した。未照合の故障波形では CF の誤りによる次の分岐を引き続き観測できる。

## Spec

4 件（うち 2 件は Standards と重複、最重要は誤表示と未知の観測名の受理）、未解決 0。TD4 の op=3 を MOV B, 15 に変更すると 4 行目 A の不一致で停止。Mini4 の別の負例は 4 行目 A0 で検出する。負例の観測名・値・行・注入先を読み込み時に検査し、JSON 結線の観測名エラーは circuit/logic.json の probes まで示す。verify-cpu --help に回路接続時の blocks と負例の変更手順を追加した。

## 再検証

環境と固定版は [Phase 3](2026-12-21_phase3.md) と同じ。5b0f189、99599a0、6d53441 で修正。

- npm test は 51 件合格、失敗・スキップ 0。負例で発振する回路を 3 行目で未整定と判定した。
- node emulator/cli.mjs verify-cpu --negative は TD4（8176ef0）1 組 32 行と Mini4（版 1）1 組 16 行でそれぞれ 17 出力全列一致。6 行目に CF0（期待 1、実際 0）と A1（期待 0、実際 1）を検出した。
- Chrome の一時コピーで未知の negative.signal を拒否し、TD4 の 31 行目、IN=5、OUT=5 を保持した。Mini4 と TD4 に切り替えると各機種の初期入力と全列一致に復帰した。
- Wolfram Language で両機種の tests/verify.wl を再実行し、TD4 の 16 状態と分岐、Mini4 の 8 状態と IN 全 16 通りが一致した。
- node emulator/check.test-integration.mjs と CLI check が合格。Digital v0.31 で compare --negative は 8 組 10,287 行、cpu --negative は 5 組 980 行が一致し、誤配線を各 5 件検出した。後者は既存の外部試験で Mini4 を含まない。

## 残課題

#6 を閉じ、Project の Done を確認した。資料制作と push は Claude 担当。GitHub の main に再点検分まで反映されてから #5 に着手する。ブラウザでの 3 機種追加は未実施。基板変更・製造・実機試験は対象外。
