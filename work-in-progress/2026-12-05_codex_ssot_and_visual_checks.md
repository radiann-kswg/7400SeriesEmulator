# 2026-12-05 エージェント共通指示と目視確認

## 目的

共通指示の参照先を揃え、Codex で一次資料と PCB 製造データの未確認項目を照合する。

## 共通指示の変更

- `AGENTS.md` に一次資料・目視・レビューの規則を集約した。構成や基本操作は `README.md`、VS Code の実行コマンドは `.vscode/tasks.json` を参照する。`CLAUDE.md` と `.github/` の Copilot 入口は共通のファクトチェック手順を参照する。基板設計の `Rd` は要件 D16 と共通キャリア仕様へリンクし、要件・スクリプト説明の旧参照を修正した。
- `AGENTS.md` は CRLF の作業コピーで 44,164 から 32,344 バイトになった。既定上限は 32,768 バイト。入口を含む 6 ファイルの Markdown 相対リンク 38 件を確認し、`.venv/Scripts/python.exe -X utf8 -m unittest discover -s scripts -v` は 5 件成功。`codex debug prompt-input` はこの環境のアクセス制限で実行できなかった。[Codex の AGENTS.md ガイド](https://learn.chatgpt.com/docs/agent-configuration/agents-md)・[VS Code のプロンプトファイル](https://code.visualstudio.com/docs/agent-customization/prompt-files)

## 目視確認と結果

- `usage/12_memory_storage/74x89/74x89.md` は TI SN7489N（DIP-16）のピン配置、機能表、定格と推奨条件、電気特性を更新した。`scripts/render_datasheet_pages.py --pdf <PDF> --pages 1-6` とデータブックの `--pages 346-351` で生成した画像を目視した。両方とも D1416（1984-02 改訂）で、ピン配置は既存 pinspec と一致した。参照 URL、PDF ページ、信頼度は型番ページに記録した。
- `pcb-demo/_carrier/panels/data_selectors/ORDER.md` に V-cut、銅箔離隔、配線幅、Gerber 全レイヤーの確認を記録した。`kicad-cli pcb drc --severity-all --exit-code-violations --format json -o .temp/codex-visual/data_selectors-drc.json pcb-demo/_carrier/panels/data_selectors/data_selectors_panel.kicad_pcb` は違反・未配線ともに 0 件。発注 ZIP と展開済みデータは全 13 ファイルが一致。Gerbonara 1.6.3 で描画した確認図は `.temp/codex-visual/gerber-sheets.pdf` に保存した。ドリルの 324 穴は座標・径・めっき区分が現行基板と一致した。
- 同じコマンドで `octal_buffers`・`decoders`・`multi_input_gates` も DRC を再実行し、いずれも違反・未配線ともに 0 件。KiCad のユーザーレジストリへのアクセス警告は出たが、全レポートが生成され、コマンドは正常終了した。

## 残課題

- 74x89 の未使用端子の扱いは、型番固有の指定を個別 PDF で確認できず未チェック。入手済み 180 型番のうち、型番別チートシートのある 177 型番でピン配置 137 件、機能表 166 件が未チェック。
- 74x33・74x276・74x1034 は既存の回路例と PCB デモがあり、overview 登録と型番別チートシートが未対応。overview への追記は前回の作業ログでユーザー判断として記録されている。[2026-06-15 の作業ログ](2026-06-15_usage_demo_and_kicad_generation.md)
- `data_selectors` の CPL は基板と 116 点すべてで位置・回転・面が一致した。LED 極性とスイッチの実装向き、JLCPCB 側の部品マッチング・V-cut 認識、Standard・4 designs の見積もりが残る。先行の 74x00・74x244・74x273 は実機動作結果の記録が必要。
