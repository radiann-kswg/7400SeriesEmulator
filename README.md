<a href="https://github.com/radiann-kswg/LustrousTechnica_Instrument"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/LustrousTechnica-Instrument-light.svg"><img src="docs/brand/LustrousTechnica-Instrument.svg" alt="LustrousTechnica Instrument" width="64" align="right"></picture></a>

# 7400 シリーズ汎用 IC Emulator

**7400 系・CMOS 4000 系の IC をブラウザの画面に置いて配線し、スイッチを切り替えて、どの線がいつ変わるかを見るシミュレーターです。74 系 176 型番、4000 系 25 型番など 206 型番を置けます。自作 CPU の TD4・TTM8・7400sCCP8・X5Y2DP を 1 命令ずつ追う検証例も入っています。**

[まず試す](#まず試す)なら、4 ビットカウンタの例を開いて `CLK` を 1 回打ってください。データシートの遅延の分だけ遅れて出力が変わり、変わった順が下の波形に残ります。CPU に興味があるなら、[TD4 の命令](#td4-の命令を追う)を 1 つずつ進めて、分岐を決めた繰り上がりフラグを確かめられます。

![画面1　サンドボックス。74HC161 を置いた 4 ビットカウンタで CLK を 1 にすると、25 ns 後に QA と QB が 0、QC が 1 になり、右の欄に 0100、十進の 4 と出る](docs/design/images/sandbox_counter.png)

## できること

| やりたいこと | ここにあるもの | 入口 |
| --- | --- | --- |
| IC を並べて回路を組む | 型番、働き、分類、CPU での役割で探して置き、端子を 2 つ続けて選ぶとつながります。IC は DIP の形と論理シンボルを切り替えられます。スイッチ、LED、プルアップ、電源電圧を選べ、回路は JSON で保存できます | [まず試す](#まず試す)、[例](emulator/examples/sandbox/) |
| 変わる順と時間を見る | データシートの遅延で ns の波形を描き、いちばん遅い経路を足し合わせます。途中の値と、落ち着いた値を分けて読めます | [途中の値を読む](#途中の値を読む) |
| 配線の気になる点を知る | 出力どうしの競合、浮いた入力、止まらない反転、族をまたぐ配線の電圧を知らせます。回路の正誤は判定しません | [注意を読む](#注意を読む) |
| 自作 CPU のカードや CPU を回路として開く | 7400sCCP8 と X5Y2DP のカード 17 枚、TD4・TTM8・7400sCCP8・X5Y2DP の全回路を、部品と配線に展開して開きます。スイッチも配線も変えられます | [カードと CPU を開く](#カードと-cpu-を開く) |
| 信号が伝わる順番を 1 段ずつ見る（検証例） | 3 ビットカウンタ、三状態バス、2 入力 NAND とその帰還回路。入力を変えて波形を 1 段ずつ戻したり進めたりできます | [検証例を動かす](#検証例を動かす)、[回路例](emulator/examples/) |
| IC の端子と動作を確かめる | `74x00` の NAND と `4030` の XOR。各 IC の 8 入力を 256 通り試します | [端子表の読み込み](emulator/pins.mjs)、[試験パターン](emulator/cases.mjs) |
| 部品の動きを JSON で読む・書く | 論理ゲートとフリップフロップの動作表、IC 6 種の端子と結線、境界条件 9 ケース | [動作表](emulator/behavior.json)、[IC の定義](emulator/packages.json)、[境界条件](emulator/boundary.json) |
| 自作 CPU の出力を追う | 7400sCCP8 の 8 ビット出力と、X5Y2DP の十進 2 桁・桁上がり・出力有効信号 | [出力カードの読み込み](emulator/cards.mjs)、[操作手順](#どこから触るか) |
| 命令と波形を見比べる | TD4 の回路（論理素子 258 個）を画面で動かします。命令を選ぶと、クロック前後の 2 列と、その命令の前後の値に移ります。入力 `IN` を変えると、その行から先を計算し直します。各番地が何命令前に実行されたかも並びます。TTM8・7400sCCP8・X5Y2DP も、既設の回路に固定の試験を流して同じ画面で追えます | [TD4 の命令を追う](#td4-の命令を追う)、[4 機種の命令と波形を開く](#4-機種の命令と波形を開く)、検証記録（[TD4](work-in-progress/2026-12-21_phase2.md)、[4 機種](work-in-progress/2026-12-21_phase4.md)） |
| LustrousSignal の計算を机上で見比べる | アナログ・ディジタル両対応の CPU LustrousSignal の段階 0 です。同じ式を十進の層とアナログの層で計算し、答えと誤差の幅を並べます。7400 シリーズの CPU とは別の画面です | [LustrousSignal を机上で試す](#lustroussignal-を机上で試す)、[検証記録](work-in-progress/2027-01-02_lustroussignal.md) |
| CPU を登録する | `emulator/cpu/<id>/` に JSON を置くと、画面のタブと検証コマンドに加わります。登録例は検証用の Mini4 です。TTM8・7400sCCP8・X5Y2DP は固定試験の形式（bench v1）で登録しています | [CPU を登録する](#cpu-を登録する)、[検証記録](work-in-progress/2026-12-21_phase3.md) |
| CPU のプログラムを実行する | TD4 の分岐、TTM8 のサブルーチン、7400sCCP8 の乗算、X5Y2DP の桁上がりと表示を Digital で確認します | [CPU の比較試験](#cpu-の比較試験)、[検証記録](work-in-progress/2026-12-16_cpu.md) |
| 回路図と動作モデルを照合する | KiCad の回路図から取り出した NAND 4 個の XOR、伝送ゲートの切り替えと保持 | [回路図の読み込み](emulator/reference.py)、[照合方法](emulator/patterns.mjs) |
| 誤配線を検出できるか試す | 同じ入力と期待値を外部の Digital に渡し、配線を変えた例で不一致が出ることも確かめます | [比較試験](emulator/compare.mjs)、[試験記録](work-in-progress/2026-12-16_digital.md) |

検証例を 2026 年 12 月 24 日に Digital v0.31 で[再確認した結果](work-in-progress/2026-12-24_sandbox.md)です。1 行は、ある入力の組合せに対して複数の信号をまとめて確認したものです。

| 試験 | 回路 | 一致した行数 | 検出した誤配線 |
| --- | ---: | ---: | ---: |
| [IC・出力カード・回路例](work-in-progress/2026-12-16_digital.md) | 8 組 | 10,287 行 | 5 件中 5 件 |
| [CPU の命令列](work-in-progress/2026-12-16_cpu.md) | 4 機種・5 組 | 980 行 | 5 件中 5 件 |

ブラウザの「命令と波形」は Digital を使わずに、同じ 4 機種 5 組 980 行を照合し直します。全列が期待値と一致し、負例 5 件も検出しました（図6、[4 機種の記録](work-in-progress/2026-12-21_phase4.md)）。登録例の Mini4 は 16 行 × 17 出力で、別に数えます（[登録の記録](work-in-progress/2026-12-21_phase3.md)）。

CPU は命令を実行する論理モデルです。未設計のカードは同じ機能を持つ論理回路で補っています。基板全体の配線と、実機での電圧・遅延・駆動能力は未検証です。サンドボックスの遅延と電圧もデータシートに基づくモデル値で、実機を測った値ではありません。ブラウザでは 5 機種の命令を 1 つずつ追えます。入力を変えて計算し直せるのは TD4 と Mini4 です。TTM8・7400sCCP8・X5Y2DP は、登録済みの入力列を観察します。進める順番は[これから](#これから)にまとめています。

## どこから触るか

| 立場 | 最初に開くもの |
| --- | --- |
| はじめて回路を動かす | [まず試す](#まず試す)で「4 ビットカウンタ」の例を開き、`CLK` の「1 回打つ」を押します（画面1） |
| 自分の回路を組む | 「新しい回路」から [NAND を 1 つ](#nand-を-1-つ組む)つなぎます |
| 途中に出る値を確かめる | 「3 ビットのリップルカウンタ」の例で「前の変化」を押し、3 と 4 の間に出る 2 と 0 を見ます（画面2） |
| 族の違う IC をつなぐ | 「LS から HC へつなぐ」の例で、注意の欄を読みます（画面4） |
| バスの競合を調べる | [検証例](#検証例を動かす)の「三状態バス」で `EA`、`EB` を順にオンにし、`BUS` が `Z → 0 → X` と変わるときの駆動元を見ます |
| 値が落ち着かない回路を見る | 「JK ラッチ」の例（画面3）か、検証例の「帰還 NAND」で「1 段進む」を押して `EN` を 1 にし、「末尾まで」で `未整定・Δ512` に移ります（図4） |
| 4030 や CPU カードを触る | [詳しく](#詳しく)の「追加の回路」で参照先を取得し、「4030 · XOR」「7400sCCP8 · 574」「X5Y2DP · OUT」から選びます |
| 命令ごとの信号の変化を追う | 「TD4 · 命令と波形」で「JNC 15」を押し、7・8 行目の CF と PC を見ます（図5） |
| 別の CPU で書き込みの位相を見る | 「7400sCCP8 · 命令と波形」で試験を「全 16 OP」、観測点を「RAM15」にし、「ST 15」の 28〜30 行目を見ます（図7） |
| アナログの答えの桁がどこまで信じられるかを見る | 「LustrousSignal」で「a × b」を選び、乗算 IC を AD633 と AD734A で切り替えます（画面9） |
| Digital で CPU を動かす | [CPU の比較試験](#cpu-の比較試験)で機種を選び、生成した `.dig` を Digital で開きます |
| CPU を追加する | [CPU を登録する](#cpu-を登録する)の順に `emulator/cpu/mini4/` を手本にして書き、`verify-cpu` で確かめます（図8） |
| 回路を JSON で書く | [NAND の JSON](emulator/examples/nand.json) と「詳しく」の「自作回路と波形」を開きます |
| このリポジトリを直す | [開発時の規則](AGENTS.md) と、[回路](work-in-progress/2026-12-16_digital.md#残課題)・[CPU](work-in-progress/2026-12-16_cpu.md#残課題) の残課題を確認します |

## 言葉の早見表

画面と記録に出てくる言葉です。読んでいて迷ったら、ここへ戻ってください。

| 言葉 | 意味 | 画面や出力での見え方 |
| --- | --- | --- |
| 族 | 同じ番号でも作り方が違う IC の仲間分け。74HC、74LS、4000B など | 部品の名前（`74HC161`）と部品欄の「族」 |
| 代表値・最大値 | データシートの遅延の 2 種類の値。typ と max | 基板の上の「遅延」 |
| 遅延は未検証 | 遅延の出典をまだ照合していない部品。値を仮に決めず、そこから先の時間を「不明」とします | 部品の一覧、`9 ns＋不明` のような時刻、波形の `?` |
| 途中の値・直近の整定値 | 変化が伝わっている間に一瞬出る値と、最後に落ち着いた値 | 「数として読む」の欄（画面2） |
| 競合 | 1 本の線に、2 つの出力が違う値を出している状態 | 朱色の二重線と `!` |
| 段（Δ） | 1 つの入力を与えたあと、変化が部品 1 個ぶん先へ伝わるごとに 1 つ進む数え方。秒には換算しません | 検証例の波形の 1 列。サンドボックスでは、同じ時刻の中の順番を `Δ2` のように示します |
| 遷移中 | 変化がまだ伝わっている途中 | 状態欄の「遷移中」。図1の `010` と `000` |
| 整定 | その入力で、どの信号も変わらなくなった状態 | 波形の ✓ と、状態欄の「整定済み」。CSV に残るのはこの値です |
| 未整定 | 512 段進めても変化が止まらない状態 | 検証例の「未整定・Δ512」、サンドボックスの「未整定のため止めました」。CLI は `unsettled` を返し、終了値 1 で止まります（図4） |
| `X` | 0 か 1 か決まらない値。初期値を与えていないとき、同じ線で 0 と 1 がぶつかったとき、届いた電圧を H や L と保証できないときに出ます | 波形と端子の `X`。ぶつかったときは駆動元も表示します |
| `Z` | どの部品も値を出していない、切り離された状態。「浮き」とも書きます | 三状態バスで両方の出力を切ったときの `Z`、サンドボックスの点線 |
| 駆動元 | その線に値を出している部品の出力 | JSON の `drivers`。例は `U1.out` |
| PIN の列 | 出力カードで、ある入力を与えたあとの端子の値。IC の内部で何段かかったかは表示しません | 波形の見出しが `t · PIN` になります |
| 行 | 試験表の 1 行。ある入力の組合せに対して、複数の信号をまとめて確かめたもの | 「10,287 行」「980 行」 |
| 誤配線の検出（負例） | 配線をわざと 1 か所変えて、試験が不一致を出すことを確かめる試験。回路を持たない CPU では ROM の 1 語を変えます | `--negative`、「5 件中 5 件」 |
| 前・後 | CPU の画面で、クロックが 0 の行（前）と、立ち上がったあとの行（後）。1 つの命令はこの 2 行で 1 組です | 波形の見出し `7 前`、`8 後`（図5） |
| 命令モデル | 回路を通さず、命令表から次の PC やレジスタの値を計算したもの | 「実行前後　命令モデル」の欄。Mini4 の値はすべてこれです |
| 回路未定義 | 対応する回路を登録していない信号。架空の端子や遅延は補いません | 「命令モデルの値を表示中 · 回路未定義」 |
| 全列照合・部分照合 | 全列照合は、クロックの前と後のすべての行で 17 出力を期待値と比べます。立ち上がり後の行だけを比べた場合は部分照合と表示します | 「32 行 × 17 出力 一致」、「部分照合（実行後のみ）」 |

## しくみ

サンドボックスでは、IC の中身を [7400SeriesStructure](https://github.com/radiann-kswg/7400SeriesStructure) の仮想 IC から、4000 系の端子を [4000SeriesCollection](https://github.com/radiann-kswg/4000SeriesCollection) から読みます。[ns で動く実行部](emulator/timed.mjs)が、[データシートから写した遅延](emulator/timing.json)の分だけ遅らせて次の線を変えます。遅延の出典がある型番は 81 です。残りの型番を通った変化は、そこから先の時間を「不明」と表示します。

検証例の小回路では、[実行部](emulator/engine.mjs) が同じ段の入力をまとめて読み、次の段で出力を更新します。図1の横軸は信号が伝わる順序を表し、1 段の長さは実時間に換算しません。

![図1　3 ビットカウンタの波形。CLK の立ち下がり後、Q0、Q1、Q2 の順に変わり、出力は 011 → 010 → 000 → 100 と進む](docs/design/images/ripple.png)

出力カードでは、各 Processor の `card.json` から IC と端子の結線を読み、[JSON の部品定義](emulator/packages.json)で動かします。`check` と `compare` では [7400SeriesStructure](https://github.com/radiann-kswg/7400SeriesStructure) の仮想 IC と端子値を照合します。画面で追えるのは入力ごとの端子の値です。[Digital](https://github.com/hneemann/Digital) を使うと、同じ結線と入力列で別のシミュレーターでも期待値を確かめられます。

![図2　出力カードの結線と入力列を、JSON の部品定義、Structures の仮想 IC、外部の Digital の 3 つに渡し、端子の値を突き合わせる](docs/design/images/emulator_map.png)

CPU の試験では、[回路生成部](emulator/logic.mjs) が命令を格納した ROM とレジスタを組み立てます。クロックを進めると、回路内のプログラムカウンタ（PC）が次の命令を選びます。Digital は各時点の PC、レジスタ、出力を試験表の期待値と照合します。

たとえば TD4 の `JNC` は、直前の命令が残した繰り上がりフラグ（CF）が 0 のときに分岐します。図3の上段では 15 に 1 を足して繰り上がり、下段では `OUT 3` で CF が 0 に戻ります。

![図3　TD4 の条件分岐。CF が 1 のときは番地 2 の JNC 15 から 3 に進み、CF が 0 のときは番地 12 の JNC 14 から 14 に飛ぶ](docs/design/images/td4_branch.png)

ブラウザの「TD4 · 命令と波形」では、同じ TD4 の回路を Digital なしで動かします。試験表の 1 行が波形の 1 列で、奇数行がクロックの前、偶数行が立ち上がった後です。命令を選ぶと、その命令の 2 列と前後の値に移ります。操作は[TD4 の命令を追う](#td4-の命令を追う)にあり、図5はそこで最初に見る `JNC 15` です。

変化が止まらない回路もあります。NAND の出力を自分の入力に戻した「帰還 NAND」では、`EN` が 1 の間、`Y` が 1 段ごとに反転し続けます。実行部は 512 段で打ち切り、未整定として止めます。図4の赤い枠がその区間で、✓ の列が最後に整定した値です。

![図4　帰還 NAND の波形。EN が 0 のときは Y が 1 で整定し、EN を 1 にすると Y が 1 段ごとに反転して Δ512 で未整定のまま止まる](docs/design/images/unsettled.png)

## まず試す

### サンドボックスを開く

Node.js 22 以上と Git を使います。動作確認に使った Node.js は 24.16.0 です。追加パッケージと Java は不要です。

```sh
git clone https://github.com/radiann-kswg/7400SeriesEmulator.git
cd 7400SeriesEmulator
git submodule update --init -- structures structure4000 series4000 collection
git -C collection submodule update --init -- seriesK1 seriesVariousDIP
npm run gui
```

1. ブラウザで [http://127.0.0.1:7457/](http://127.0.0.1:7457/) を開き、右上の「例を開く」から「4 ビットカウンタ」を選びます。右の欄の「カウント」は `0100`、十進の 4 です（画面1）。
2. 「スイッチ」の `CLK` で「1 回打つ」を押します。`CLK` が 0 になってから 1 に戻り、カウントが 5 に進みます。
3. 下の「動いた順」に、`CLK` から 25 ns 遅れて `QA` が変わった様子が出ます。「遅延」を「最大値」にすると、データシートの最大値で描き直します。

画面はこのパソコンからのみ開けます。ポートを変える場合は起動前に環境変数 `PORT` を設定します。停止は端末で Ctrl+C です。試験は `npm test` で動かします。

### NAND を 1 つ組む

1. 「新しい回路」を押し、「スイッチ」を 2 回押します。`A` と `B` が並びます。
2. 検索欄に `7400` と入れ、`74x00` を押します。`74HC00` が置かれます。続けて「LED」を押します。
3. 端子の四角を 2 つ続けて選ぶとつながります。`A` と 1 番、`B` と 2 番、3 番と LED をつなぎます。
4. `A` と `B` を 1 にします。9 ns 後に LED が消えます。どちらかを 0 に戻すと点きます。

部品は引っぱって動かせます。部品や線を選ぶと、右に族の選択、線の名前、プルアップ、端子を外すボタンが出ます。取り消しは Ctrl+Z です。回路はこのブラウザに控えが残り、「保存」で JSON に書き出せます。

### 途中の値を読む

「例を開く」から「3 ビットのリップルカウンタ（3 から 4 へ）」を選び、「前の入力」で `CLK=0` の入力に移ってから「前の変化」を押します。

![画面2　リップルカウンタの途中の値。3 から 4 に進む入力の Δ2 では 000 で、途中の値と書かれ、直近の整定値は 011 の 3、この入力の最終結果は 100 の 4 と分けて出る](docs/design/images/sandbox_ripple.png)

いちばん上の大きな数が、見ている時点の値です。3 から 4 に進む間に 2 と 0 が出ますが、「途中の値です」と書き、直近の整定値は 3 のままにします。`100` に着いて初めて 4 に変わります。▲ は、その時点で変わった桁です。自分の回路では、線の名前を上の桁から `Q2 Q1 Q0` のように入れて「並べる」を押します。

落ち着かない回路もあります。「JK ラッチ」の例は、3 入力 NAND の 74HC10 を 2 個組んだものです。

![画面3　JK ラッチの例。EN・J・K がすべて 1 の間、S_n・Q・NQ・R_n が順に反転し続け、1,000 ns の区間が終わっても「まだ動いています」と出る](docs/design/images/sandbox_jk.png)

`EN`・`J`・`K` がすべて 1 の間、`Q` と `NQ` の反転が続きます。`K` を 0 にすると `Q` が 1 で落ち着きます。「論理段だけ」に切り替えると、Δ512 で未整定として止まります。

### 注意を読む

![画面4　LS から HC へつないだ例。注意の欄に、U2 の 1 番は届いた H の電圧を保証できないので X と読む、U1 の 2 番の H は最低 2.5 V、U2 の 1 番は 3.15 V 以上が必要、プルアップか HCT を検討、と出る](docs/design/images/sandbox_mixed.png)

74LS の出力を 74HC の入力につなぐと、H の電圧が足りないおそれがあると知らせ、その H を 74HC の側では `X` と読みます（画面4）。`A` を 0 にすると `M` が H になり、`Y` が `X` に変わります。線 `M` を選んで抵抗を「H へ」にすると、`Y` は 0 に落ち着きます。抵抗の値や立ち上がりの時間は計算していないので、「抵抗値は未確認」と知らせ、`M` が H に上がる時刻は「不明」になります。

注意に出るのは、出力どうしの競合、浮いた入力、未接続の入力、電源電圧の範囲外、族をまたぐ配線の電圧、プルアップの抵抗値、遅延の値がない段です。資料で電圧を確かめていない組は、値をそのまま伝え、そこから先の時刻を「不明」にします。5 V の 74HC は、資料に 5 V の列がないので、4.5 V の列で判定します。つないでいない入力は、TTL の族なら H、CMOS の族なら不定と読みます。

次のことは扱いません。セットアップ時間とホールド時間、最高周波数、出力電流、電源と GND の配線、単安定マルチバイブレータと発振器です。置けない型番は、検索すると理由が出ます。決まりの全体は[設計仕様の「サンドボックス」](docs/design/EMULATOR.md#サンドボックス)にあります。

### 型番の中を見る

置いた IC を選んで「中を開く」を押すと、その型番を動かしているゲートの一覧と、ゲートごとの図が出ます（画面8）。

![画面8　半加算器の 74HC86 で「中を開く」を押したところ。左に XOR が 4 個。右は NAND 4 個に分けた図で、A と B に H、G1 に L、G2 と G3 に H、Y に L の札が付いている。下は 74HC00 の素子の図で、G3 が選ばれ、A に L、B に H が付いている](docs/design/images/sandbox_inside.png)

ここに出るのは、データシートの動きをゲートで表した等価モデルです。実物の IC の中の配線ではありません。図は同じ族の代表例か教材です。どこまで図で追えるかは、ゲートごとに書きます。

| 表示 | 意味 |
| --- | --- |
| 素子図 | そのゲートをトランジスタで描いた図がある |
| 素子層まで | NAND と NOT に分けた図と、その NAND・NOT の素子図がある |
| ゲートまで | 分けた図はあるが、その族の素子図がない |
| 2 入力の例 | 3 入力以上のゲートを、2 入力の図で説明している |
| 2 値の説明例 | `H` と `L` だけの動きの説明。`X`・`Z` のときは模擬の結果と違うことがある |
| 出力段の例 | 開放形や 3 ステートの出力の作りを示す図がある |
| 図なし | その族の図がない。別の族の図では代用しない |

図には、動いた順で見ている時点の `H`・`L`・`X`・`Z` が重なります。同じゲートが何個もあるときは、一覧の行を押すと、その 1 個の値に替わります。素子の図の見出しの `G1`〜`G4` では、分けた図のどの NAND の値を見るかを選べます。

重なるのは部品が読んだ入力と、遅延を除いて求めた出力です。出力の端子の値より先に変わることがあります。素子の電圧と電流は計算していません。MUX、エッジで記憶する回路、3 入力以上のゲートの図には重ねません。ラッチは、一度も開いていないなど中の値が決まらないときに重ねません。

### カードと CPU を開く

カードを開くには、先に参照先を取得します。TD4 と TTM8 の全回路は、これがなくても開けます。

```sh
git submodule update --init -- processor decimalist
git -C decimalist submodule update --init -- structure
```

1. 「例を開く」の「自作 CPU のカード」から「7400sCCP8 acc」を選びます。A レジスタのカードから IC だけを取り出した回路で、書き込む前の `A` は `X` です。
2. `R7`・`R5`・`R2`・`R0` を 1 にして、`ACK` の「1 回打つ」を押します。`A` が `10100101`、十進の 165 になります。`R` を変えても、次に `ACK` を打つまで `A` は変わりません。
3. 基板の下の「論理シンボル」を押すと、入力が左、出力が右に集まった形に変わります（画面5）。

![画面5　7400sCCP8 の A レジスタのカードを論理シンボルで表示。R に 10100101 を入れて ACK を打ったあと、A も 10100101、十進の 165 になっている](docs/design/images/sandbox_symbol.png)

「CPU の全回路」には、TD4・TTM8・7400sCCP8・X5Y2DP があります。検証と同じ入力列が入っています。カードの設計がある所は実際の IC、ほかは理想の論理素子で代えてあり、どれが実際の IC かは、開いたときに基板の上の説明に出ます。7400sCCP8 には、乗算の命令の組は載せていません。「前の入力」で命令をさかのぼれます。ホイールで寄ると、部品の名前と端子が出ます。

![画面6　TD4 の全回路。論理素子 258 個が、入力から出力へ左から右に並び、H の部品は金色、L は青灰色。右の欄に PC 15、A 8、B 9 と出る](docs/design/images/sandbox_cpu.png)

論理素子の数は、実際の基板の IC の数ではありません。`clk` と `pmem` の 2 枚は、模擬できない IC があるので選べず、一覧に理由が出ます。

### 検証例を動かす

画面上部の「検証例と CPU」で [http://127.0.0.1:7457/examples](http://127.0.0.1:7457/examples) を開きます。カウンタ・三状態バス・NAND・帰還 NAND と、TD4・TTM8・Mini4 の「命令と波形」は、サブモジュールを取得しなくても動きます。

1. 「3 ビットカウンタ」の初期値は `011` です。「1 段進む」を 3 回押します。クロックが下がり、`Q0`、`Q1` の順に 0 になります。表示は `000` で、まだ「遷移中」です。
2. 「整定まで」を押すと `Q2` が 1 になり、`100` で止まります。波形の ✓ は、その入力で変化が止まった列です。

タブは 12 です。回路が 7 つ、「命令と波形」が TD4・TTM8・7400sCCP8・X5Y2DP・Mini4 の 5 つです。「4030 · XOR」「7400sCCP8 · 574」「X5Y2DP · OUT」と、7400sCCP8・X5Y2DP の「命令と波形」は、[詳しく](#詳しく)の「追加の回路」で参照先を取得してから開きます。

### TD4 の命令を追う

検証例の画面で「TD4 · 命令と波形」を開きます。波形の見出しの数字は試験表の行で、「前」がクロックの立ち上がる前、「後」が立ち上がった後です。

1. 「JNC 15」を押します。波形の 7・8 行目に移り、「実行前後」に PC 2 → 3、CF 1 → 0 と表示されます。直前の `ADD A, 1` が CF を 1 にしたので、分岐せず次の番地に進みます（図5）。
2. 「JNC 14」を押すと 27・28 行目に移ります。こちらは直前の CF が 0 なので、PC は 12 から 14 に飛びます。
3. 「命令を選択」で `PC 3 · IN A` を選び、`IN` を 9 から 5 に変えます。その行から先を計算し直し、10 行目の A と最後の OUT が 5 になります。「初期状態」を押すと元の例に戻ります。

![図5　TD4 の命令と波形。一覧で 7・8 行目の JNC 15 を選ぶと波形の同じ 2 列が選ばれ、実行前の CF が 1 なので PC は 2 から 3 に進み、CF は 0 に戻る](docs/design/images/td4_trace.png)

「← 戻る」「次の列 →」と左右の矢印キーで 1 列ずつ、「次の命令へ」で 1 命令ずつ動きます。右上の「32 行 × 17 出力 一致」は、全 32 行で PC・A・B・OUT・CF の 17 本が手計算の期待値と合っているという表示です。入力を変えると「入力・実行履歴を変更済み」に変わります。回路の欄に出るのは ROM、加算器、レジスタなどの論理の値で、基板の端子や遅延は扱いません。

「最後に実行してからの命令数」は、番地ごとに何命令前に実行したかを並べます。直前に終えた命令が 0 で、まだ通っていない番地は「未実行」です。行を押すと、その命令の波形に移ります。

![画面7　TD4 で JNC 14 を選んだところ。完了した 12 命令のうち、番地 11 の OUT 3 が 0 命令前、番地 0 の MOV A, 15 が 11 命令前で、番地 12 から 15 は未実行](docs/design/images/cpu_elapsed.png)

### 4 機種の命令と波形を開く

TTM8・7400sCCP8・X5Y2DP の「命令と波形」は、Digital と同じ試験表（bench v1）の入力列だけを画面の回路に渡し、出力の全列を期待値と比べます。TD4 を含めた 4 機種 5 組が、同じ画面と同じ操作で並びます。TTM8 は追加の取得なしで開けます。7400sCCP8 と X5Y2DP は、[詳しく](#詳しく)の「追加の回路」で参照先を取得し、7400sCCP8 では Python 3.10 以上も使います。

![図6　4 機種の命令と波形。TD4、TTM8、7400sCCP8 の乗算と全 16 OP、X5Y2DP の 5 組 980 行が全列で一致し、組ごとの負例は最初の不一致の行・信号・期待値と実際値で止まる。画面では試験、観測点、BANK を選べる](docs/design/images/cpu_machines.png)

1. 「7400sCCP8 · 命令と波形」を開き、「試験」を「全 16 OP」にします。乗算の試験に戻して End を押すと、558 行目で OUT 1 が `01h`、OUT 0 が `43h` になります。
2. 観測点の欄（初期値は「制御・レジスタ」）で「RAM15」を選びます。波形は CLK・Q0・Q1・WRn0・OSTBn0 と、RAM15 の 8 ビットに絞られます。
3. 「命令を選択」で `25–32　PC 02h · ST 15` を選びます。25〜32 行目に移り、「実行前後」に PC 2 → 3、RAM15 00h → 03h と表示されます（図7）。

![図7　7400sCCP8 の命令と観測点。ST 15 を選ぶと 25〜32 行目に移り、T2 に当たる 28・29 行で WR_n が L、T3 の 30 行で RAM15 に 03h が入り、32 行で PC が 2 から 3 に進む](docs/design/images/sccp8_trace.png)

1 命令は T0〜T3 の 4 位相で、各位相がクロックの 2 行に当たります。Q1Q0 は 00 → 01 → 11 → 10 と 1 ビットずつ変わります。波形は 40 列ずつ表示し、左右の矢印キーと Home・End で移ります。ほかの 2 機種では次の箇所を見ます。

| 機種 | 選ぶもの | 見えること |
| --- | --- | --- |
| TTM8 | 命令のボタン「JNZ 27h」「CALL 3Ch」「RET」 | CF 1・ZF 0 で PC が 21h → 27h。CALL で 30h → 3Ch と SP FFh → FEh、RET で 3Fh → 33h と SP FEh → FFh |
| X5Y2DP | 「BANK」と、命令の一覧の `OUT` | 13・14 行目で 99 ＋ 01 の表示が 00、OC と VALID が 1。21 行目の RST で VALID が 0、表示の駆動端は Z、桁と OC は保持 |

ALU・RAM・乗算など、まだ回路にしていない部分は命令モデルの値です。範囲は各機種の `manifest.json` の `blocks` に書いてあります。任意の ROM の編集、ローダからの書き込み、実機の遅延と電気特性は扱いません。

### CPU の比較試験

**最初の 1 機種には TD4 を使います。** 上の手順で取得したリポジトリのルートから、別の端末で実行できます。ブラウザのサーバーを起動しておく必要はありません。

1. [Digital v0.31 の公式配布物](https://github.com/hneemann/Digital/releases/tag/v0.31) をリポジトリの外に展開します。`Digital.jar` と `lib` があるフォルダを環境変数 `DIGITAL_HOME` に指定し、Java を PATH または `DIGITAL_JAVA` で指定します。試験には Temurin 21 を使いました。
2. 下のコマンドで Digital のソースの版を揃え、TD4 の試験を実行します。TD4 と TTM8 には Python や KiCad は不要です。

```sh
git submodule update --init -- upstream/digital
node emulator/cli.mjs cpu td4
```

`td4 32 rows Digital PASS` と表示されたら、回路と試験表を収めた **`.temp/cpu/td4.dig`** を Digital で開きます。英語表示では **Run → Run Tests** で同じ試験を再実行できます。ファイルは再生成時に上書きするため、手を加える場合は先に別名で保存してください。

<details>
<summary><b>図3を手動で再現する</b>　TD4 の入力、リセット、分岐の見方</summary>

1. `IN3` から `IN0` を `1001`（十進の 9）にします。各信号の末尾 0 が最下位ビットです。
2. `CLK` が 0 の間に `RST` を 1 にし、`CLK` を 0 → 1 → 0 と一周させてから `RST` を 0 に戻します。
3. リセット解除後、1 回目の立ち上がりで A が 15、2 回目で A が 0、CF が 1 になります。3 回目で PC が 2 から 3 に進みます。
4. そのまま進めると、12 回目で PC が 12、CF が 0 になります。13 回目で PC が 14 に飛びます。

</details>

#### 機種ごとの試験

`cpu` の後に表の対象名を指定します。7400sCCP8 は乗算と命令別の試験を別ファイルに出力します。各ファイルは `.temp/cpu/` に保存されます。

| 対象名 | Digital で開くファイル | 行数 | 確認できること |
| --- | --- | ---: | --- |
| [`td4`](emulator/trainers.mjs) | `td4.dig` | 32 | 全 12 命令。図3の 2 通りの分岐と、出力の変化 10 → 3 → 9 |
| [`ttm8`](emulator/trainers.mjs) | `ttm8.dig` | 38 | 全 16 命令。CALL で番地 `30h` から `3Ch` に飛び、RET で `33h` に復帰 |
| [`7400sccp8`](emulator/sccp8.mjs) | `sccp8_mul.dig` | 558 | 13 × 11 を 67 命令で計算。OUT 1 の `01h` と OUT 0 の `43h` を十進の各桁として読むと 0143 |
| [`7400sccp8`](emulator/sccp8.mjs) | `sccp8_ops.dig` | 174 | 全 16 種のオペコード。4 位相のうち T2 で書き込み、T3 終端で PC やレジスタを更新 |
| [`x5y2dp`](emulator/x5y2dp.mjs) | `x5y2dp.dig` | 178 | 99 ＋ 01 で 00 と桁上がりを表示。リセットで値を保持したまま消灯。不正命令では出力を更新せず停止 |

TD4 と TTM8 の期待値は命令表から手で求めました。7400sCCP8 は [命令モデルと構造モデル](emulator/reference.py)、X5Y2DP は命令モデルと表示モデルが比較の基準です。TTM8 の JNZ は説明書の表と本文で条件が異なるため、本文の 8.5 節に従いゼロフラグが 0 のときに分岐させています。[各機の出典・仮定・検証範囲](work-in-progress/2026-12-16_cpu.md)も参照してください。

#### 4 機種をまとめて試す

7400sCCP8 には Python 3.10 以上を使います。下の手順で必要な参照先を取得し、正常な回路に続いて、各回路の配線を 1 か所ずつ変えたときに不一致を検出できるか確かめます。

```sh
git submodule update --init -- upstream/digital collection structures processor decimalist
git -C decimalist submodule update --init -- structure
node emulator/cli.mjs cpu --negative
```

成功時の最終行は `5 suites, 980 rows, 5 negative tests` です。正常な回路だけを試す場合は `--negative` を外します。

#### 7400sCCP8 の PC カード草案を試す

上記の環境と、隣の作業コピーにある `7400SeriesProcessor/hw/cards/pc/card.json` を使う任意試験です。固定した Processor から命令の期待値を取り、指定した JSON から PC の結線だけを読みます。

```sh
node emulator/pc-check.mjs ../7400SeriesProcessor/hw/cards/pc/card.json
```

Digital で `.temp/cpu/pc_card.dig` を開くと、74161 が 2 個と 74573 が 1 個あります。`RST_n` を一度 L にしてから H に戻し、`PC_LD_n` と `PC_EN` を H にして PCK を進めます。16 回目の立ち上がりで下位の 4 ビットが 0 に戻り、PC4 が 1 になります。

同じ結線で乗算を実行する `pc_mul.dig` と、全 16 OP を含む `pc_ops.dig` も出力します。[検証記録](work-in-progress/2026-12-16_pc.md) の件数は通常の 980 行と別に集計しています。論理モデルは HC と F の電圧差やローダ切り替え時の遅延を扱いません。

#### 7400sCCP のローダと交換用 I/O、16 bit の機能案を試す

上記の Digital 環境で、リポジトリ直下から実行します。後者は collection、structures、processor の参照も確認します。

```sh
node emulator/loader-check.mjs
node emulator/exchange-check.mjs
```

ローダの停止と再開、8 番の選択、9・A 番の比較、16 bit の左右シフトと部分積の保存を、[機能回路と誤配線の対照試験](work-in-progress/2026-12-18_exchange.md)で確認します。既存の CPU 比較とは別に実行します。

### LustrousSignal を机上で試す

画面上部の「LustrousSignal」で [http://127.0.0.1:7457/lustroussignal](http://127.0.0.1:7457/lustroussignal) を開きます。サブモジュールを取得しなくても動きます。

1. 開いたときの式は 2(a − b)、a は 0.75、b は 0.25 です。十進の層はちょうど `1` で、灯は「正確」です。アナログの層は、誤差の幅から信じてよい桁だけを点けます。「実物の位置」を「上の端」にすると `1.0` の 2 桁になります（画面9）。
2. 「a × b」を選び、a と b を 0.5 にします。乗算 IC が AD633 の最大値では先頭の桁も決まらず、数字が消えます。AD734A にすると `0.25` が点きます。
3. 「配線の誤り」を「尺度が半分」にすると、差が誤差の幅を超え、アナログの層が止まります。「届く答え」を「前の試行の答え」にすると、古い答えを採らずに消灯します。
4. 下の「入力した順の電卓」で `1 ÷ 3 × 3` を計算すると、途中は `333.33333 m` で「丸め」、最後はちょうど `1` で「正確」に戻ります。

![画面9　LustrousSignal の画面。2(a − b) の答えが、十進の層では 1、アナログの層では 1.0 と並び、差 +0.00502 が誤差の幅 ±0.00502 の端にある。下の電卓は 1 ÷ 3 × 3 がちょうど 1](docs/design/images/lustroussignal.png)

机上のモデルで、実機の精度ではありません。抵抗・時定数・A/D の幅は仮定です。単位、電力、対数・指数、手順部はまだ扱いません。前提は[設計仕様](docs/design/EMULATOR.md#lustroussignal-の模擬画面)にあります。

## CPU を登録する

4 ビットの PC・A・B・IN・OUT と 1 ビットの CF で表せる CPU は、`emulator/cpu/<id>/` に JSON を置くと、画面のタブと検証コマンドに加わります。実行部や画面に機種別の処理は足しません。登録例の [Mini4](emulator/cpu/mini4/manifest.json) は、この手順を確かめるために用意した独自の命令セットです。

![図8　CPU の登録。emulator/cpu/<id>/ に manifest.json、isa.json、program/demo.json、tests/demo.json と、TD4 だけ circuit を置き、verify-cpu で全行の照合と負例の検出を確かめると、TD4・TTM8・7400sCCP8・X5Y2DP・Mini4 の 5 つのタブに並ぶ](docs/design/images/cpu_register.png)

| 順 | 置くもの | 書くこと |
| --- | --- | --- |
| 1 | `manifest.json` | フォルダー名と同じ `id`、表示名、出典と版、ブロックごとの対応範囲（回路・命令モデル・未対応） |
| 2 | `isa.json` | 命令、入出力の幅、クロックの位相、仮定と出典 |
| 3 | `program/demo.json` | ROM と入力列 |
| 4 | `tests/demo.json` | プログラムとは別に求めた期待値と、最初の負例 |
| 5 | `circuit/logic.json`、`circuit/taps.json` | 回路があるときだけ置きます。`manifest.json` の `circuit` を `"logic"`、`blocks` の PC・A・B・OUT・CF・ROM・ALU を「回路」にし、部品と観測点、レジスタの各ビットに当たるネットを書きます。負例は ROM の語の代わりに、配線（`net` と `drive`）で指定します |

```sh
node emulator/cli.mjs verify-cpu --help
node emulator/cli.mjs verify-cpu mini4 --negative
```

1 行目は同じ手順を表示します。2 行目の出力が `全列一致 16 行 × 17 出力 負例検出　行 6 A1　期待 0　実際 1` で終われば成功です。負例では、回路がある機種は配線を 1 か所、無い機種は ROM の 1 語を変え、照合が止まることを確かめます。`npm run gui` を起動し直すと、タブに「Mini4 · 命令と波形」のように並びます。

- 回路を持たない機種は命令モデルの値だけを表示し、回路の欄に「命令モデル（回路未定義）」と出します。
- クロックの立ち上がり後の行だけに期待値がある試験は「部分照合」と表示し、全列照合と区別します。
- 読み込むのは決まった名前の JSON だけです。登録からスクリプトは実行しません。
- TTM8・7400sCCP8・X5Y2DP は 3 バイト命令や 4 位相を使うため、add4 v1 では表せません。`format` を `"bench"` にした固定試験（bench v1）として登録し、`circuit` で既設の回路（`trainers.mjs#ttm8`、`sccp8.mjs#sccp8`、`x5y2dp.mjs#x5y2dp`）を名前で指します。名前は決まった一覧から選び、それ以外のファイルは読みません。[4 機種の記録](work-in-progress/2026-12-21_phase4.md)にまとめています。

## これから

2026 年 12 月 24 日から、主役はサンドボックスです。検証例は、照合済みの回路と CPU を同じ条件で動かし続けるために残します。[設計仕様](docs/design/EMULATOR.md)で決めた 5 つの段階は、すべて実装しました。

![図9　Phase 1 の部品定義から、TD4、追加手順、対象拡張、JK ラッチまでの 5 段階と、段階ごとに最初に確かめる操作](docs/design/images/phases.png)

| 段階 | できるようになること | 状態 |
| --- | --- | --- |
| [サンドボックス](https://github.com/radiann-kswg/7400SeriesEmulator/issues/11) | IC を置いて配線し、ns の遅延、途中の値、配線の注意を見る | 実装済み。[検証記録](work-in-progress/2026-12-24_sandbox.md) |
| [Phase 1　部品定義](https://github.com/radiann-kswg/7400SeriesEmulator/issues/2) | 論理ゲート、フリップフロップ、IC 6 種を JSON の定義で動かす。整定しない波形も末尾まで追える | 実装済み。[検証記録](work-in-progress/2026-12-21_phase1.md) |
| [Phase 2　TD4](https://github.com/radiann-kswg/7400SeriesEmulator/issues/3) | 波形の列を選ぶと、その変化を起こした命令と、分岐を決めた CF を確かめられる | 実装済み。[検証記録](work-in-progress/2026-12-21_phase2.md) |
| [Phase 3　追加手順](https://github.com/radiann-kswg/7400SeriesEmulator/issues/6) | 新しい CPU を、実行部や画面に機種別の処理を足さずに登録して検証できる | 実装済み。[検証記録](work-in-progress/2026-12-21_phase3.md)、[再点検](work-in-progress/2026-12-21_phase3-review.md) |
| [Phase 4　対象拡張](https://github.com/radiann-kswg/7400SeriesEmulator/issues/5) | TTM8・7400sCCP8・X5Y2DP でも、命令と回路の観測点を切り替えられる | 実装済み。[検証記録](work-in-progress/2026-12-21_phase4.md) |
| [Phase 5　JK ラッチ](https://github.com/radiann-kswg/7400SeriesEmulator/issues/4) | 3 入力 NAND を組んだ JK ラッチで、反転が続く場合、X のまま落ち着く場合、正常に保持する場合を見分けられる | 実装済み（サンドボックスの例）。[検証記録](work-in-progress/2026-12-24_sandbox.md) |

Phase 4 の 3 機種は、登録済みの入力列を観察する範囲です。任意の ROM と、ローダからの書き込みは含めていません。TTM8・7400sCCP8・X5Y2DP は観察だけにし、入力や配線を変えて試すときはサンドボックスで組みます。

7400 シリーズで作る鑑賞用の CPU は 7400sCCP8 です。TD4・TTM8・X5Y2DP は比較と教材のために残します。7400sCCP16 は 2027 年 1 月 1 日にアナログ・ディジタル両対応の CPU [LustrousSignal](https://github.com/radiann-kswg/LustrousSignalProcessor) へ変わったので、CPU の一覧に足す予定を取りやめました。LustrousSignal は 7400 の CPU とは[別の画面](#lustroussignal-を机上で試す)で扱います。

このあとは、遅延を照合した型番を増やし、[7400sCCP8 の自己診断ベンチ](https://github.com/radiann-kswg/7400SeriesEmulator/issues/8)と [IEEE-488 風ハンドシェイクのベンチ](https://github.com/radiann-kswg/7400SeriesEmulator/issues/10)に進みます。作った回路を 1 個の部品として使い回す階層化も、サンドボックスの動作が安定してから加えます。任意の KiCad 図の読み込みは、同じ時期に検討し直します。Digital 形式との往復編集は範囲外です。

## 詳しく

見出しを開くと、その項目の説明が出ます。

<details>
<summary><b>追加の回路</b>　4030 と自作 CPU の出力カードを検証例の画面で動かす</summary>

リポジトリのルートで、試したい回路のコマンドだけを実行します。参照を変更したら `npm run gui` でサーバーを起動し直します。

```sh
# 4030
git submodule update --init -- series4000

# 7400sCCP8
git submodule update --init -- collection structures processor

# X5Y2DP
git submodule update --init -- collection structures decimalist
git -C decimalist submodule update --init -- structure
```

| 回路 | 操作 | 観察すること |
| --- | --- | --- |
| 4030 · XOR | 初期状態で `I0`、`I1` を順にオンにする | 2 入力が違うときだけ `Y0` が 1 になり、残りの 3 回路は変わりません |
| 7400sCCP8 · 574 | 「次の入力」で取り込み、`OE_n` を 1 にしてから 0 に戻す | 出力が `A5`（16 進）から全端子 `Z` になり、保持していた `A5` に戻ります |
| X5Y2DP · OUT | 「次の入力」で取り込み、クロックを動かさずに `CLR` を 1 にする | `VALID` が 0 に戻り、2 桁の値と桁上がり `O_C` は残ります。表示側の `SH0_n` と `SH1_n` は個別に操作できます |

波形の列を選ぶと、その時点の回路に戻ります。整定した列で入力を変えると、以後の履歴を置き換えます。「CLK 1 周期」はクロックを反転して元に戻します。最大 128 入力ステップで、「初期状態」を押すと元の例に戻ります。

</details>

<details>
<summary><b>自作回路と波形</b>　JSON の書き方、CLI、CSV 出力</summary>

```sh
node emulator/cli.mjs run emulator/examples/ripple.json
node emulator/cli.mjs run emulator/examples/bus.json --csv
```

[回路例](emulator/examples/) の `inputs` は外部入力名、`parts` は部品、`events` は入力の変更列です。省略した入力は前の値を保ちます。部品の `ref` は一意にし、ネット名は英字で始めて英数字と下線を使います。

| モデル | `in` の順序 | 動作 |
| --- | --- | --- |
| `NAND` / `XOR` | A, B | 2 入力の否定論理積 / 排他的論理和 |
| `NOR` / `OR` | A, B | 2 入力の否定論理和 / 論理和 |
| `TRI` | D, EN | EN が 0 のとき Z |
| `OC` | D | D が 0 なら 0、1 なら Z。プルアップの例は `"pulls":{"BUS":1}` |
| `DFF` | D, CLK | 立ち上がりで取り込む |
| `DFF_EN` | D, CLK, G1, G2, CLR | CLR が 1 なら非同期クリア。G1 と G2 がともに 0 のとき立ち上がりで取り込む |
| `TFF_FALL` | CLK | 立ち下がりで反転する |

順序回路の初期値 `initial` を省くと X です。X は不明、Z はどこからも駆動されていない状態です。512 段で整定しない場合は `unsettled` と途中の変化を JSON で返します。

サンドボックスの「保存」も同じ形に項目を足した JSON です。足した項目は[設計仕様](docs/design/EMULATOR.md#保存形式)にあります。検証例の画面の「JSON」と「CSV」、CLI の標準出力と `--csv` で同じ形式を使えます。JSON には変化と駆動元、CSV には各入力の整定値が残ります。図1の途中の `000` は JSON で追えます。「帰還 NAND」で「末尾まで」を押すと、反転が続く `未整定・Δ512` に移ります。非収束時は CSV を無効にし、CLI は `--csv` を付けても JSON を返して終了値 1 で止まります。

</details>

<details>
<summary><b>回路の照合</b>　サブモジュール、対象名、Python と KiCad、端子の記録</summary>

IC・出力カード・回路例をローカルで検査する手順です。サブモジュールは [.gitmodules](.gitmodules) から必要なものを選んで取得します。各参照先の役割は [参照元一覧](THIRD_PARTY.md) にあります。

```sh
git submodule update --init -- collection structures series4000 structure4000 processor decimalist
git -C decimalist submodule update --init -- structure
node emulator/cli.mjs check
node emulator/check.test-integration.mjs
```

| 指定名 | 試験対象 | 必要な参照と追加環境 |
| --- | --- | --- |
| `74x00` | 4 回路の NAND | collection、structures |
| `4030` | 端子表を基にした 4 回路の XOR | series4000 |
| `reg8_574` | [7400sCCP8](https://github.com/radiann-kswg/7400SeriesProcessor) の出力と OUT 0 の 256 値 | collection、structures、processor、Python |
| `out` | [X5Y2DP](https://github.com/radiann-kswg/7400SeriesDecimalistProcessor) の出力、99＋01 とリセット | collection、structures、decimalist、decimalist/structure |
| `xor_from_nand` | 74 系の KiCad 図の NAND 4 個で構成した XOR | collection、structures、Python、KiCad CLI |
| `tg_mux` / `tg_latch` | 4000 系の KiCad 図の伝送ゲートの双方向導通と保持 | series4000、structure4000、Python、KiCad CLI |

Python 3 の実行ファイルは `PYTHON`（既定は Windows で `py`、ほかは `python3`）、KiCad CLI は `KICAD_CLI` または PATH で指定できます。

`check` に対象名を付けると、その回路だけを試せます。`trace` は `74x00`、`reg8_574`、`out` に対応し、参照した版、部品、駆動元の端子を JSON に記録します。

```sh
node emulator/cli.mjs check 4030
node emulator/cli.mjs trace reg8_574 --csv
node emulator/cli.mjs trace out
```

</details>

<details>
<summary><b>Digital の比較試験</b>　公式配布版の準備、誤配線の検出、終了値</summary>

「回路の照合」で必要な参照先を取得し、[CPU の比較試験](#cpu-の比較試験)と同じ環境変数を設定します。下の手順では Digital のソースの版を揃えてから、十進出力カード単体、続いて IC・出力カード・回路例の 8 組を照合します。

```sh
git submodule update --init -- upstream/digital
node emulator/cli.mjs compare out
node emulator/cli.mjs compare --negative
```

Windows の既設パイロット環境は `%USERPROFILE%\AppData\Local\7400-Digital-Pilot` から自動検出します。別の場所に置いた場合は `DIGITAL_PILOT` を指定します。

[上流の参照版と作業状態](emulator/compare.mjs)、[JAR と使用する DIL 定義の SHA-256](emulator/fixture.mjs) を確認します。自作の結線と試験表を一時ファイルに書き、Digital を別プロセスで実行します。`compare` は成功した一時ファイルを削除します。`cpu` は合格した回路と試験表を `.temp/cpu/` に残します。失敗時はエラーに表示されたパスを確認してください。

- `compare --negative` は `reg8_574`、`out`、`tg_mux` の結線をメモリ上で変更します。正常な結線が合格し、変更後に値の不一致を検出したときに成功とします。
- Digital の小文字の `x` は比較から外す印です。初期値が未定の先頭行の一部に限って使い、Z は期待値として照合します。不明値 X と非収束はローカルで検査します。
- 4030 は Digital の汎用 XOR、伝送ゲートは TransGate を使います。試験対象の詳細は [検証記録](work-in-progress/2026-12-16_digital.md) にあります。
- 終了値は `0` が成功、`1` が失敗・非収束、`2` が依存不足・参照版不一致などによる未実行です。

</details>

<details>
<summary><b>ディレクトリ構造</b>　実行部、試験、図の再生成</summary>

| 場所 | 役割 |
| --- | --- |
| [`emulator/`](emulator/) | CLI、論理回路の実行部、カードの読み込み、比較試験 |
| [`emulator/timed.mjs`](emulator/timed.mjs)・[`catalog.mjs`](emulator/catalog.mjs) | サンドボックスの実行部（ns と Δ）と、部品の一覧・遅延と電圧の引き当て |
| [`emulator/parts.json`](emulator/parts.json)・[`timing.json`](emulator/timing.json) | 族の条件、4000 系などの組み立て、出典つきの遅延 |
| [`emulator/inside.mjs`](emulator/inside.mjs) | 型番の中のゲートと、上流の図の対応 |
| [`emulator/sandbox.mjs`](emulator/sandbox.mjs)・[`observe.mjs`](emulator/observe.mjs) | 回路の編集と、途中の値・整定値の読み分け |
| [`emulator/elapsed.mjs`](emulator/elapsed.mjs) | 最後に実行してからの命令数 |
| [`emulator/cpu.mjs`](emulator/cpu.mjs) | 機種の選択、Digital の起動、誤配線の試験 |
| [`emulator/cpu/`](emulator/cpu/) | ブラウザで追う CPU の登録（TD4、Mini4）と、[登録の読み込み](emulator/cpu/registry.mjs) |
| [`emulator/phase.mjs`](emulator/phase.mjs) | 登録した CPU の実行、期待値との照合、入力の変更 |
| [`emulator/verify_cpu.wl`](emulator/verify_cpu.wl) | Wolfram Language で桁補正、分岐、乗算などの式を確認 |
| [`emulator/ui/`](emulator/ui/) | サンドボックス（`sandbox.*`・`terminal.css`・`fonts/`）と検証例の画面 |
| [`emulator/test/`](emulator/test/) | 単体試験。サブモジュールがないときは、IC を使う試験だけを飛ばします |
| [`docs/design/images/`](docs/design/images/) | README の図・画面の画像と作り直す手順 |
| [`work-in-progress/`](work-in-progress/) | 試験に使った版、検証結果、残課題 |

任意の KiCad 図の読み込みと、Digital 形式との往復編集には対応していません。

</details>

## ライセンス

MIT License（[LICENSE](LICENSE)）。

**創作ロールプレイプロンプトは、このリポジトリの MIT ライセンスの対象に含みません。** [`SOUL.md`](SOUL.md) は CC BY-NC 4.0 です。条件は [ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) にあります。

**Digital と各サブモジュールにはそれぞれの利用条件が適用されます。** Digital の JAR と公式回路ライブラリは同梱しません。サンドボックスの遅延と電圧は各社のデータシートから写した数値で、文書名と版、頁を部品ごとに記録しています。画面の書体 3 種（患者長ひっくさんのマルミーニャ・でんきチップ・ヘッドアップデイジー）は MIT License の対象に含まず、それぞれの利用条件に従います。[参照元とライセンスの扱い](THIRD_PARTY.md) を参照してください。

ラストラステクニカ・インストゥルメントのロゴ（[`docs/brand/`](docs/brand/README.md)）はこのリポジトリの MIT License の対象に含まず、[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.ja) で提供します。

---

**管理者**　radiann-kswg<br>
**最終更新**　2026 年 12 月 24 日
