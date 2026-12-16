# 7400 シリーズ汎用 IC Emulator

**7400 系・CMOS 4000 系の論理回路と、自作 CPU の出力カードを動かす回路シミュレーターです。入力を切り替えると、どの部品のどの端子が信号を変えたか、回路図と波形でたどれます。**

たとえば、3 ビットのリップルカウンタが 3 から 4 に進むとき、途中で一度だけ出力が全部 0 になります。「1 段進む」で下位ビットから順に変わる様子を、「整定まで」で変化が止まったときの値を確認できます。[まず試す](#まず試す)の手順で、この波形を手元で再現できます。

![図1　3 ビットカウンタの波形。CLK の立ち下がり後、Q0、Q1、Q2 の順に変わり、出力は 011 → 010 → 000 → 100 と進む](docs/design/images/ripple.png)

## できること

| やりたいこと | ここにあるもの | 入口 |
| --- | --- | --- |
| 信号が伝わる順番を見る | 3 ビットカウンタ、三状態バス、2 入力 NAND。入力を変えて波形を 1 段ずつ戻したり進めたりできます | [まず試す](#まず試す)、[回路例](emulator/examples/) |
| IC の端子と動作を確かめる | `74x00` の NAND と `4030` の XOR。各 IC の 8 入力を 256 通り試します | [端子表の読み込み](emulator/pins.mjs)、[試験パターン](emulator/cases.mjs) |
| 自作 CPU の出力を追う | 7400sCCP8 の 8 ビット出力と、X5Y2DP の十進 2 桁・桁上がり・出力有効信号 | [出力カードの読み込み](emulator/cards.mjs)、[操作手順](#どこから触るか) |
| 回路図と動作モデルを照合する | KiCad の回路図から取り出した NAND 4 個の XOR、伝送ゲートの切り替えと保持 | [回路図の読み込み](emulator/reference.py)、[照合方法](emulator/patterns.mjs) |
| 誤配線を検出できるか試す | 同じ入力と期待値を外部の Digital に渡し、配線を変えた例で不一致が出ることも確かめます | [比較試験](emulator/compare.mjs)、[試験記録](work-in-progress/2026-12-16_digital.md) |

2026 年 12 月 16 日時点の試作です。Digital v0.31 で **8 組、10,287 入力行**を照合し、意図的に加えた誤配線 5 件をすべて検出しました。自作 CPU は出力カードの論理部までを対象としています。CPU 全体、実機での電圧・遅延・駆動能力は未検証です。

## どこから触るか

| 立場 | 最初に開くもの |
| --- | --- |
| はじめて回路を動かす | [まず試す](#まず試す)で画面を開き、「3 ビットカウンタ」で図1の `000` を探します |
| バスの競合を調べる | 「三状態バス」で `EA`、`EB` を順にオンにし、`BUS` が `Z → 0 → X` と変わるときの駆動元を見ます |
| 4030 や CPU カードを触る | [詳しく](#詳しく)の「追加の回路」で参照先を取得し、「4030 · XOR」「7400sCCP8 · 574」「X5Y2DP · OUT」から選びます |
| 自分の回路を試す | [NAND の JSON](emulator/examples/nand.json) と「詳しく」の「自作回路と波形」を開きます |
| このリポジトリを直す | [開発時の規則](AGENTS.md) と [試験記録の残課題](work-in-progress/2026-12-16_digital.md#残課題) を確認します |

## しくみ

小回路では、[実行部](emulator/engine.mjs) が同じ段の入力をまとめて読み、次の段で出力を更新します。図1の横軸は信号が伝わる順序を表し、1 段の長さは実時間に換算しません。

出力カードでは、各 Processor の `card.json` から IC と端子の結線を読み、[7400SeriesStructures](https://github.com/radiann-kswg/7400SeriesStructures) の仮想 IC に接続します。画面で追えるのは入力ごとの端子の値です。[Digital](https://github.com/hneemann/Digital) を使うと、同じ結線と入力列で別のシミュレーターでも期待値を確かめられます。

![図2　出力カードの結線と試験条件を、Structures を使うローカル試験と外部の Digital に渡し、端子の値を確かめる](docs/design/images/emulator_map.png)

## まず試す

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
| `TRI` | D, EN | EN が 0 のとき Z |
| `OC` | D | D が 0 なら 0、1 なら Z。プルアップの例は `"pulls":{"BUS":1}` |
| `DFF` | D, CLK | 立ち上がりで取り込む |
| `TFF_FALL` | CLK | 立ち下がりで反転する |

順序回路の初期値 `initial` を省くと X です。X は不明、Z はどこからも駆動されていない状態です。512 段で整定しない場合は `unsettled` と途中の変化を JSON で返します。

画面の「JSON」と「CSV」、CLI の標準出力と `--csv` で同じ形式を使えます。JSON には変化と駆動元、CSV には各入力の整定値が残ります。図1の途中の `000` は JSON で追えます。

</details>

<details>
<summary><b>回路の照合</b>　サブモジュール、対象名、Python と KiCad、端子の記録</summary>

全対象をローカルで検査する手順です。サブモジュールは [.gitmodules](.gitmodules) から必要なものを選んで取得します。各参照先の役割は [参照元一覧](THIRD_PARTY.md) にあります。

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

1. 「回路の照合」で試験する対象の参照を取得します。さらに `git submodule update --init -- upstream/digital` で対応するソースの版を揃えます。
2. [Digital v0.31 の公式配布物](https://github.com/hneemann/Digital/releases/tag/v0.31) をリポジトリの外に展開し、`Digital.jar` と `lib` があるディレクトリを `DIGITAL_HOME` に指定します。Java は `DIGITAL_JAVA` または PATH で指定できます。試験には Temurin 21 を使いました。
3. 下の 1 行目は十進出力だけ、2 行目は全対象と誤配線の試験を実行します。

```sh
node emulator/cli.mjs compare out
node emulator/cli.mjs compare --negative
```

Windows の既設パイロット環境は `%USERPROFILE%\AppData\Local\7400-Digital-Pilot` から自動検出します。別の場所に置いた場合は `DIGITAL_PILOT` を指定します。

[上流の参照版と作業状態](emulator/compare.mjs)、[JAR と使用する DIL 定義の SHA-256](emulator/fixture.mjs) を確認します。自作の結線と試験表を一時ファイルに書き、Digital を別プロセスで実行します。成功した一時ファイルは削除します。失敗時は `.temp/` を確認してください。

- `--negative` は `reg8_574`、`out`、`tg_mux` の結線をメモリ上で変更します。正常な結線が合格し、変更後に値の不一致を検出したときに成功とします。
- Digital の小文字の `x` は比較から外す印です。初期値が未定の先頭行の一部に限って使い、Z は期待値として照合します。不明値 X と非収束はローカルで検査します。
- 4030 は Digital の汎用 XOR、伝送ゲートは TransGate を使います。試験対象の詳細は [検証記録](work-in-progress/2026-12-16_digital.md) にあります。
- 終了値は `0` が成功、`1` が失敗・非収束、`2` が依存不足・参照版不一致などによる未実行です。

</details>

<details>
<summary><b>ディレクトリ構造</b>　実行部、試験、図の再生成</summary>

| 場所 | 役割 |
| --- | --- |
| [`emulator/`](emulator/) | CLI、論理回路の実行部、カードの読み込み、比較試験 |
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
**最終更新**　2026 年 12 月 16 日
