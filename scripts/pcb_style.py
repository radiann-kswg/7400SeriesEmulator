"""白地で描いたアートボード（.dc.html）を、基板風の配色と書体に写す。

    python scripts/pcb_style.py <入力.dc.html> <出力.dc.html>

色は inline style と SVG の属性から読み、面（background・図形の fill）と線・文字（color・border・stroke）で
別の対応表を使う。彩度のある色（データ = 金、制御 = 水色、LED の色）は面でも線でも同じ色に写す。
等幅の書体を指定した要素には data-em を付け、型番や信号名の書体（でんきチップ）を当てる。本文はマルミーニャ。
18 px 以上の行にある電気特性の値（170 V、2.5 µs など）には data-el を付け、値の書体（ヘッドアップデイジー、24 px）を当てる。
でんきチップに無い字（Ω）は data-fill を付け、値の書体を倍の大きさで補う。
フォントは third_party/fonts（サブモジュールと、手で置くヘッドアップデイジー）から読む。取得先は docs/design/images/README.md。
ドットの書体なので、文字の大きさは 12・18・24・30・36 px にそろえる（2 倍で書き出すと 12 px の整数倍になる）。
対応表に無い色は変えずに残し、最後に一覧を出す。"""
import re, sys, pathlib

BOARD, PANEL, PANEL2 = '#1d5437', '#17442d', '#24623f'
SILK, SILK2, SILK3 = '#f3f1e7', '#c3d6c8', '#9dbba7'
LINE = '#7fae90'
IC = '#1b1c1f'
GOLD, TIN = '#e3bd62', '#8fd3e8'
# 彩度のある色は、面でも線でも同じ色に写す
SAT = {
 '#1d5fc4': GOLD, '#a84a00': TIN,
 '#f2c200': '#ffd633', '#b3261e': '#ff6a5c', '#d32f2f': '#ff6a5c', '#c62828': '#ff6a5c', '#c8372d': '#ff6a5c',
 '#2e7d32': '#6df08a', '#d9a396': '#c9776b',
}
# 文字・線として使われたとき
INK = {
 '#17212b': SILK, '#222222': SILK, '#4a5665': SILK2, '#5c6166': SILK2, '#6b7785': SILK3,
 '#ffffff': SILK, '#b8c2ce': LINE, '#c9cdd2': LINE, '#c9d1db': LINE, '#dde2e8': '#4f8868', '#e4e9ef': '#4f8868',
 '#f3f5f7': BOARD, '#f3f4f6': PANEL,
 '#173f84': '#f6dfa0', '#7a3500': '#c4ecf7', '#b67a12': '#ffd98a', '#8a2b0f': '#ffb9ad', '#8c2a1c': '#ffb9ad',
 '#e1ecfb': '#4c5a2b', '#fbe6d4': '#1f5a60', '#fde7cf': '#1f5a60', '#fff1d6': '#5c5120', '#ffe0d6': '#5e332c', '#fbeae6': '#5e332c',
}
# 面として使われたとき
SURF = {
 '#ffffff': PANEL, '#f3f5f7': BOARD, '#f3f4f6': PANEL, '#17212b': IC, '#222222': IC,
 '#dde2e8': PANEL2, '#e4e9ef': PANEL2, '#c9d1db': LINE, '#b8c2ce': LINE, '#c9cdd2': LINE,
 '#4a5665': '#3a7a57', '#5c6166': '#3a7a57', '#6b7785': '#3a7a57',
 '#e1ecfb': '#4c5a2b', '#fbe6d4': '#1f5a60', '#fde7cf': '#1f5a60', '#fff1d6': '#5c5120', '#ffe0d6': '#5e332c', '#fbeae6': '#5e332c',
 '#173f84': '#7a6224', '#7a3500': '#1f6f80', '#b67a12': '#ffd98a', '#8a2b0f': '#ffb9ad', '#8c2a1c': '#ffb9ad',
}
HEX = re.compile(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b')
unknown = set()
def norm(h):
    h = h.lower()
    if len(h) == 4: h = '#' + ''.join(c*2 for c in h[1:])
    return h
def m(h, table):
    k = norm(h)
    if k in SAT: return SAT[k]
    if k in table: return table[k]
    unknown.add(k); return h
def sub(val, table): return HEX.sub(lambda x: m(x.group(0), table), val)

SURF_PROPS = ('background', 'background-color')
def style(s, tag):
    decls = [d for d in s.split(';') if d.strip()]
    out = []; sat_bg = False
    for d in decls:
        if ':' not in d: out.append(d); continue
        p, v = d.split(':', 1); pl = p.strip().lower()
        if pl == 'font-size':
            v = re.sub(r'([\d.]+)px', lambda x: f'{min(snap(x.group(1)), 12) if tag == "p" and float(x.group(1)) < 21 else snap(x.group(1))}px', v)
        if pl in SURF_PROPS:
            if any(norm(h) in SAT for h in HEX.findall(v)): sat_bg = True
            v = sub(v, SURF)
        elif pl == 'fill':
            v = sub(v, INK if tag in ('text', 'tspan') else SURF)
        else:
            v = sub(v, INK)
        out.append(p + ':' + v)
    if sat_bg:
        out = [re.sub(r'(?i)^(\s*color\s*:)\s*' + re.escape(SILK), r'\1 ' + IC, d) for d in out]
    return ';'.join(out)

LINEY = ('path', 'line', 'polyline', 'polygon', 'circle', 'marker')
def tag_sub(mo):
    t = mo.group(0); name = mo.group(1).lower()
    if re.search(r'font-family\s*:[^;"]*[Mm]ono', t) and 'data-em' not in t:
        t = t[:-1].rstrip('/') + ' data-em="1"' + ('/>' if t.endswith('/>') else '>')
    t = re.sub(r'style="([^"]*)"', lambda x: 'style="' + style(x.group(1), name) + '"', t)
    def attr(x):
        a, v = x.group(1), x.group(2)
        if a == 'fill':
            table = INK if name in ('text', 'tspan') or name in LINEY else SURF
        else: table = INK
        return f'{a}="{sub(v, table)}"'
    t = re.sub(r'\b(fill|stroke|stop-color|flood-color)="([^"]*)"', attr, t)
    t = re.sub(r'\bfont-size="([\d.]+)(px)?"', lambda x: f'font-size="{snap(x.group(1))}"', t)
    return t

WORDS = [
 ('青はデータ、橙は機能選択と桁上げ、灰はプルアップ', '金はデータ、水色は機能選択と桁上げ、薄い緑はプルアップ'),
 ('青はデータ、橙は', '金はデータ、水色は'),
 ('青の太線は命令語のビット束、橙の線は制御信号', '金の太線は命令語のビット束、水色の線は制御信号'),
 ('太い青は 8bit、細い青は 3〜4bit、橙は 1 本の信号', '太い金は 8bit、細い金は 3〜4bit、水色は 1 本の信号'),
 ('青は複数本の信号、橙は 1 本の信号', '金は複数本の信号、水色は 1 本の信号'),
 ('黄色の箱は希少 IC', '金茶の箱は希少 IC'),
 ('灰色の数字が接点番号', '薄い色の数字が接点番号'),
]
def convert(html):
    for a, b in WORDS: html = html.replace(a, b)
    # <style> ブロックの中
    def css(mo):
        body = mo.group(2)
        body = re.sub(r'\{([^}]*)\}', lambda x: '{' + style(x.group(1), '') + '}', body)
        return mo.group(1) + body + mo.group(3)
    html = re.sub(r'(<style[^>]*>)(.*?)(</style>)', css, html, flags=re.S)
    html = re.sub(r'<([a-zA-Z][\w-]*)\b[^>]*>', tag_sub, html)
    return electrical(chrome(html))

# 電気特性の値（電圧・抵抗・容量・周波数・時間など）。18px 以上の行にあるものだけ、値の書体（24px）で組む
EL = re.compile(r'(?<![A-Za-z0-9])[+\-±]?\d+(?:\.\d+)?\s?(?:[kMmµμnp]?(?:Ω|V|Hz|F|W|s)|[mµμ]A|℃|°C)(?![A-Za-z0-9])')
FILL = 'Ω'  # でんきチップに無く、図の強調した英数字に出てくる字
VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr'}
def electrical(html):
    i = html.index('</helmet>') + len('</helmet>')
    out, sizes, names, ems = [html[:i]], [12.0], [''], [False]
    for tok in re.finditer(r'<!--.*?-->|<[^>]+>|[^<]+', html[i:], flags=re.S):
        t = tok.group(0)
        if t.startswith('<!--'):
            pass
        elif t.startswith('</'):
            if len(sizes) > 1: sizes.pop(); names.pop(); ems.pop()
        elif t.startswith('<'):
            name = re.match(r'<\s*([\w-]+)', t).group(1).lower()
            if not t.endswith('/>') and name not in VOID:
                mo = re.search(r'font-size\s*[:=]\s*"?\s*([\d.]+)', t)
                sizes.append(float(mo.group(1)) if mo else sizes[-1]); names.append(name)
                ems.append(ems[-1] or 'data-em=' in t)
        elif sizes[-1] >= 18 and names[-1] not in ('style', 'script'):
            w = 'tspan' if names[-1] in ('text', 'tspan') else 'span'
            t = EL.sub(lambda k: f'<{w} data-el="1">{k.group(0)}</{w}>', t)
        elif ems[-1] and sizes[-1] < 18 and names[-1] not in ('style', 'script'):
            # でんきチップに無い字は、値の書体を倍の大きさ（線の太さがそろう）で補う
            w = 'tspan' if names[-1] in ('text', 'tspan') else 'span'
            t = re.sub('[' + FILL + ']', lambda k: f'<{w} data-fill="1">{k.group(0)}</{w}>', t)
        out.append(t)
    return ''.join(out)

FONT_FILES = {  # third_party/fonts（または PCB_FONT_DIR）からの相対パス
    'MaruMinya': 'x12y12pxMaruMinya/fonts/ttf/x12y12pxMaruMinya.ttf',
    'DenkiChip': 'x8y12pxDenkiChip/fonts/ttf_no-bitmap/x8y12pxDenkiChip.ttf',
    'HeadUpDaisy': 'x14y24pxHeadUpDaisy.ttf',
}
def font_css():
    """書体の指定。フォントは data URI で埋め込む（書き出し用の一時ファイルにだけ入り、リポジトリには入らない）。"""
    import base64, os
    # 既定はサブモジュールのある third_party/fonts。別の場所に置いたときは環境変数 PCB_FONT_DIR で指定する
    d = os.environ.get('PCB_FONT_DIR') or pathlib.Path(__file__).resolve().parents[1] / 'third_party/fonts'
    missing = [f for f in FONT_FILES.values() if not (pathlib.Path(d) / f).is_file()]
    if missing:
        sys.exit('フォントが見つからない: ' + ', '.join(missing) + '。git submodule update --init third_party/fonts/x12y12pxMaruMinya'
                 ' third_party/fonts/x8y12pxDenkiChip を実行し、x14y24pxHeadUpDaisy.ttf を third_party/fonts/ に置く'
                 '（取得先は docs/design/images/README.md）')
    def face(fam):
        b = base64.b64encode((pathlib.Path(d) / FONT_FILES[fam]).read_bytes()).decode()
        return "@font-face{font-family:'" + fam + "';src:url(data:font/ttf;base64," + b + ") format('truetype')}"
    return ("<style>" + face('MaruMinya') + face('DenkiChip') + face('HeadUpDaisy') +
            ".pcb, .pcb *{font-family:'MaruMinya','BIZ UDGothic',monospace !important;font-weight:400 !important;font-synthesis:none}"
            ".pcb [data-em], .pcb [data-em] *{font-family:'DenkiChip','MaruMinya','BIZ UDGothic',monospace !important}"
            ".pcb [data-fill][data-fill]{font-family:'HeadUpDaisy','MaruMinya',monospace !important;font-size:24px !important;line-height:0 !important}"
            ".pcb [data-el][data-el]{font-family:'HeadUpDaisy','MaruMinya',monospace !important;font-size:24px !important;letter-spacing:0 !important}</style>")
def snap(px):
    px = float(px)
    return 12 if px < 14.5 else 18 if px < 20.5 else 24 if px < 27.5 else 30 if px < 33.5 else 36
def hole(pos):
    return f'<div style="position:absolute;{pos};width:18px;height:18px;border-radius:50%;background:#ffffff;border:6px solid #d9b45c;box-sizing:content-box"></div>'
HOLES = hole('left:16px;top:16px') + hole('right:16px;top:16px') + hole('left:16px;bottom:16px') + hole('right:16px;bottom:16px')
def chrome(html):
    # 既に付いている分は外してから付け直す
    if '<helmet>' in html:
        html = html.replace('<helmet>', '<helmet>\n' + font_css(), 1)
    else:
        html = html.replace('<x-dc>', '<x-dc>\n<helmet>' + font_css() + '</helmet>', 1)
    i = html.index('</helmet>') + len('</helmet>')
    mo = re.compile(r'<div\b([^>]*)>').search(html, i)
    attrs = mo.group(1)
    def st(x):
        v = x.group(1)
        v = re.sub(r'background(-color)?\s*:\s*[^;]+', 'background: ' + BOARD, v)
        if 'background' not in v: v += '; background: ' + BOARD
        return 'style="' + v.rstrip('; ') + '; position: relative; border-radius: 14px; overflow: hidden"'
    attrs2 = re.sub(r'style="([^"]*)"', st, attrs, count=1)
    if 'class=' not in attrs2: attrs2 = ' class="pcb"' + attrs2
    html = html[:mo.start()] + '<div' + attrs2 + '>' + html[mo.end():]
    j = html.rindex('</x-dc>'); k = html.rindex('</div>', 0, j)
    return html[:k] + HOLES + html[k:]

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    pathlib.Path(dst).write_text(convert(pathlib.Path(src).read_text(encoding='utf-8')), encoding='utf-8')
    if unknown: print('対応表に無い色（そのまま残した）:', src, sorted(unknown))
