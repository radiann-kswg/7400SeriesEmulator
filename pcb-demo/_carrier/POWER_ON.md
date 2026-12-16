# 新規単体タイルの通電試験

この表は期待値で、試験結果は未記入。[設計記録](../../work-in-progress/2026-12-15_sample_pcba.md) の実型番、[検証記録](../../work-in-progress/2026-12-15_tile_silk.md) の保留条件を照合し、未解決の基板には IC を挿さない。発注前は [チェックリスト](../ORDER_CHECKLIST.md) を使う。

## 試験の順序

1. 無給電、IC を外した状態で対照する。J1 の 1 番と 2 番がそれぞれ対象の電源接点と GND に導通し、電源間が短絡していないことを調べる。実装方向と抵抗値も確認する。
2. IC なしで安定化 5 V を入力する。ソケットの電源・GND と通常入力のスイッチ両位置の電圧を測り、刻印やレバー方向だけで H/L を判断しない。クロックはオシロスコープで RC とソケット接点を観測し、押下と解放の両方で余分な遷移を調べる。
3. 電源を切り、切欠きと 1 番を確認して IC を挿す。各入力を確定し、再通電して電源波形、実負荷時の入力・出力電圧を各実型番の推奨条件と照合する。異常があれば給電を止める。
4. クロックはソケットの実波形を基準にする。表中の先頭の / は反転。出力はピン電圧と表示を別々に記録する。同型の独立回路は全組で試し、操作していない組への影響を調べる。

| 型番と端子仕様 | 操作と期待値 | 根拠 |
|---|---|---|
| [74x27](pinspec/74x27.json) | 同じ組の 3 入力を L、次に 1 本だけ H にする。Y は H → L。 | [動作例](../../usage/03_nor_or_gates/74x27/74x27.md) |
| [74x74](pinspec/74x74.json) | /PRE を H に保ち /CLR を L → H。D を H にして CLK を立ち上げる。Q が H になり、D を L に戻しても次の立上りまで保持する。 | [動作例](../../usage/05_flipflops_latches/74x74/74x74.md) |
| [74x109](pinspec/74x109.json) | /PRE と /CLR を H とし J=H、/K=L で、立上りごとに Q が反転する。/K の極性に注意。 | [動作例](../../usage/05_flipflops_latches/74x109/74x109.md) |
| [74x112](pinspec/74x112.json) | /PRE=H のまま /CLR を L → H。J=K=H で立下りごとに Q が反転する。 | [動作例](../../usage/05_flipflops_latches/74x112/74x112.md) |
| [74x126](pinspec/74x126.json) | OE=H で A を L → H とし Y が追従するか測る。OE=L の消灯は高インピーダンスの証明にならない。 | [動作例](../../usage/01_buffers_inverters/74x126/74x126.md) |
| [74x163](pinspec/74x163.json) | /MR=L の間に CP を立ち上げて解除。/PE=L、全 D=H で立上りを与え、/PE=CEP=CET=H で TC=H を確認。次の立上りで 0。 | [動作例](../../usage/14_system_controllers_timing/74x163/74x163.md) |
| [74x164](pinspec/74x164.json) | /MR を L → H。DSA=DSB=H で立ち上げ Q0=H。DSA=L にして次の立上りで Q0=L、Q1=H。 | [動作例](../../usage/09_registers/74x164/74x164.md) |
| [74x165](pinspec/74x165.json) | /CE=L 固定、D7=H、D6=L、/PL を L → H。Q7 は CP 初回立上りの前に H、直後に L。 | [動作例](../../usage/09_registers/74x165/74x165.md) |
| [74x174](pinspec/74x174.json) | TI 品との一致確認後、/CLR を L → H。1D だけ H で CLK を立ち上げ、1Q だけ H になることを確認。 | [動作例](../../usage/05_flipflops_latches/74x174/74x174.md) |
| [74x175](pinspec/74x175.json) | /CLR=L で Q=L、/Q=H。解除して D=H で CK を立ち上げると Q=H、/Q=L。 | [動作例](../../usage/05_flipflops_latches/74x175/74x175.md) |
| [74x227](pinspec/74x227.json) | 負荷確認後、IRE=ORE=OE=UNCK=H で /CLR を L → H。LDCK の立下りで 0101 を書く。OR=H 後に読み、UNCK の立上りで取り出す。Q は赤の点灯が L。 | [動作例](../../usage/12_memory_storage/74x227/74x227.md) |
| [74x295](pinspec/74x295.json) | 負荷確認後、OC=H、LD/SH=H で ABCD=HLLL を立下りでロード。LD/SH=L、SER=L で次の立下り後に QA〜QD=LHLL。 | [動作例](../../usage/09_registers/74x295/74x295.md) |
| [74x393](pinspec/74x393.json) | TI 品との一致確認後、CLR を H → L。CLK の立下り 4 回で QD〜QA=0100。2 組は別々に試す。 | [動作例](../../usage/08_counters/74x393/74x393.md) |
| [74x595](pinspec/74x595.json) | /OE=L、/SRCLR=L で RCLK を立ち上げる。/SRCLR=H、SER=H で SRCLK を立ち上げた時点では並列出力は変わらず、次の RCLK 立上りで QA=H。 | [動作例](../../usage/05_flipflops_latches/74x595/74x595.md) |

## 1 基板ごとの記録欄

対象の試作記録に複製する。波形が未測定ならその旨を書く。

| 基板版・実型番 | 接点・操作 | 期待値 | 実測電圧・波形 | LED 表示・輝度 | 判定・再確認 |
|---|---|---|---|---|---|
| | | | | | 未試験 |
