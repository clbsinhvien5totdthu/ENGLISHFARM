# Chạy: python tools/pack_mekong.py  -> ghi mekong_assets.js từ img/mekong/*.png (pixel-art miền Tây, 1 điểm ảnh gốc = 1px màn hình như bộ Tiny Village)
#   seedshop.png      tiệm hạt giống (thay Plant Workshop cũ)
#   fisherhouse.png   nhà sàn ngư dân (Hồ Trăng)
#   boat_sheet.png    bảng ghe thuyền -> lấy chiếc ghe lớn ở giữa
#   banana.png        bụi chuối (rải khắp Nông trại / Thị trấn / Hồ)
#   dinh_original.png Đình làng gốc -> chỉnh màu cho hợp tông game (không sửa file gốc)
import base64, colorsys, io, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
D = "img/mekong/"
op = lambda p: Image.open(D + p).convert("RGBA")
def crop(im): return im.crop(im.getbbox())
def uri(im):
    b = io.BytesIO(); im.save(b, "PNG", optimize=True); return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()

def recolor_dinh(im):
    """Đình gốc quá tối/đen so với nhà Tiny Village: viền đen -> nâu đậm của game, gỗ sáng ấm hơn, ngói cam đất nung dịu hơn."""
    a = np.array(im).astype(float) / 255; out = a.copy()
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if a[y, x, 3] == 0: continue
            r, g, b = a[y, x, :3]; h, s, v = colorsys.rgb_to_hsv(r, g, b)
            if v < .07: out[y, x, :3] = (.18, .125, .10); continue            # viền / lỗ cửa: #2e201a (cùng viền nhà khác)
            if v >= .30 and s >= .35: v2, s2 = min(1, v * 1.22 + .05), s * .90     # ngói
            else: v2, s2 = min(1, v * 1.65 + .10), s * .95                        # gỗ / chân cột
            out[y, x, :3] = colorsys.hsv_to_rgb(h, min(1, s2), v2)
    return Image.fromarray((out * 255).round().astype(np.uint8), "RGBA")

def scale(im, k):  # thu nhỏ giữ nét pixel: BOX rồi cắt alpha cứng
    r = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BOX)
    p = np.array(r); p[..., 3] = np.where(p[..., 3] >= 128, 255, 0); return Image.fromarray(p, "RGBA")

shop = crop(op("seedshop.png"))
fisher = crop(op("fisherhouse.png"))
sheet = np.array(op("boat_sheet.png")); lab, n = ndi.label(ndi.binary_dilation(sheet[..., 3] > 0, iterations=2))
areas = [(lab == i + 1).sum() for i in range(n)]; big = int(np.argmax(areas)) + 1                  # thành phần lớn nhất = ghe hoàn chỉnh
m = (lab == big) & (sheet[..., 3] > 0); ys, xs = np.where(m); boat_a = sheet.copy(); boat_a[~m] = 0
boat = Image.fromarray(boat_a, "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
banana = crop(op("banana.png"))
dinh = recolor_dinh(crop(op("dinh_original.png")))
dinh = dinh.resize((round(dinh.width * 1.5), round(dinh.height * 1.5)), Image.NEAREST)   # Đình làng phóng 1.5x (cửa vừa người chơi); tọa độ cửa sổ trong anim_system.js tính theo ảnh đã phóng

M = {"seedshop": shop, "fisher": fisher, "boat": boat, "banana": banana, "bananaM": scale(banana, .7), "bananaS": scale(banana, .5), "dinh": dinh}
open("mekong_assets.js", "w").write("// Tự sinh bởi tools/pack_mekong.py từ img/mekong/*.png\nwindow.MEKONG=" + json.dumps({k: uri(v) for k, v in M.items()}) + ";\nwindow.MEKONG_SIZE=" + json.dumps({k: [v.width, v.height] for k, v in M.items()}) + ";\n")
for k, v in M.items(): v.save("/home/claude/mk_%s.png" % k)
print({k: v.size for k, v in M.items()})
