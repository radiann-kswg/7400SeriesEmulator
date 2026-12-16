# Claude Design 向けの比較図の依頼案

対象はキャンバス「リポジトリ README 図解」の既存の2ページ。型番ごとの動作図は作成済み。次の4枚は、似た部品の違いが一目で分かるよう、複数の動作例を同じ視点で描く。上から優先順。各型番のリンク先に実型番、操作、注意事項、一次資料の参照がある。

## 1. どちらがバスを駆動するか

**7400SeriesCollection ／ BusTurnaround**　[74x244](https://github.com/radiann-kswg/7400SeriesCollection/blob/d3155dce3c2cad6e3540e0fa3b8b5fae35f27b46/usage/01_buffers_inverters/74x244/74x244.md) と [74x245](https://github.com/radiann-kswg/7400SeriesCollection/blob/d3155dce3c2cad6e3540e0fa3b8b5fae35f27b46/usage/09_registers/74x245/74x245.md)

- 上段は 74x244 の2組を並べ、第1組が信号を通すときに第2組が Z のままであることを示す。
- 下段は 74x245 の A と B の位置を固定する。A → B、出力禁止、方向変更、B → A の4段階で、中央の2段階は両端に転送矢印を描かない。外部駆動と IC の出力を別に示す。
- 読み手が「H を出す」「外から H に見える」「出力を解放する」の違いを説明できること。切替待ち時間の数値は描かない。

## 2. 表示を保持するか、消して数えるか

**4000SeriesCollection ／ DisplayLatch**　[4511](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4511/verification.md) と [4026](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4026/verification.md)

- 4511 は入力を 1 から 8 に変えたときの表示を4段階で示す。保持開始と入力変更を分け、表示は 1、1、1、8 とする。
- 4026 は初期化、1回目、消灯中の2回目、再表示を並べる。表示は 0、1、消灯、2。消灯中もクロックが入ったことが分かるようにする。
- 2個の表示器を同じ大きさにそろえ、消灯と数字の 0 を見分けられるようにする。

## 3. 選択線を変えると何本が替わるか

**4000SeriesCollection ／ SwitchPath**　[4051](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4051/verification.md)・[4052](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4052/verification.md)・[4053](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4053/verification.md)

- 共通端子の位置をそろえ、4051 は 0 → 5 → 開放、4052 は X と Y が一緒に 0 → 2、4053 は a 系だけが ax → ay に替わる場面を描く。
- 4053 の b 系と c 系には変化がないことも示す。経路には両端の名前を付け、双方向の接続線に一方向の矢印を置かない。接続先を表す番号とピン番号を区別する。

## 4. 並列入力をいつ取り込むか

**4000SeriesCollection ／ ShiftCapture**　[4014](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4014/verification.md) と [4021](https://github.com/radiann-kswg/4000SeriesCollection/blob/a8e1d463e024b64d5a500feecade9b5bf8ae6163/usage/parts/4021/verification.md)

- 並列入力は第8段だけ H。選択を H にした時点と、クロックを立ち上げた時点を分ける。4014 は立ち上がりで取り込み、4021 は立ち上がりを待たずに取り込む。
- 並列選択を L に戻した後、最初のシフトで両方の Q8 に第7段の L が出るところまでを示す。初期化していない状態の値を描き足さない。

## 仕上げと確認

- 既存の[図の約束](../docs/design/images/README.md)に合わせ、幅 1128 px のアートボードから 2256 px の静止 PNG を書き出す。基板の緑、シルクの白、データの金、制御の水色を使い、色が分からなくても文字、線種、記号で区別できるようにする。
- 見出しに汎用型番、各図に対象の実型番を入れる。横幅は時間を表さないことを明示する。本文で省略した条件や実測値を補わない。データシートの図版を転用しない。
- 編集可能なアートボードと PNG を1枚ずつ用意し、縮小表示でも選択先、矢印、数字、Z が判読できるか確認する。掲載候補は両リポジトリの `docs/design/usage.md`。型番ごとの `operation.png` と既存の README 用画像はそのまま残す。
