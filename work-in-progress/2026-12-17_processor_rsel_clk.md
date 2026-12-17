# 7400sCCP8 の rsel・clk と SYSTEM v0.10 の参照更新

processor を 459ec6c から 4146575 に進めた。rsel カード（結果選択・外部入力・ゼロ検出・黄 LED）と clk カード（発振・分周・位相保持・命令境界の停止と再開）の草案、システム定義 v0.10、清書図の更新を取り込んだ。ほかの参照とエミュレーターの実装は変更していない。

- npm test は 14 件成功。
- Digital v0.31 の compare reg8_574 --negative で出力カード 1,539 行、cpu 7400sccp8 --negative で乗算 558 行と命令別 174 行が一致した。3 組とも誤配線の負例を検出した。
- node emulator/cli.mjs check は、decimalist/structure の作業コピーが記録と異なる（6ba260f、記録は 94c2cc4）ため NOT RUN。この更新では decimalist に触れていない。

## 残課題

Digital の CPU 比較は命令動作を対象とする。rsel・clk の配線試験は上流で行い、実機と遅延は未確認。decimalist/structure の作業コピーを記録に揃えてから check を再実行する。
