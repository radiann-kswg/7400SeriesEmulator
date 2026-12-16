# 2026-12-16 README の図 3 枚をキャンバスで清書

[図の一覧](../docs/design/images/README.md)

## したこと

- Claude Design のキャンバス「7400SeriesEmulator README 図解」（https://claude.ai/artifact/UaAJKBkuUa3GYPFsfm7Ntn）を作り、`ripple.png`・`emulator_map.png`・`td4_branch.png` を描き直した。アートボードは Ripple・EmulatorMap・Td4Branch。幅 1,128 px、2 倍で書き出し、64 色に減色した（各 15 KB 前後）。
- 値は `render.ps1` が描いていたものと同じ（3 ビットカウンタ 011 → 011 → 010 → 000 → 100、TD4 の PC 1 → 2 → 3 と 11 → 12 → 14、CF 1 と 0）。
- 読み取りやすさのために足したもの: 図1は変化が次の段へ伝わる向きの点線矢印と、途中の `000` の印。図2は試験の流れの矢印。図3は結果の枠に分岐の理由（CF の値）。
- `render.ps1` は値の確認と下書きに役割を変え、出力先を `.temp/figures/`（Git 管理外）にした。公開する PNG はキャンバスから書き出す。

## 確かめたこと

- 書き出した PNG を目視（文字の重なり・はみ出しなし、縮小しても桁と矢印が読める）。

## 残課題

- `render.ps1` の変更後の実行は未確認。この端末に PowerShell 7（pwsh）が無かった。変更は出力先の引数とコメントだけ。
