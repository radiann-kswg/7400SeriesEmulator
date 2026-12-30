# 2026-12-30　Dependabot #1 と Collection の pypdf

[警告 #1](https://github.com/radiann-kswg/7400SeriesEmulator/security/dependabot/1) は、PDF の文字マップ処理時にメモリを過剰に消費する [CVE-2026-150312](https://github.com/advisories/GHSA-vxwm-8m4v-3m2w) に対するもの。修正版は 7.2.0 以降。

## 固定先の確認

Emulator `59ba542` の依存関係グラフには `collection/requirements.txt` の pypdf 7.1.1 が残っていた。Collection は [0efb9961](https://github.com/radiann-kswg/7400SeriesCollection/commit/0efb9961089793274d239117275b6edc05a4645b) で 7.4.2 に更新済みで、[参照先 fe2fb078 の requirements.txt](https://github.com/radiann-kswg/7400SeriesCollection/blob/fe2fb0785a0d48293937bf884cd1c8015d10aca3/requirements.txt) も同版。PDF を読むのは Collection の使用例生成スクリプトで、Emulator 本体に pypdf の直接利用はない。

- `git rev-parse HEAD:collection` と `git -C collection rev-parse HEAD` が一致。
- `git -C collection show HEAD:requirements.txt` の Git 保存内容の SHA-256 は `932effde14a9ddb9553af27d16ae920144b84f6a169b103295f350eb60f09717`。ローカルの固定値と GitHub 上の同じコミットの固定値も一致。
- Collection の検証環境で pypdf 7.4.2 の読み込みを確認。PyMuPDF でメモリ上に作った通常の 1 ページ PDF を `PdfReader` で読み、抽出した文字列が元の文字列と一致。`npm test` は 121 件合格、スキップなし。

## GitHub 側の再処理

Emulator の Dependabot 警告一覧から [Refresh Dependabot alerts](https://github.blog/changelog/2025-03-26-transitive-dependencies-are-now-available-for-maven/) を実行。2026-12-30 12:14 JST に API で #1 の `state=fixed`、`dismissed_at=null`、未解決 0 件を確認した。依存バージョン、サブモジュールの固定先、監視設定は変更していない。

## 残課題

再処理後の Emulator の依存関係グラフと SBOM には Collection 内の Python 依存が含まれない。今後も Collection の参照更新時は固定先の requirements.txt を確認する。今回の検証対象は固定されたソースとローカルの検証環境に限る。
