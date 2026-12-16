# 2026-12-10 Specimen Tiles の型番シルク干渉対策

## 目的

2026-11-28 の現物確認で見つかった印刷欠けを受け、未発注の設計を確認した。D27 で英文・和文の説明は取付穴を避けて上段の横帯へ移動済みだが、接点 11 のクロックセルがある 4 型番で型番シルクと D11 / R11 の干渉が残っていた。

## 変更点

- `scripts/generate_specimen_tile.py` の型番シルクは、接点 11 にクロックセルがある場合に (43.2, 22.6) mm へ配置する。文字高さは 1.6 mm。
- 74x273 / 74x374 / 74x574 / 74x377 の現行タイル設計と `octal_dff` パネルへ配置を反映した。パネルの表面シルク Gerber、発注用 ZIP、プレビュー、DRC レポートと発注チェックリストを更新した。
- 74x273 のテスト発注分は当時の Gerber・BOM・CPL を保存し、現行 KiCad ソースとの版の違いを発注記録に追記した。

## 検証結果

- KiCad 10.0.3 の `kicad-cli pcb drc --severity-all --format json -o <report> <board>` を 41 タイルと 7 パネルに実行。修正前は該当 4 タイルに各 4 件、`octal_dff` に 16 件のシルク警告があり、他の 43 基板は違反・未配線とも 0 件。
- 更新した 4 タイルとパネルでシルク警告、基板 DRC エラー、未配線は 0 件。タイルは `--schematic-parity` も実行し、UG11 の NC ネット名に関する既知の警告のみ各 1 件。4 タイルの `kicad-cli sch erc --severity-all` はエラー・警告とも 0 件。
- 一時ディレクトリで生成スクリプトを実行し、接点 11 のクロックセルを持つ 74x273 で新座標、通常の 74x00 と接点 1 にクロックセルを持つ 74x385 で従来座標になることを確認した。
- `kicad-cli pcb export gerbers` と `kicad-cli pcb export drill --generate-map --map-format gerberx2` で再出力して照合。発注 ZIP の全 13 ファイルは展開済みデータと一致し、表面シルク以外の 12 ファイルは更新前とバイト一致。再出力した銅箔・マスク・ペースト・外形・ドリルの内容も日付ヘッダーを除いて一致した。
- `kicad-cli pcb export pos --format csv --units mm --side front --exclude-dnp` の 164 点は更新前と一致。Gerbonara で全レイヤーを描画し、表面シルクの 4 型番と説明を目視確認した。

## 残課題

- 製造後のシルクの可読性と、電気的な動作は現物での確認が残っている。
- 発注前に JLCONE で配置・回転、V-cut 認識、在庫、見積もりを確認する。その他の発注条件は [octal_dff のチェックリスト](../pcb-demo/_carrier/panels/octal_dff/ORDER.md) に記録した。
