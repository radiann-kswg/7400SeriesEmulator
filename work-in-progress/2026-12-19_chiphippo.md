# 2 個の IC で和と桁上がりを見分ける（#1）

2026-12-19 のローカル試作。左右の IC に同じ入力を分配する半加算器は、スイッチから複数の入力へ延びる配線と、出力の取り違えを見比べる用途に向く。Chip Hippo を目視用の任意教材に限定する案。既存試験に依存を追加しない。

![Chip Hippo の半加算器：2 タブの点灯表](images/2026-12-19_chiphippo_half_adder.png)

## 作成と確認

[Chip Hippo 1.5.10](https://github.com/jfigge/chiphippo/tree/ee307e1d04f2046d4be370dc641b4cef68d9ad76) の外部作業コピーを使用する。Node.js 24.16.0 で確認。次はリポジトリ直下で初回に実行する。既に同じ版がある場合は、そのディレクトリを指定できる。指定先の JavaScript を実行するので、出所と版を確認する。

```sh
git clone https://github.com/jfigge/chiphippo ../chiphippo
git -C ../chiphippo checkout --detach ee307e1d04f2046d4be370dc641b4cef68d9ad76
```

```sh
node experiments/chiphippo.mjs ../chiphippo
```

[生成スクリプト](../experiments/chiphippo.mjs) の出力 `.temp/half-adder.chiphippo` を開く。タブ 1 は 74LS86 と 74LS08、タブ 2 は CD4030B と CD4081B。各タブで左上 A、左下 B を切り替え、右下の緑と右上の赤を見る。初期値は 10。

| A | B | 緑 Sum | 赤 Carry |
|---|---|---|---|
| 0 | 0 | 消灯 | 消灯 |
| 0 | 1 | 点灯 | 消灯 |
| 1 | 0 | 点灯 | 消灯 |
| 1 | 1 | 消灯 | 点灯 |

仮想部品の端子はカタログの最初のゲートから取得。上流のプロジェクト形式で保存・再読込し、部品配置と配線数を検査。上流の validateDemo で全 8 通りが警告なしで一致。LED の観測先を交換した負例を両タブで検出した。上流の drawDesktopPicture で両方を描画し、下段のラベルを電源レールから離して再確認した。静止画で確認したのは配置と配線。点灯判定はエンジンで行った。

## 比較試験

- `npm test` は 14 件合格。構造資料の取得先を 7400SeriesStructure に変更し、固定版は維持。
- `node emulator/cli.mjs check 74x00` と `check 4030`、同じ対象の `compare` が各 256 行一致。`compare reg8_574 --negative` は 1,539 行一致し、誤配線も検出。初回は Java の設定と Python の起動制限により失敗し、既存環境で再実行した。
- 上記は既存の Digital v0.31 照合の回帰試験。新しい半加算器の Digital 照合は含まない。結果が割れたら型番・入力順・極性・配線・版を記録して保留する。既存の照合結果や期待値は変更せず、各正本と比較する。

## 残課題

デスクトップアプリの手動操作、実機の電気条件・遅延は未検証。上流の内部 API を使うため版を更新するときは再試験する。GPL-3.0-or-later の外部コードと生成物を同梱しない。正式導入・公開・配布は別途判断する。
