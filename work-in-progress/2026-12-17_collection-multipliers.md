# 乗算器の分類変更に追従

`git submodule update --remote --checkout -- collection` で be62d783 を取得。照合に使う Git インデックスの collection だけを更新した。743型番の分類・使用例一致、`npm test` 14件成功。`node emulator/cli.mjs check` と `compare` の個別指定で 74x00 は256行、xor_from_nand は4行成功。Digital は Java 設定にアクセス可能な環境で再試験した。

## 残課題

所有者指定で下流は未コミット。processor と decimalist 内の collection 記録が 3c64dec1 のため全体 check、reg8_574、out は版照合で停止。変更前から decimalist/structure の記録 d60d3a3 と取得版 7b7ff2b も異なる。検査条件と入れ子の参照は維持した。
