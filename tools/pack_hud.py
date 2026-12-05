"""Cắt UI mới (img/hud/full_source.png, 344x192) thành mảnh PNG trong img/hud/. Chữ cứng trong ảnh (DAY/MONEY/LEVEL, tên thanh, LV 10) được xóa
để game vẽ số liệu thật bằng chữ VT323. Chạy: python3 tools/pack_hud.py"""
import os, collections
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = os.path.join(ROOT, 'img/hud/')
im = Image.open(O + 'full_source.png').convert('RGBA'); px = im.load()
def save(name, box, fn=None):
    c = im.crop(box).copy()
    if fn: fn(c, box)
    c.save(O + name); print(name, c.size)
# --- 3 viên thuốc: xóa chữ, giữ icon; chép màu cột tham chiếu theo từng hàng (viên phẳng theo chiều ngang)
def pill(ref, x0, x1):
    def f(c, box):
        for y in range(c.height):
            col = px[ref, box[1] + y]
            for x in range(x0 - box[0], x1 - box[0] + 1):
                if c.getpixel((x, y))[3]: c.putpixel((x, y), col)
    return f
save('pill_day.png', (93, 12, 172, 37), pill(126, 124, 164))
save('pill_money.png', (178, 12, 253, 37), pill(201, 200, 246))
save('pill_level.png', (259, 12, 335, 37), pill(282, 282, 327))
# --- 2 thanh: giữ khung + ô icon, tô lại lòng thanh bằng màu nền tối; phần "đầy" là ô lặp 14x9 cắt từ chỗ chưa bị chữ che
def bar(name, fillname, y0, r0):
    def f(c, box):
        for r in range(r0, r0 + 9):
            col = px[300, y0 + r]
            for x in range(132 - box[0], 309 - box[0] + 1): c.putpixel((x, r), col)
    save(name, (109, y0, 314, y0 + 18), f)
    t = im.crop((134, y0 + r0, 148, y0 + r0 + 9)); t.save(O + fillname)
bar('bar_stamina.png', 'fill_stamina.png', 51, 4)
bar('bar_level.png', 'fill_level.png', 73, 5)
# --- khung chân dung: lòng nâu → trong suốt (flood fill từ tâm); xóa chữ "LV 10" trên huy hiệu
ring = im.crop((10, 31, 99, 119)).copy(); rp = ring.load(); W, H = ring.size
brown = rp[44, 44][:3]; seen = set(); st = [(44, 44)]
while st:
    x, y = st.pop()
    if (x, y) in seen or not (0 <= x < W and 0 <= y < H): continue
    p = rp[x, y]
    if p[3] == 0 or sum(abs(a - b) for a, b in zip(p[:3], brown)) > 40: continue
    seen.add((x, y)); rp[x, y] = (0, 0, 0, 0)
    st += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
# huy hiệu LV: vùng ~ (62..76, 15..29) trong ring
bg = (51, 118, 185)
for x in range(65, 74):
    for y in range(17, 28): rp[x, y] = bg + (255,)
# bỏ điểm ảnh lạc (cụm rời < 12 điểm)
alive = {(x, y) for x in range(W) for y in range(H) if rp[x, y][3]}; done = set()
for pt in list(alive):
    if pt in done: continue
    comp, st2 = set(), [pt]
    while st2:
        q = st2.pop()
        if q in comp or q not in alive: continue
        comp.add(q); st2 += [(q[0] + dx, q[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
    done |= comp
    if len(comp) < 12:
        for q in comp: rp[q] = (0, 0, 0, 0)
ring.save(O + 'ring.png'); print('ring', ring.size, 'hole px', len(seen), 'badge bg', bg)
# --- 4 nút (giữ nguyên chữ INVENTORY / MAP / DIARY / QUIT của UI gốc)
for n, y in (('inventory', 97), ('map', 118), ('diary', 140), ('quit', 161)):
    save('btn_%s.png' % n, (226, y, 334, y + 19))
