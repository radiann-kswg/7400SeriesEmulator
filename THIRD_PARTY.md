# 参照元とライセンスの扱い

2026-12-24 改訂（初版 2026-12-16）。ローカル試作用の技術記録。正式な法務承認や再配布の許諾を示す文書ではない。

## 本体と読み取り専用の参照

試験リポジトリに元からある [MIT License](LICENSE) を維持した。新たなライセンス選定は保留している。
会話設定の SOUL.md は別扱いで、[ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) に従う（CC BY-NC 4.0）。
`package.json` は private とし、梱包対象を本体のプログラム、試験、自作例、画面、説明に絞った。
npm の private 設定は GitHub リポジトリの可視性に影響しない。

| 参照先 | 取得元 | 使用対象 | ルートのライセンス |
|---|---|---|---|
| collection | [7400SeriesCollection](https://github.com/radiann-kswg/7400SeriesCollection) | 検証例の端子表、サンドボックスの試験に使う 74x10 の端子表 | MIT |
| collection/seriesK1 | [K155SeriesCollection](https://github.com/radiann-kswg/K155SeriesCollection)（内部構造は `structures/` の [K155SeriesStructure](https://github.com/radiann-kswg/K155SeriesStructure)） | サンドボックスの一覧の名称と、対応する 74 系の番号。内部構造は資料の参照だけ | MIT |
| collection/seriesVariousDIP | [VariousDIPSeriesCollection](https://github.com/radiann-kswg/VariousDIPSeriesCollection)（内部構造は `structures/` の [VariousDIPSeriesStructure](https://github.com/radiann-kswg/VariousDIPSeriesStructure)） | サンドボックスの一覧の名称。内部構造は資料の参照だけ | MIT |
| structures | [7400SeriesStructure](https://github.com/radiann-kswg/7400SeriesStructure) | JS 動作モデル（サンドボックスの 74 系・4000 系の中身）、「中を開く」の図と索引、NAND による XOR の回路と検証器 | MIT |
| series4000 | [4000SeriesCollection](https://github.com/radiann-kswg/4000SeriesCollection) | 4030 の端子表、サンドボックスの 4000 系の端子表 | MIT |
| structure4000 | [4000SeriesStructure](https://github.com/radiann-kswg/4000SeriesStructure) | 伝送ゲート回路と検証器、4000 系の「中を開く」の図と索引 | MIT |
| processor | [7400SeriesProcessor](https://github.com/radiann-kswg/7400SeriesProcessor) | reg8_574、アセンブラ、乗算例、命令・構造モデル | MIT |
| decimalist | [7400SeriesDecimalistProcessor](https://github.com/radiann-kswg/7400SeriesDecimalistProcessor) | out、端子表、命令・カードモデル | MIT |
| decimalist/structure | [BiQuinaryDecimalistStructure](https://github.com/radiann-kswg/BiQuinaryDecimalistStructure) | 二五進モデルと show カード | MIT |
| upstream/digital | [Digital v0.31](https://github.com/hneemann/Digital/tree/816eff502ed582c0c15e98c6344f7d30677bdfc2) | 対応ソースの版を固定 | GPL v3 |

各サブモジュールは独立したリポジトリ。各ルートの表示が、内部のデータシート・図版・フォント・キャラクター等すべての利用条件を決めるわけではない。
各上流の LICENSE と個別の条件を維持する。MIT 対象のコードを複製・再配布する場合は著作権表示と許諾文を添える。
非公開の台帳、購入情報、PDF、素材、公式回路の複製を出力に含めない。

## 遅延と電圧の値

サンドボックスの遅延と電圧は、部品のデータシートに載っている数値をページで読み、必要な行だけを写したモデル値。実機の測定値ではない。

- 遅延は [timing.json](emulator/timing.json) に、メーカー、文書番号と版、頁、取得元を型番と族ごとに記録する。族の電圧の条件は [parts.json](emulator/parts.json) の `families` に文書番号と頁を記録する。画面では部品欄に出典を出す。
- 74 系と 4000 系は Texas Instruments の公開データシート、ULN2003A は同社 SLRS027T による。К155ЛР1 と К131ЛР3 の資料は、発行者と版が分からないため、そのように記録する。
- 出典を照合していない値は入れない。データシートの PDF、図、文章は収録しない。
- [Chip Hippo](work-in-progress/2026-12-19_chiphippo.md) は正本にしない補助とし、端子・論理・遅延の根拠に使わない。

## 画面の書体

サンドボックスの画面は、患者長ひっくさんのドット文字 3 書体を [emulator/ui/fonts/](emulator/ui/fonts/) に置いて使う（[配布元](https://hicchicc.github.io/00ff/)）。どれも本体の MIT License の対象に含めない。

| ファイル | 使う所 | 版 | 利用条件 |
|---|---|---|---|
| x12y12pxMaruMinya.woff2 | 本文 | [ad836b6](https://github.com/hicchicc/x12y12pxMaruMinya/tree/ad836b68da9ccb3c51063ca164335db556413969) の TTF を woff2 に包み直した。字形と名前は変えていない | [SIL Open Font License 1.1](emulator/ui/fonts/OFL-MaruMinya.txt) |
| x8y12pxDenkiChip.woff2 | 信号名、部品番号、時刻 | [a9c0114](https://github.com/hicchicc/x8y12pxDenkiChip/tree/a9c01147fb823e2175632585acef4b32222a0679) のまま | [SIL Open Font License 1.1](emulator/ui/fonts/OFL-DenkiChip.txt) |
| x14y24pxHeadUpDaisy.ttf | 型番、いま読む値 | 配布元の 2025-09-19 版のまま | 配布元の「独自ライセンス版フォント利用規約」。© 2018-2025 hicc |

ヘッドアップデイジーの規約は、TTF の同梱、加工、改変、再配布、商用での利用を認め、フォントの販売を禁じる。規約は予告なく変わる場合がある。2026-12-24 に配布元のページで確かめた。OFL の 2 書体も、フォント単体では販売できない。

## 既存 CPU の資料

TD4 は [OUCC の命令表](https://oucc.org/blog/articles/2023-12-18-td4/)と[命令後のフラグの解説](https://qiita.com/mikecat_mixc/items/c1f6086d6e85682f783b)、TTM8 は[ビット・トレード・ワンの取扱説明書 v1.2](https://bit-trade-one.co.jp/forPress/TTM8_manual_1_2.pdf#page=24)を参照した。命令の動作を基に試験プログラムと論理回路を作成した。書籍、PDF、図版、既存の回路ファイルやプログラム例は収録していない。

## Digital の境界

下に挙げる独立性の検討は未了。サンドボックスは Digital のコード、ライブラリ、ファイル形式を使わず、起動もしない。

- [Git の submodule](https://git-scm.com/docs/gitsubmodules) として URL とコミットを記録する。標準の Git 取得だけで Digital のソースや実行ファイルを本体へ複製する構成は取らない。
- [公式リリース](https://github.com/hneemann/Digital/releases/tag/v0.31) は利用者が別途展開する。JAR と使用する DIL 定義の SHA-256 を [fixture.mjs](emulator/fixture.mjs) で照合する。値は手元で測った再現用の値で、発行者の署名を保証しない。
- CLI・GUI は独立実装。任意試験だけが自作の結線とテスト表を一時ファイルに書き、別 JVM の Digital CLI を起動して終了値と出力を読む。Java のリンク、コードの転用、JAR、標準回路ライブラリ、JRE、KiCad の同梱は行わない。
- [Digital の GPL v3](https://github.com/hneemann/Digital/blob/v0.31/LICENSE) 第2条は未改変プログラムの実行を認める。第5条の独立した著作物の集積に該当すれば、他の部分に GPL が自動的に及ぶわけではない。サブモジュールや別プロセスという形式だけでは独立性は確定しない。
- 公開・配布の前に、実際の配布物と両者の結合の程度を再確認する。ソース一式や変更版の配布は第4・5条、バイナリ配布は第6条の対応ソース提供方法も確認し、必要な表示・許諾文・変更表示を揃える。再帰取得後の作業ツリーを丸ごと ZIP にしない。Digital のライブラリや依存物にも個別の条件があり得る。

確認には `git ls-files --stage` と `npm pack --dry-run --ignore-scripts --json` を使う。npm 梱包の確認は Git の履歴や別の配布方法まで保証しない。
