# 2026-12-21　回路観察を中心にした Emulator 仕様の改訂

仕様策定時の対象は `main` の `4b9d6aa`。後続の `f24b8be` で processor が `8d6b39c` から `1b995aa` に進んだ。差分はローダの説明図 3 点とその README のみ。[Phase 1 の記録](2026-12-21_phase1.md)は更新後の版で再検証した結果。開始時に差分なし。[設計仕様](../docs/design/EMULATOR.md)、[README の案内](../README.md#今後の設計)、[JK の独立計算](../docs/design/verify_jk.wl)を追加した。この記録は仕様策定時点の比較を扱う。エンジン、画面、試験の変更は後続の Phase 1 で実施した。

## 判断の根拠

- 所有者の決定は回路観察が主、命令実行は補助、部品は境界条件の例外を除き JSON 化、JK は自プロジェクト内のみ。その後の指定で Phase 1 部品定義、Phase 2 TD4、Phase 3 CPU 登録手順、Phase 4 対象拡張、Phase 5 JK ラッチに統一した。
- 仕様策定時の [画面](../emulator/ui/app.mjs)には 6 種の選択肢がある。4030 は端子表を読んで単ゲートに展開し、2 種の出力カードは [サーバー](../emulator/server.mjs)側で計算する。非収束時の末尾は `frames` の外にあるため、当時の波形処理だけでは表示できなかった。
- [回路比較](../emulator/compare.mjs)の全行が [engine.mjs](../emulator/engine.mjs) を通るわけではない。Phase 1 の移行判定には各 JSON モデルを直接通す試験も必要。CPU 試験は命令境界以外にも観測点があるため、全列照合と一部の状態の確認を分けた。
- ponytail で既存の端子表・結線・試験表を再利用する範囲を絞り、mattpocock の grilling・codebase-design・tdd で決定事項、観測可能な入出力、対照例を整理した。emil-design-eng で選択位置の維持、キーボード操作、途中値と確定値の区別を仕様化した。

## 仕様策定時の版での再実行

Node.js 24.16.0、Python 3.14.0、KiCad CLI 10.0.9、Digital v0.31（816eff5）。`collection 4ca75a5`、`series4000 7997c2c`、`structures 658cf2c`、`structure4000 7bae208`、`processor 8d6b39c`、`decimalist 6d8b251`、`decimalist/structure d89e381`。[環境変数と依存先の準備](../README.md#詳しく)に従い、PYTHON と KICAD_CLI を指定した。

| 実行 | 結果 |
| --- | --- |
| `npm test` | 14 件成功、失敗・スキップ 0 |
| `node emulator/cli.mjs check` | 8 組 10,287 行一致 |
| `node emulator/check.test-integration.mjs` | カード・4030 の比較と結線変更の検出に成功 |
| `node emulator/cli.mjs compare --negative` | Digital で 8 組 10,287 行一致、誤配線 5/5 件検出 |
| `node emulator/cli.mjs cpu --negative` | Digital で 4 機種 5 組 980 行一致、誤配線 5/5 件検出 |
| [verify_cpu.wl](../emulator/verify_cpu.wl) | Wolfram Language 評価器で桁補正 200、TD4 256、TTM8 減算 1,536、SP 31、JNZ 4、乗算 256 条件の不一致 0 |

初回はサンドボックス内で Java の設定領域へのアクセスが拒否され、74x00 の起動で停止。権限を得た再実行では JAR と使用する DIL 定義のハッシュ照合を維持した。KiCad CLI の版の取得時にも設定領域の警告が出たが、ネットリストを使う 3 例は上表のとおり処理できた。

Wolfram の負例は TD4 の `1-bit[Total[t],4]` を `bit[Total[t],4]` に、JNZ の `1-t[[2]]` を `1-t[[1]]` に一時的に置換した。各 256 件と 2 件が不一致。最初の反例は順に加算入力 (0,0)、(CF,ZF)=(0,1)。ファイルは変更していない。

## 仕様の観測例を照合

- 仕様内の NAND の JSON 例を抽出し、0・1・X・Z の全 16 組を現行の `simulate` と比較した。一致し、重なる条件の矛盾も 0 件。CPU 5 組から行数・入出力列数・マスクなしを確認し、TD4 の表の 3 組の PC・CF を試験行と突き合わせた。
- TD4 の別試験では `td4()` の先頭 10 行だけを使い、全行で IN2=1、IN3=0 に変更して IN=5 とした。`fixture.mjs` の Digital 実行で元の A=9 を不一致として検出し、10 行目の A2=1、A3=0 で 10 行一致。別の試験 ID を使い、通常の 980 行には加算していない。
- `./docs/design/images/render.ps1 -FontRoot ../7400SeriesCollection/third_party/fonts` を PowerShell 7 で実行。固定版と同じ書体でリップルの順序、TD4 の PC・CF の確認に成功。`.temp/figures/` に 3 枚出力し、公開用 PNG 3 枚の SHA-256 は不変。

### 74x10 と帰還回路

kicad・datasheets・PDF の手順で、[XBLW SN74HC10N、DIP-14、SN74HC10 Version 2.0](https://datasheet.lcsc.com/datasheet/pdf/2b0fe8f3827ab3f80e8313e17210bb14.pdf?productCode=C18723500#page=4)の保存済み資料を確認した。2026-12-21 に Collection の `scripts/render_datasheet_pages.py` で 4 頁を描画。端子図・端子説明・機能表が明瞭で、[端子表](../collection/pcb-demo/_carrier/pinspec/74x10.json)と[仮想 IC](../structures/js/catalog.generated.mjs)に一致。読み取り信頼度 95%。元 PDF は登録 SHA-256 と一致し、一時画像は削除した。

- [Structures の Circuit](../structures/js/index.mjs) で全 14 端子の名前・方向を照合。入力ピンを 1・2・13、3・4・5、9・10・11 の順に 9 ビットへ割り当て、0〜511 を与えた。出力 12・6・8 の計 1,536 値は各組の全入力が 1 のときだけ 0。
- 同じ仮想 IC 2 個に仕様の 4 ゲートを接続。`drive` で外部入力をまとめて設定し、各入力後に `step()` で観測。クリア、解除、保持、セット、保持、リセットで Q/NQ は順に 01、01、01、10、10、01。初期化なしで全入力 1 なら 4 出力とも X。初期化後に EN を上げると `Combinational circuit did not settle` となった。上流は例外で終了し、途中の列は返さない。
- [verify_jk.wl](../docs/design/verify_jk.wl) 全文を Wolfram Language 評価器で実行。6 項目すべて True。初期化、保持・セット・リセット、512 段連続の変化、先頭 7 状態、X の固定点、K を 0 に固定した対照を確認した。仕様に示した途中値はこの独立計算によるもの。

JLCPCB の実装区分や BOM・CPL は論理試験で判断できない。基板・製造データの変更や検査は対象外のため、ERC・DRC・SPICE・製造性検査・実機測定は行っていない。

## 残課題

- Phase 1 の結果は [検証記録](2026-12-21_phase1.md)を参照する。JK ラッチの途中値は Phase 5 で JSON 実行部と照合する。
- TTM8 の JNZ と減算の仮定は実機未確認。既存のローダ、交換用 I/O、16 bit 機能例の試験は今回の CPU 5 組に含めていない。
