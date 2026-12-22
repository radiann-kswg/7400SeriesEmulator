# 2026-12-22　processor の参照を 3582b89 へ更新（reviewed 8 枚・母板 2 枚案・使用マニュアルまで）

`processor` の参照を `162d271` から `3582b89` へ進めた。Emulator の回路と試験は変えていない。

## Processor 側の変更

- カード 8 枚（alu8・mul・ram・acc・rsel・bsel・io・reg8_574）の `card.json` が `reviewed` になり、reg8_574 に C1 が加わった。
- 決定事項 D83〜D93（シルク、基板の版番号、母板の大きさと 2 枚案、逆挿し止め、ブリッジ基板）と、作業版の基板データ。
- 使用マニュアルの下書き（`docs/handouts/7400sCCP8_manual/`）。

`hw/system.json`・`hw/builds/`・`hw/slots.json` は変わっていない。

## 固定先の食い違いの修正

`0ad6e44` と `1003093`（README へのロゴの掲載）のあと、`cpu-integration`・`verify-cpu`・`compare` などが止まっていた。原因は次の 3 つ。

| 止まり方 | 直し方 |
|---|---|
| `Upstream pin mismatch structures` | `structures` を `81d1c1c` から、`collection` と `processor` が固定する `658cf2c` へ戻した |
| `Upstream pin mismatch structure4000` | `structure4000` を `9e99288` から、`series4000` が固定する `7bae208` へ戻した |
| `manifest.json　decimalist revision` | `emulator/cpu/x5y2dp/manifest.json` の `revision` を `6d8b251` から `5cf2763` へ直した |

`structures` と `structure4000` の差は、README のロゴと `docs/brand/` だけ。部品データは同じ。

## 再実行

すべて終了コード 0。

| 実行 | 結果 |
|---|---|
| `npm test` | 55 件成功、失敗 0 |
| `node emulator/cpu-integration.mjs` | 5 組 980 行、負例 5 件 |
| `node emulator/cli.mjs verify-cpu --negative` | 全機種の全列一致と負例を検出 |
| `node emulator/cli.mjs cpu --negative` | 5 組 980 行、誤配線 5 件を検出 |
| `node emulator/cli.mjs compare --negative` | 回路 8 組 10,287 行、誤配線 5 件を検出 |
| `node emulator/loader-check.mjs` | `sccp8_loader` 160 行一致、誤配線 2 件を検出 |
| `node emulator/exchange-check.mjs` | `exchange_io8` 7,017 行・`exchange_shift16` 92 行・`exchange_mul16` 350 行一致、誤配線を検出 |
| `node emulator/cli.mjs check reg8_574` | 1,539 行一致 |
| `node emulator/pc-check.mjs processor/hw/cards/pc/card.json` | `pc_ops` 174 行一致、桁上げの欠落（U2.10）を検出 |

## 残課題

- `collection` の固定先（`4ca75a5`）は、公開履歴の差し替えに伴う所有者の判断を待っている。進めるときは `structures` も合わせる。

## 9efbf2f への追従（08:58）

Processor の D94〜D108 と索引の更新だけで、カード定義・模型・プログラムの変更は無い。processor と manifest の revision を合わせ、cpu-integration と verify-cpu を通した。

## 7474・7411 の追加と、固定先を進められない理由（16:15）

- `emulator/fixture.mjs` に Digital v0.31 の 7474・7411 の照合値を足した。7400SeriesProcessor の書込み保護の比較案（`work-in-progress/2026-12-22_aux_wdt/`、3e55704）を Digital で確かめるため。`npm test` 55 件、`cpu-integration`、`verify-cpu --negative`、`loader-check` は合格。
- `processor` を 3e55704 へ進めると、`Upstream pin mismatch collection` で止まる。Processor は `collection` 4ff5748・`structures` 81d1c1c、`decimalist` の main（5cf2763）は `collection` 4ca75a5 を固定しているため。先に 7400SeriesDecimalistProcessor の固定先を進める必要がある。それまで `processor` は 9efbf2f のままにする。
