# The map a player opens in the Farlands is the owner's own drawing: frame, title and legend cut away, its lettering painted out (the game writes sharp names
# itself). python3 chart.py <drawing.jpg> <out.webp>. The cut is the trace rectangle of slimo-farlands.js: 59..1476 x 54..814 of 1536 x 864 = 0..6750 x 0..6000.
import sys, cv2, numpy as np
a = cv2.imread(sys.argv[1]); k = a.shape[1] / 1536; x0, x1, y0, y1 = [round(v * k) for v in (59, 1476, 54, 814)]; c = a[y0:y1, x0:x1].copy(); H, W = c.shape[:2]
rng = np.random.default_rng(4)
# The title: what lies under it is the ice and the sea just below, mirrored upwards.
def under(c, x0, x1, y):
    f = np.zeros((y, x1 - x0, 1), np.float32); src = c[y + 2:2 * y + 2, x0:x1][::-1]; c[:y, x0:x1] = src
under(c, 560, 1830, 78)
# The legend stood on open water.
lx, ly = 356, 1062; m = np.zeros((H, W), np.uint8); m[ly:, :lx] = 255; m[ly - 14:ly, 100:250] = 255; small = cv2.resize(c, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA); ms = cv2.resize(m, (small.shape[1], small.shape[0])); fill = cv2.inpaint(small, (ms > 0).astype(np.uint8), 4, cv2.INPAINT_TELEA)
fill = cv2.GaussianBlur(cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 14); wave = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 5); wave = wave / wave.std() * 1.6 + rng.normal(0, 1.2, (H, W)); f = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 4)[..., None]; c = (c * (1 - f) + (fill + wave[..., None]) * f).clip(0, 255).astype(np.uint8)
# Letters: dark on a light haze. Boxes in points of the cut.
boxes = [(430, 318, 735, 412), (1060, 436, 1340, 494), (1680, 206, 1990, 300), (2005, 134, 2160, 166), (1745, 724, 1995, 824), (916, 908, 1222, 1012), (445, 1046, 735, 1148)]; mask = np.zeros((H, W), np.uint8); g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY)
for u0, v0, u1, v1 in boxes:
    b = g[v0:v1, u0:u1]; q = cv2.morphologyEx(b, cv2.MORPH_CLOSE, np.ones((23, 23), np.uint8)); mask[v0:v1, u0:u1] = ((q.astype(int) - b) > 34).astype(np.uint8) * 255
mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
c = cv2.inpaint(c, mask, 5, cv2.INPAINT_TELEA)
# The scribbles along the rivers: the bank and the water are drawn again over them.
def stroke(c, p, w, col, soft=1.2, grain=2.):
    q = []; p = np.array(p, float); P = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, 14, endpoint=False): a, b, d, e = P[i - 1:i + 3]; q.append(.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3))
    q = np.array(q + [p[-1]]); m = np.zeros((H, W), np.uint8); cv2.polylines(m, [np.round(q * 16).astype(int)], False, 255, w, cv2.LINE_AA, 4); m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), soft)[..., None]
    return np.clip(c * (1 - m) + (np.array(col, float) + rng.normal(0, grain, (H, W, 1))) * m, 0, 255).astype(np.uint8)
at = lambda L: [(1030 + x / 3, 830 + y / 3) for x, y in L]; snow = (238, 231, 222)
c = stroke(c, at([(245, 105), (262, 140), (320, 182), (400, 205), (470, 218), (540, 262), (600, 306)]), 15, snow, 2.6); c = stroke(c, [(940 + x / 4, 490 + y / 4) for x, y in [(170, 300), (240, 292), (320, 262), (375, 205), (415, 200)]], 15, snow, 2.4)
river = at([(268, 60), (300, 112), (345, 150), (430, 166), (520, 190), (590, 226), (645, 272), (688, 325), (668, 385), (630, 440), (632, 512), (598, 572), (520, 612), (440, 652)]); c = stroke(c, river[2:-1], 25, snow, 1.6); c = stroke(c, river, 13, (96, 82, 62), .6, 1); c = stroke(c, river, 10, (192, 166, 124), .6, 2.4); c = stroke(c, river, 4, (208, 184, 146), 2.2, 2)
cv2.imwrite(sys.argv[2], c, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(c.shape, H / W)
