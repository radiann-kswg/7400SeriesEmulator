# 仮想ロジック IC パッケージ

## 目的

7400SeriesStructures と BiQuinaryDecimalistStructure の回路を、Unity C#・.NET C#・JavaScript から実行できるローカルパッケージにする。

## 変更点

- 7400SeriesStructures の作業コピーに、32 型番の DIP モデル、KiCad ネットリスト由来の 25 回路、4 値のデジタルシミュレータを追加した。電源は理想電源とし、伝搬遅延ゼロで組合せ回路とクロック捕捉を計算する。
- 7400SeriesStructures の回路定義と出典は `scripts/virtual_parts.py` と `scripts/virtual_part_sources.json` に置いた。 `74x244` は TI SN74HC244N（SCLS130I、2026-02、pp.3, 14–15）の組合せを採用した。XBLW のチャネル番号表記と Collection の既存 pinspec に差異があり、仮想 IC 側では TI 版の物理ピン 17→3、15→5、13→7、11→9 を使用する。 [TI SN74HC244 データシート](https://www.ti.com/lit/ds/symlink/sn74hc244.pdf)
- BiQuinaryDecimalistStructure の作業コピーでは、既存の `card.json` と pinspec を入力に JavaScript と C# の結線データを生成する。Node.js 専用のファイル入出力を配布時の生成処理へ移し、算術、カードの入出力、レジスタと FAULT、静的タイミング、二桁の波形、五行1線の電圧比をパッケージから呼び出せるようにした。
- 両リポジトリで `unity/Documentation~/usage.md` に導入方法を収録した。BiQuinaryDecimalistStructure の設計資料 PDF には付録 B として追加した。

## 再現手順

7400SeriesStructures のルートで実行する。

```powershell
py scripts/verify_logic.py
py scripts/gen_virtual_models.py --check
py tests/export_patterns.py | Set-Content -Encoding utf8 .temp/pattern-vectors.json
node tests/verify.mjs .temp/pattern-vectors.json .temp/all-vectors.json
dotnet run --project tests/dotnet/Verify7400.csproj --artifacts-path .temp/dotnet-artifacts -- .temp/all-vectors.json
```

BiQuinaryDecimalistStructure のルートで実行する。

```powershell
node scripts/gen_packages.mjs --check
node model/verify.mjs
node model/wave.mjs
node tests/package-vectors.mjs .temp/package-vectors.json
dotnet run --project tests/dotnet/VerifyBiQuinary.csproj --artifacts-path .temp/dotnet-artifacts -- .temp/package-vectors.json
py scripts/build_handout.py BiQuinary_design --date 2026-12-10 --out .private/docs-PDF --archive
```

## 検証結果

- 7400SeriesStructures の既存 KiCad 検証は 42 回路で 0 failure。パッケージは JavaScript と .NET で 57 モデル、6,281 ステップが合格した。複数チップでバスを共有する場合のプルアップ、強駆動、競合の解決も確認した。
- BiQuinaryDecimalistStructure の既存照合はカード単位・結合 47,249 ケースなどが合格。JavaScript と .NET の比較は加算 200 ケース、論理スライス 8,192 ケース、表示線 128 状態、37 波形の 6,499 遷移が一致した。37 波形には短周期で違反を報告するケースを含む。
- Unity 2022.3.22f1 の一時プロジェクトへ両方の UPM パッケージを導入し、バッチ実行で `VIRTUAL_IC_PACKAGES_PASS` を確認した。初回はライセンス IPC 接続で停止した。再試験ではインポートとコンパイル、実行が完了した。
- .NET と npm のローカル配布ファイルを生成し、別プロジェクトにインストールして実行した。Microsoft Edge のモジュール読み込みでも、両ライブラリの演算と Bi-Quinary 波形を実行できた。
- Bi-Quinary 設計資料 PDF は Microsoft Edge で 30 ページを再生成した。全体のページ配置と追加した付録 B をレンダリングして確認した。

## コミット

- 7400SeriesStructures `440d49c`（仮想 IC パッケージ）、`0158697`（導入案内と設計方針）
- BiQuinaryDecimalistStructure `fbf05bc`（カード結線と二桁波形の前提検証）、`d6c2dfb`（仮想回路パッケージ）、`414fae6`（導入案内と設計資料）

## 残課題

- Collection の `74x244` pinspec と XBLW データシートの端子の呼び方は別途確認が必要。今回の仮想 IC の対象は出典に記した TI 版。
- 実機の電圧・電流・配線遅延や、Bi-Quinary の電源投入時のアナログ過渡は、実機または該当の SPICE モデルで検証する。
- Collection のサブモジュール参照の更新は Structures の公開コミット後に行う。
