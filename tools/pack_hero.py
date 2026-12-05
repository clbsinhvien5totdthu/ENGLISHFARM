"""Ghép nhân vật chính mới (trước/sau/ngang) thành sprite sheet 9 cột x 3 hàng, khung 48x64, ghi hero_assets.js.
Nguồn: img/hero/An_clean_v3.aseprite (trước), left-right-an.gif (ngang, hướng phải), back.gif (sau).
Chạy: python3 tools/pack_hero.py  (cần frames: tools/_hero_frames.pkl do lần dựng đầu sinh ra)"""
import pickle, base64, io, json, os
from PIL import Image, ImageOps
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = pickle.load(open(os.path.join(ROOT, 'tools/_hero_frames.pkl'), 'rb'))
FW, FH, COLS = 48, 64, 9
rows = [(d['front'], 0), (d['back'], 4), ([ImageOps.mirror(f) for f in d['side']], 3)]  # ngang: lật để mặc định nhìn TRÁI (game lật khi đi phải)
sheet = Image.new('RGBA', (FW * COLS, FH * 3), (0, 0, 0, 0))
for r, (frs, dy) in enumerate(rows):
    for c, f in enumerate(frs):
        sheet.alpha_composite(f, (c * FW, r * FH + dy))
sheet.save(os.path.join(ROOT, 'img/hero/sheet.png'))
b = io.BytesIO(); sheet.save(b, 'PNG', optimize=True)
meta = {'hero': [FW, FH], 'heroCols': COLS,
        'heroAnim': {'down': {'row': 0, 'n': 6, 'stand': [0, 3], 'idle': 0, 'fps': 12},
                     'up':   {'row': 1, 'n': 7, 'stand': [1, 4], 'idle': 1, 'fps': 13},
                     'side': {'row': 2, 'n': 9, 'stand': [0, 5], 'idle': 0, 'fps': 15}}}
js = "// Tự sinh bởi tools/pack_hero.py — nhân vật chính mới (ghi đè ASSETS.hero của assets.js)\nwindow.ASSETS.hero=%s;\nObject.assign(window.ASSET_META,%s);\n" % (json.dumps('data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()), json.dumps(meta))
open(os.path.join(ROOT, 'hero_assets.js'), 'w').write(js)
print('ok', sheet.size, len(js))
