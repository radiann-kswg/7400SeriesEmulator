"""タイルの図解のアートボード（.temp/diagrams/*.dc.html）を PNG に書き出す。
pcb_style.py で基板の見た目に変えてから、<x-dc> の中身を HTML にして、ヘッドレスの Chrome か Edge で 2 倍の解像度で撮る。
フォントは third_party/fonts から読む（サブモジュールの取得と、手で置く 1 ファイルは docs/design/images/README.md）。"""
import re, sys, subprocess, pathlib, os, shutil
from pcb_style import convert
# ブラウザは環境変数 CHROME_PATH か PATH から探す（機械ごとの絶対パスをここに書かない）
chrome = os.environ.get("CHROME_PATH") or next((w for w in map(shutil.which, ("chrome", "google-chrome", "chromium", "msedge")) if w), None)
if not chrome or not os.path.exists(chrome):
    sys.exit("Chrome か Edge が見つからない。環境変数 CHROME_PATH に実行ファイルを指定する")
root = pathlib.Path(__file__).resolve().parents[1]
here = root / ".temp/diagrams"
out = root / "docs/design/images"
tmp = here / "html"; tmp.mkdir(exist_ok=True)
names = {"TileAnatomy": "tile_anatomy", "TileContacts": "tile_contacts", "TileCoverage": "tile_coverage", "TilePipeline": "tile_pipeline"}
for n, png in names.items():
    if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
    s = convert((here / f"{n}.dc.html").read_text(encoding="utf-8"))
    inner = re.search(r"<x-dc>(.*)</x-dc>", s, re.S).group(1).replace("<helmet>", "").replace("</helmet>", "")
    h = int(re.search(r'"height":(\d+)', s).group(1))
    f = tmp / f"{n}.html"
    f.write_text('<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body>' + inner + "</body></html>", encoding="utf-8")
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", f"--window-size=1128,{h}", f"--screenshot={out / (png + '.png')}", f.as_uri()], check=True, capture_output=True)
    if not (out / (png + ".png")).exists():
        sys.exit(f"{png}.png を書き出せなかった")
    print(png, h, (out / (png + ".png")).stat().st_size)
