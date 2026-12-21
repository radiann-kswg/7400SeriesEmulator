# 7400 シリーズ汎用 IC Emulator

**7400 系・CMOS 4000 系の論理回路と、自作 CPU の動作を確かめるシミュレーターです。ブラウザで信号の変化を追い、Digital で 4 機種の CPU にプログラムを実行させられます。**

[ブラウザで試す](#まず試す)なら、3 ビットのカウンタを 3 から 4 に進めてみてください。下位ビットから順に切り替わるため、途中で一度だけ出力が全部 0 になります。[Digital で CPU を試す](#cpu-の比較試験)なら、TD4 の繰り上がりが次の命令の行き先をどう変えるか、図3と見比べられます。

![図1　3 ビットカウンタの波形。CLK の立ち下がり後、Q0、Q1、Q2 の順に変わり、出力は 011 → 010 → 000 → 100 と進む](docs/design/images/ripple.png)

## できること

| やりたいこと | ここにあるもの | 入口 |
| --- | --- | --- |
| 信号が伝わる順番を見る | 3 ビットカウンタ、三状態バス、2 入力 NAND とその帰還回路。入力を変えて波形を 1 段ずつ戻したり進めたりできます | [まず試す](#まず試す)、[回路例](emulator/examples/) |
| IC の端子と動作を確かめる | `74x00` の NAND と `4030` の XOR。各 IC の 8 入力を 256 通り試します | [端子表の読み込み](emulator/pins.mjs)、[試験パターン](emulator/cases.mjs) |
| 自作 CPU の出力を追う | 7400sCCP8 の 8 ビット出力と、X5Y2DP の十進 2 桁・桁上がり・出力有効信号 | [出力カードの読み込み](emulator/cards.mjs)、[操作手順](#どこから触るか) |
| CPU のプログラムを実行する | TD4 の分岐、TTM8 のサブルーチン、7400sCCP8 の乗算、X5Y2DP の桁上がりと表示を Digital で確認します | [CPU の比較試験](#cpu-の比較試験)、[検証記録](work-in-progress/2026-12-16_cpu.md) |
| 回路図と動作モデルを照合する | KiCad の回路図から取り出した NAND 4 個の XOR、伝送ゲートの切り替えと保持 | [回路図の読み込み](emulator/reference.py)、[照合方法](emulator/patterns.mjs) |
| 誤配線を検出できるか試す | 同じ入力と期待値を外部の Digital に渡し、配線を変えた例で不一致が出ることも確かめます | [比較試験](emulator/compare.mjs)、[試験記録](work-in-progress/2026-12-16_digital.md) |

2026 年 12 月 21 日に Digital v0.31 で[再確認した結果](work-in-progress/2026-12-21_phase1.md)です。1 行は、ある入力の組合せに対して複数の信号をまとめて確認したものです。

| 試験 | 回路 | 一致した行数 | 検出した誤配線 |
| --- | ---: | ---: | ---: |
| [IC・出力カード・回路例](work-in-progress/2026-12-16_digital.md) | 8 組 | 10,287 行 | 5 件中 5 件 |
| [CPU の命令列](work-in-progress/2026-12-16_cpu.md) | 4 機種・5 組 | 980 行 | 5 件中 5 件 |

CPU は命令を実行する論理モデルです。未設計のカードは同じ機能を持つ論理回路で補っています。基板全体の配線と、実機での電圧・遅延・駆動能力は未検証です。

## 今後の設計

[回路観察と CPU 定義の設計仕様](docs/design/EMULATOR.md)の順に進めます。Phase 1 で部品を JSON 化し、Phase 2 で TD4 の分岐と波形を対応づけます。Phase 3 は CPU の登録・検証手順、Phase 4 は 3 機種への展開、Phase 5 は 3 入力 NAND を組んだ JK ラッチです。ブラウザでの命令実行は計画段階です。[Phase 1 の検証記録](work-in-progress/2026-12-21_phase1.md)に試験の範囲をまとめています。

## どこから触るか

| 立場 | 最初に開くもの |
| --- | --- |
| はじめて回路を動かす | [まず試す](#まず試す)で画面を開き、「3 ビットカウンタ」で図1の `000` を探します |
| バスの競合を調べる | 「三状態バス」で `EA`、`EB` を順にオンにし、`BUS` が `Z → 0 → X` と変わるときの駆動元を見ます |
| 4030 や CPU カードを触る | [詳しく](#詳しく)の「追加の回路」で参照先を取得し、「4030 · XOR」「7400sCCP8 · 574」「X5Y2DP · OUT」から選びます |
| CPU の動作を追う | [CPU の比較試験](#cpu-の比較試験)で機種を選び、生成した `.dig` を Digital で開きます |
| 自分の回路を試す | [NAND の JSON](emulator/examples/nand.json) と「詳しく」の「自作回路と波形」を開きます |
| このリポジトリを直す | [開発時の規則](AGENTS.md) と、[回路](work-in-progress/2026-12-16_digital.md#残課題)・[CPU](work-in-progress/2026-12-16_cpu.md#残課題) の残課題を確認します |

## しくみ

小回路では、[実行部](emulator/engine.mjs) が同じ段の入力をまとめて読み、次の段で出力を更新します。図1の横軸は信号が伝わる順序を表し、1 段の長さは実時間に換算しません。

出力カードでは、各 Processor の `card.json` から IC と端子の結線を読み、[JSON の部品定義](emulator/packages.json)で動かします。`check` と `compare` では [7400SeriesStructure](https://github.com/radiann-kswg/7400SeriesStructure) の仮想 IC と端子値を照合します。画面で追えるのは入力ごとの端子の値です。[Digital](https://github.com/hneemann/Digital) を使うと、同じ結線と入力列で別のシミュレーターでも期待値を確かめられます。

![図2　出力カードの結線と試験条件を、Structures を使うローカル試験と外部の Digital に渡し、端子の値を確かめる](docs/design/images/emulator_map.png)

CPU の試験では、[回路生成部](emulator/logic.mjs) が命令を格納した ROM とレジスタを組み立てます。クロックを進めると、回路内のプログラムカウンタ（PC）が次の命令を選びます。Digital は各時点の PC、レジスタ、出力を試験表の期待値と照合します。

たとえば TD4 の `JNC` は、直前の命令が残した繰り上がりフラグ（CF）が 0 のときに分岐します。図3の上段では 15 に 1 を足して繰り上がり、下段では `OUT 3` で CF が 0 に戻ります。

![図3　TD4 の条件分岐。CF が 1 のときは番地 2 の JNC 15 から 3 に進み、CF が 0 のときは番地 12 の JNC 14 から 14 に飛ぶ](docs/design/images/td4_branch.png)

## まず試す

### ブラウザでカウンタを動かす

Node.js 22 以上と Git を使います。動作確認に使った Node.js は 24.16.0 です。カウンタ・三状態バス・NAND には、追加パッケージ、サブモジュール、Java は不要です。

```sh
git clone https://github.com/radiann-kswg/7400SeriesEmulator.git
cd 7400SeriesEmulator
npm test
npm run gui
```

1. ブラウザで [http://127.0.0.1:7457/](http://127.0.0.1:7457/) を開きます。「3 ビットカウンタ」の初期値は `011` です。
2. 「1 段進む」を 3 回押します。クロックが下がり、`Q0`、`Q1` の順に 0 になります。表示は `000` で、まだ「遷移中」です。
3. 「整定まで」を押すと `Q2` が 1 になり、`100` で止まります。波形の ✓ は、その入力で変化が止まった列です。

画面はこのパソコンからのみ開けます。ポートを変える場合は起動前に環境変数 `PORT` を設定します。停止は端末で Ctrl+C です。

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

## 詳しく

見出しを開くと、その項目の説明が出ます。

<details>
<summary><b>追加の回路</b>　4030 と自作 CPU の出力カードを画面で動かす</summary>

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

画面の「JSON」と「CSV」、CLI の標準出力と `--csv` で同じ形式を使えます。JSON には変化と駆動元、CSV には各入力の整定値が残ります。図1の途中の `000` は JSON で追えます。「帰還 NAND」で「末尾まで」を押すと、反転が続く `未整定・Δ512` に移ります。非収束時は CSV を無効にし、CLI は `--csv` を付けても JSON を返して終了値 1 で止まります。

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
| [`emulator/cpu.mjs`](emulator/cpu.mjs) | 機種の選択、Digital の起動、誤配線の試験 |
| [`emulator/verify_cpu.wl`](emulator/verify_cpu.wl) | Wolfram Language で桁補正、分岐、乗算などの式を確認 |
| [`emulator/ui/`](emulator/ui/) | ブラウザに表示する回路図、入力スイッチ、波形 |
| [`emulator/test/`](emulator/test/) | サブモジュールなしで実行できる単体試験 |
| [`docs/design/images/`](docs/design/images/) | README の図と再生成手順 |
| [`work-in-progress/`](work-in-progress/) | 試験に使った版、検証結果、残課題 |

画面は用意した回路の操作と観測に対応しています。自由配線編集、任意の KiCad 図の読み込み、Digital 形式との往復編集は未実装です。

</details>

## ライセンス

MIT License（[LICENSE](LICENSE)）。

**創作ロールプレイプロンプトは、このリポジトリの MIT ライセンスの対象に含みません。** [`SOUL.md`](SOUL.md) は CC BY-NC 4.0 です。条件は [ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) にあります。

**Digital と各サブモジュールにはそれぞれの利用条件が適用されます。** Digital の JAR と公式回路ライブラリは同梱しません。[参照元とライセンスの扱い](THIRD_PARTY.md) を参照してください。

---

**管理者**　radiann-kswg<br>
**最終更新**　2026 年 12 月 21 日
