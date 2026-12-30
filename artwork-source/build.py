#!/usr/bin/env python3
"""새벽 등불지기 그림 묶기. 저장소 맨 위에서 `python3 -I artwork-source/build.py`로 돌린다(Pillow, numpy).

원본은 ninja-adventure/(CC0, Pixel-boy). 여기서 자르고, 밤 색으로 다시 칠하고, 우두머리 크기로 키우고,
없는 것(등불, 석등 불빛, 이무기, 종, 아이콘)은 점으로 찍어 web/art/lamp.webp 한 장과 web/src/art-map.js 를 만든다.
한 점은 놀이 화면의 한 점이다. 크기를 늘려 쓰지 않는다.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).resolve().parent; SRC = HERE / 'ninja-adventure'; OUT = HERE.parent / 'web'
INK = (12, 9, 22)

def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def load(p): return np.array(Image.open(SRC / p).convert('RGBA'))
def cut(a, x, y, w, h): return a[y:y + h, x:x + w].copy()
def paint(a, table):  # 색 하나를 다른 색으로
    o = a.copy()
    for k, v in table.items(): m = (a[..., 0] == rgb(k)[0]) & (a[..., 1] == rgb(k)[1]) & (a[..., 2] == rgb(k)[2]) & (a[..., 3] > 0); o[m, :3] = rgb(v)
    return o
def blank(w, h): return np.zeros((h, w, 4), np.uint8)
def put(dst, src, x, y):
    h, w = src.shape[:2]; X0, Y0 = max(0, x), max(0, y); X1, Y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if X1 <= X0 or Y1 <= Y0: return dst
    s = src[Y0 - y:Y1 - y, X0 - x:X1 - x]; m = s[..., 3] > 0; dst[Y0:Y1, X0:X1][m] = s[m]; return dst

# ── 점그림 키우기(한 점 크기는 그대로, 테두리도 한 점) ──────────────
def key(a): return (a[..., 0].astype(np.int64) << 24) | (a[..., 1].astype(np.int64) << 16) | (a[..., 2].astype(np.int64) << 8) | a[..., 3]
def unkey(k): return np.stack([(k >> 24) & 255, (k >> 16) & 255, (k >> 8) & 255, k & 255], -1).astype(np.uint8)
def s2(k):
    p = np.pad(k, 1, mode='edge'); C, U, D, L, R = p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]; h, w = k.shape; o = np.zeros((h * 2, w * 2), k.dtype); ok = (U != D) & (L != R)
    o[0::2, 0::2] = np.where(ok & (L == U), L, C); o[0::2, 1::2] = np.where(ok & (U == R), R, C); o[1::2, 0::2] = np.where(ok & (L == D), L, C); o[1::2, 1::2] = np.where(ok & (D == R), R, C); return o
def s3(k):
    p = np.pad(k, 1, mode='edge'); A, B, C, D, E, F, G, H, I = (p[y:y + k.shape[0], x:x + k.shape[1]] for y in range(3) for x in range(3)); h, w = k.shape; o = np.zeros((h * 3, w * 3), k.dtype); ok = (B != H) & (D != F)
    o[0::3, 0::3] = np.where(ok & (D == B), D, E); o[0::3, 1::3] = np.where(ok & (((D == B) & (E != C)) | ((B == F) & (E != A))), B, E); o[0::3, 2::3] = np.where(ok & (B == F), F, E)
    o[1::3, 0::3] = np.where(ok & (((D == B) & (E != G)) | ((D == H) & (E != A))), D, E); o[1::3, 1::3] = E; o[1::3, 2::3] = np.where(ok & (((B == F) & (E != I)) | ((H == F) & (E != C))), F, E)
    o[2::3, 0::3] = np.where(ok & (D == H), D, E); o[2::3, 1::3] = np.where(ok & (((D == H) & (E != I)) | ((H == F) & (E != G))), H, E); o[2::3, 2::3] = np.where(ok & (H == F), F, E); return o
def edge(m):  # 덩어리의 가장자리
    q = np.pad(~m, 1, constant_values=True); return m & (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:])
def spread(a, m, n):
    a, m = a.copy(), m.copy()
    for _ in range(n):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            src = np.roll(np.roll(m, dy, 0), dx, 1); t = src & ~m; c = np.roll(np.roll(a, dy, 0), dx, 1); a[t] = c[t]; m |= t
    return a
def big(a, k):
    solid = a[..., 3] > 0; dark = solid & (a[..., :3].astype(int).sum(-1) < 40); rim = dark & edge(solid)
    inner = spread(a, solid & ~rim, 3); inner[..., 3] = 255; f = s3 if k == 3 else s2
    col, sil = unkey(f(key(inner))), f(solid.astype(np.int64)) > 0
    # 위는 밝게, 아래는 어둡게 한 겹 넣어 둥근 몸으로 보이게
    o = np.zeros(sil.shape + (4,), np.uint8); o[sil] = col[sil]; o[sil, 3] = 255
    r1 = edge(sil); r2 = edge(sil & ~r1); up = np.roll(sil, 2, 0); dn = np.roll(sil, -2, 0); body = o[..., :3].astype(int).sum(-1) > 60
    lit = r2 & ~up & body; low = (r2 | edge(sil & ~r1 & ~r2)) & ~dn & body
    o[lit, :3] = np.clip(o[lit, :3].astype(int) + 46, 0, 255); o[low, :3] = (o[low, :3] * 0.72).astype(np.uint8); o[r1] = (*INK, 255); return o
def bigsheet(a, k):  # 16칸 시트를 통째로
    h, w = a.shape[0] // 16, a.shape[1] // 16; o = blank(w * 16 * k, h * 16 * k)
    for y in range(h):
        for x in range(w): put(o, big(cut(a, x * 16, y * 16, 16, 16), k), x * 16 * k, y * 16 * k)
    return o
def turn(a, deg):  # 점을 살려 돌리기: 여덟 배로 키워 돌리고 가운데 점을 고른다
    k = s2(s2(s2(key(a)))); h, w = a.shape[:2]; c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); yy, xx = np.mgrid[0:h, 0:w]; X = (xx + 0.5 - w / 2); Y = (yy + 0.5 - h / 2)
    sx = ((X * c + Y * s + w / 2) * 8).astype(int); sy = ((-X * s + Y * c + h / 2) * 8).astype(int); ok = (sx >= 0) & (sy >= 0) & (sx < w * 8) & (sy < h * 8); o = np.zeros((h, w), np.int64); o[ok] = k[sy[ok], sx[ok]]; return unkey(o)
def ring_ink(a):  # 검은 테두리 한 점
    m = a[..., 3] > 0; q = np.pad(m, 1); near = q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]; o = a.copy(); o[near & ~m] = (*INK, 255); return o
def row(frames): h = max(f.shape[0] for f in frames); o = blank(sum(f.shape[1] for f in frames), h); x = 0; [put(o, f, sum(g.shape[1] for g in frames[:i]), 0) for i, f in enumerate(frames)]; return o

# ── 점 찍기 ───────────────────────────────────────────
class Pen:
    def __init__(s, w, h): s.a = blank(w, h); s.yy, s.xx = np.mgrid[0:h, 0:w]
    def m(s, mask, c): s.a[mask] = (*rgb(c), 255); return s
    def dot(s, x, y, c): return s.rect(x, y, 1, 1, c)
    def rect(s, x, y, w, h, c): return s.m((s.xx >= x) & (s.xx < x + w) & (s.yy >= y) & (s.yy < y + h), c)
    def oval(s, cx, cy, rx, ry, c): return s.m(((s.xx + 0.5 - cx) / rx) ** 2 + ((s.yy + 0.5 - cy) / ry) ** 2 <= 1, c)
    def line(s, x0, y0, x1, y1, c, r=0.6):
        dx, dy = x1 - x0, y1 - y0; n = max(1e-6, dx * dx + dy * dy); t = np.clip(((s.xx + 0.5 - x0) * dx + (s.yy + 0.5 - y0) * dy) / n, 0, 1); return s.m(np.hypot(s.xx + 0.5 - x0 - t * dx, s.yy + 0.5 - y0 - t * dy) <= r, c)
    def poly(s, pts, c):
        ins = np.zeros(s.xx.shape, bool); j = len(pts) - 1
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[j]; X, Y = s.xx + 0.5, s.yy + 0.5; hit = ((yi > Y) != (yj > Y)) & (X < (xj - xi) * (Y - yi) / ((yj - yi) or 1e-9) + xi); ins ^= hit; j = i
        return s.m(ins, c)
    def ink(s): s.a = ring_ink(s.a); return s
    def end(s): return s.a

ITEMS = {}
def add(name, a, n=1, at=None): ITEMS[name] = (a, n, at)  # n 은 옆으로 이은 장 수, at 은 발 자리

# ── 등불지기 다섯 ─────────────────────────────────────
for i, n in enumerate((17, 3, 19, 16, 10)):
    a = load(f'characters/{n}.png'); rest = []
    for d in range(4):  # 숨쉬기: 허리 한 줄을 접어 머리를 한 점 내린다
        c = cut(a, d * 16, 0, 16, 16); q = blank(16, 16); q[1:10] = c[0:9]; q[10:] = c[10:]; rest.append(q)
    sheet = blank(64, 128); put(sheet, a, 0, 0); put(sheet, row(rest), 0, 112); add(f'keeper{i}', sheet, 4, (8, 15))

# ── 그을음 무리 ───────────────────────────────────────
FOE = {
    'soot': (18, {'3ac3b2': '7257b4', '3d4870': '2f2452', 'b6f9e6': 'c3a9f2', '42849f': '4c3a86', 'ffffff': 'ffe27a'}),
    'mouse': (21, {'a45738': '6b6890', 'f1b773': 'cfc9ea', '765144': '45426a'}),
    'leafbat': (9, {'ed2727': '3d8f52', 'e2a92d': '9ad84e', 'fcdbb1': 'f0f7c8'}),
    'scare': (10, {'e2a92d': 'd8b45e', 'd9631c': '94603c', 'b4290e': 'ff4d4d'}),
    'moss': (3, {}),
    'coal': (2, {'ed2727': 'b81f52', 'fd6a37': 'e63f74', 'fe965c': 'ff84a4', 'fcdbb1': 'ffe9f0'}),
    'mistgob': (14, {'3ac3b2': '74bfe0', '42849f': '4d86b8', '3d4870': '35497c'}),
    'frog': (22, {}),
    'snake': (12, {'8dbc25': '46b4b4', '1e9239': '227a86', 'fcdbb1': 'eef8f2'}),
    'snuff': (7, {'ffffff': 'e4e9ff', '13dba0': '8492d8', '862b26': '4b3c66', 'f5fcff': 'ffffff'}),
    'eyebud': (17, {'13dba0': 'cf4d9c', '318d72': '7c2f7c', 'b6f9e6': 'f4b0dc', 'fe965c': 'ffd84a', 'fd6a37': 'f0a020'}),
    'moth': (13, {'e2a92d': 'b3aca8', 'cd5927': '757078', '9ba7aa': 'd8d3d8', 'fcdbb1': 'f4ebe0'}),
    'haetae': (8, {'b64e2e': '9298a4', '781a32': '555a68', 'ff814a': 'd6dae2', 'ffffff': 'ffd94a'}),
    'shaman': (11, {'781a32': '2c3278', 'b64e2e': '4f5cc0', '9a2459': '9a62e0', 'ed2727': 'ff6a86'}),
    'roller': (16, {'114150': '43225a', '1e9239': '8a46ae', 'ed2727': 'ffd04a'}),
}
for name, (n, t) in FOE.items(): add(name, paint(load(f'monsters/{n}.png'), t), 4, (8, 15))
base = load('monsters/18.png')
add('bigmoss', bigsheet(load('monsters/3.png'), 2), 4, (16, 31))
add('elite', bigsheet(paint(base, {'3ac3b2': '6a4bb0', '3d4870': '281d4a', 'b6f9e6': 'c9aef8', '42849f': '463482', 'ffffff': 'ffe27a'}), 2), 4, (16, 31))
add('elite1', bigsheet(paint(base, {'3ac3b2': 'b03a5c', '3d4870': '4a1630', 'b6f9e6': 'ffb0c4', '42849f': '7e2746', 'ffffff': 'ffe27a'}), 2), 4, (16, 31))
add('elite2', bigsheet(paint(base, {'3ac3b2': '3b8f9c', '3d4870': '173a50', 'b6f9e6': 'b4f4ee', '42849f': '27657c', 'ffffff': 'ffe27a'}), 2), 4, (16, 31))
add('gloom', bigsheet(paint(load('monsters/7.png'), {'ffffff': 'f1ecff', '13dba0': '5a37a0', '862b26': '2b1a4e', 'f5fcff': 'ffffff', '232835': '3a1466'}), 3), 4, (24, 46))

# 밤까마귀 대장: 날갯짓 네 장과 부리를 벌린 두 장, 내리꽂는 몸 열여섯 방향
NIGHT, FEATHER, PALE, BEAK, HORN = '2c2658', '4a4390', '7a70c0', 'f0a83c', 'b8702c'
def crow(up, cry=0):
    p = Pen(68, 56); c = 34; y = 1 - up
    for q in (-1, 1):
        X = lambda x: c + q * x
        W = {-1: [(5, 22), (15, 9), (31, 3), (32, 14), (27, 12), (26, 22), (21, 18), (18, 28), (13, 23), (8, 34)], 0: [(5, 21), (16, 14), (32, 19), (30, 30), (26, 26), (23, 36), (18, 30), (14, 38), (8, 36)], 1: [(5, 21), (17, 20), (27, 36), (22, 43), (20, 36), (15, 44), (13, 37), (8, 40)]}[-up]
        p.poly([(X(x), v) for x, v in W], NIGHT); n = len(W)
        p.poly([(X(x * 0.93), v * 0.93 + 1.4) for x, v in W[:3]] + [(X(W[4][0] * 0.86), W[4][1] * 0.94), (X(9), 27)], FEATHER)
        p.line(X(6), 22, X(W[1][0]), W[1][1] + 1.6, PALE, 0.9).line(X(W[1][0]), W[1][1] + 1.6, X(W[2][0] - 2), W[2][1] + 2, PALE, 0.8)
        for k in range(4, n - 1, 2): p.line(X(W[k][0] * 0.98), W[k][1] - 1, X(W[1][0] * 0.72), W[1][1] + 7, NIGHT, 0.7)
        p.line(X(4), 43, X(5), 49, HORN, 0.9).line(X(5), 49, X(8), 51, BEAK, 0.8).line(X(5), 49, X(3), 51, BEAK, 0.8)
    p.poly([(c - 6, 40), (c + 6, 40), (c + 8, 51), (c + 3, 47), (c, 53), (c - 3, 47), (c - 8, 51)], NIGHT)
    p.oval(c, 31, 10, 13, '3a3478').oval(c, 33, 7, 10, FEATHER)
    for r in range(4): [p.poly([(c - 5 + i * 4 + (r % 2) * 2 - 2, 25 + r * 4), (c - 1 + i * 4 + (r % 2) * 2 - 2, 25 + r * 4), (c - 3 + i * 4 + (r % 2) * 2 - 2, 28.6 + r * 4)], PALE) for i in range(3)]
    for x, v in ((-7, 5), (-3, 1), (2, 0), (6, 4)): p.poly([(c + x - 2.4, 11), (c + x, v), (c + x + 2.6, 11)], NIGHT)
    p.oval(c, 15, 10, 9, '3a3478').oval(c, 13, 8, 6, FEATHER)
    for q in (-1, 1): p.oval(c + q * 5, 15.4, 3, 2.8, 'ffe27a').oval(c + q * 4.4, 16, 1.2, 1.5, 'c0203a').line(c + q * 1.6, 13.6, c + q * 8.4, 10.8, NIGHT, 1.1)
    if cry: p.poly([(c - 5, 18), (c + 5, 18), (c + 3, 22), (c, 23), (c - 3, 22)], BEAK).poly([(c - 3, 22), (c + 3, 22), (c + 2.4, 28), (c - 2.4, 28)], '7a1838').poly([(c - 3, 27), (c + 3, 27), (c, 32)], HORN)
    else: p.poly([(c - 5, 18), (c + 5, 18), (c + 1.4, 28), (c, 30), (c - 1.4, 28)], BEAK).poly([(c - 5, 18), (c, 20), (c, 30), (c - 1.4, 28)], 'ffcf70').line(c, 20, c, 29, HORN, 0.6)
    return p.ink().end()
add('crow', row([crow(1), crow(0), crow(-1), crow(0), crow(1, 1), crow(0, 1)]), 6, (34, 53))
def dive():
    p = Pen(60, 60)
    for q in (-1, 1):
        Y = lambda v: 30 + q * v
        p.poly([(40, Y(3)), (30, Y(13)), (9, Y(22)), (15, Y(16)), (5, Y(15)), (15, Y(10)), (4, Y(8)), (20, Y(3))], NIGHT).poly([(38, Y(4)), (30, Y(11)), (16, Y(18)), (20, Y(12)), (14, Y(11)), (24, Y(4))], FEATHER).line(39, Y(4), 30, Y(12), PALE, 0.9).line(30, Y(12), 14, Y(20), PALE, 0.7)
    p.poly([(18, 26), (2, 24), (7, 30), (2, 36), (18, 34)], NIGHT).oval(30, 30, 15, 6.4, '3a3478').oval(31, 30, 11, 4, FEATHER)
    p.oval(43, 30, 7.4, 6.6, '3a3478').oval(43, 30, 5.4, 4.6, FEATHER).poly([(47, 25.6), (59, 30), (47, 34.4)], BEAK).poly([(47, 25.6), (59, 30), (47, 30)], 'ffcf70')
    for q in (-1, 1): p.oval(45, 30 + q * 4.2, 2, 1.7, 'ffe27a').dot(46, int(30 + q * 4.2), 'c0203a')
    return p.ink().end()
add('dive', row([turn(dive(), i * 22.5) for i in range(16)]), 16, (30, 30))

# 늪 이무기: 머리 열여섯 방향(입 다묾·벌림), 몸통
def serpent_head(deg, mouth):
    p = Pen(52, 52); c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); at = lambda x, y: (26 + x * c - y * s, 26 + x * s + y * c)
    def oval(x, y, r, col): X, Y = at(x, y); p.oval(X, Y, r, r, col)
    for q in (-1, 1):
        for a, b, l in ((-13, 4, 21), (-11, 8, 19), (-7, 10, 14)): p.poly([at(a + 6, q * (b - 4)), at(a + 8, q * (b + 1.6)), at(-l, q * (b + 3))], 'e08a30'); p.line(*at(a + 5, q * (b - 1)), *at(-l + 2, q * (b + 2.4)), 'ffc85a', 0.7)
        p.line(*at(-1, q * 7), *at(-9, q * 14), 'f4e6b4', 1.7).line(*at(-9, q * 14), *at(-17, q * 16), 'f4e6b4', 1.2).line(*at(-7, q * 12), *at(-9, q * 19), 'f4e6b4', 1.1)
        p.line(*at(15, q * 5), *at(21, q * 11), 'c8f8d8', 0.8).line(*at(21, q * 11), *at(16, q * 17), 'c8f8d8', 0.7)
    for x, r in ((-6, 10), (0, 9.6), (6, 7.6), (11, 6.6), (15, 6.4)): oval(x, 0, r, '1f6f62')
    for x, r in ((-6, 8), (0, 7.6), (6, 5.8), (11, 4.8), (15, 4.6)): oval(x, 0, r, '34a184')
    if mouth:
        p.poly([at(6, 0), at(13, -5), at(21.4, -3.4), at(21.4, 3.4), at(13, 5)], '7a1838').poly([at(10, 0), at(15, -2), at(20, 0), at(15, 2)], 'e0587a')
        for q in (-1, 1): [p.poly([at(x, q * 5.2), at(x + 2.6, q * 5), at(x + 1.4, q * 1.8)], 'fff8e0') for x in (12, 16)]
    else:
        oval(16.6, 0, 4, '6fd6a8')
        for q in (-1, 1): oval(18, q * 2.2, 1, '12403a')
    for x, r in ((-9, 3.6), (-4, 3.4), (1, 2.8), (5, 2)): oval(x, 0, r, '6fd6a8')
    for q in (-1, 1): X, Y = at(5, q * 6.2); p.oval(X, Y, 2.9, 2.9, 'ffe27a'); X, Y = at(6, q * 6.4); p.oval(X, Y, 1.3, 1.3, '5a0f1a'); p.line(*at(0.5, q * 4.2), *at(8, q * 3.4), '12403a', 0.8)
    return p.ink().end()
add('serpent', np.concatenate([row([serpent_head(i * 22.5, m) for i in range(16)]) for m in (0, 1)]), 16, (26, 26))
def seg(r, col): p = Pen(28, 28); p.poly([(14 - r * 0.42, 16 - r * 0.8), (14 + 1, 14 - r * 1.16), (14 + r * 0.42, 16 - r * 0.8)], 'e08a30'); p.oval(14, 16, r, r * 0.9, col[0]); p.oval(14, 14.8, r - 1.6, r * 0.9 - 2, col[1]); p.oval(14, 12.6, r * 0.6, r * 0.38, col[2]); [p.oval(14 + math.cos(t) * r * 0.62, 16 + math.sin(t) * r * 0.5, 1.4, 1.1, col[0]) for t in (0.5, 1.57, 2.64)]; return p.ink().end()
add('segment', row([seg(11, ('1b6358', '2f9a7e', '66cfa2')), seg(10, ('1b6358', '2b8f76', '5cc498')), seg(8.4, ('195a50', '27846c', '52b88c')), seg(6, ('195a50', '237a64', '49ab82')), seg(3.8, ('195a50', '237a64', '49ab82'))]), 5, (14, 15))
def hand(shut):
    p = Pen(26, 26)
    if shut: p.oval(13, 14, 8.6, 7.6, '5a37a0'); p.oval(13, 12.6, 7, 5.4, '7a53c8'); [p.oval(7.6 + i * 3.6, 17.4, 2.1, 2.6, 'cbb6f6') for i in range(4)]
    else: [p.line(13, 14, 4 + i * 4.5, 3 + abs(i - 2) * 1.6, '7a53c8', 1.9) for i in range(5)]; [p.oval(4 + i * 4.5, 3.4 + abs(i - 2) * 1.6, 1.6, 1.6, 'cbb6f6') for i in range(5)]; p.oval(13, 16, 7.4, 6.4, '5a37a0'); p.oval(13, 14.8, 5.8, 4.6, '7a53c8')
    return p.ink().end()
add('hand', row([hand(0), hand(1)]), 2, (13, 22))

# ── 날아다니는 것과 줍는 것 ──────────────────────────────
def lamp(lit, w=10, h=13):
    p = Pen(w, h); p.rect(4, 0, 2, 1, 'd8a24a').rect(3, 1, 4, 1, 'a8662c').rect(2, 2, 6, 1, 'd8893c').rect(2, 3, 6, 6, ('7a4a2e', 'ffd76a', 'ffe9a0')[lit]).rect(4, 4, 2, 4, ('4a2c22', 'fff6cf', 'ffffff')[lit]).rect(2, 9, 6, 1, 'd8893c').rect(3, 10, 4, 1, 'a8662c'); return p.ink().end()
add('lantern', row([lamp(0), lamp(1), lamp(2)]), 3, (5, 1))
def orb(r, c): p = Pen(14, 14); p.oval(7, 7, r + 1.4, r + 1.4, c[0]); p.oval(7, 7, r, r, c[1]); p.oval(6.4, 6.4, r * 0.55, r * 0.55, c[2]); return p.end()
add('orb', row([orb(r, ('e0762a', 'ffc84a', 'fffbe0')) for r in (3, 3.6, 3, 2.6)]), 4, (7, 7)); add('sun', row([orb(r, ('ff8a2a', 'ffe06a', 'ffffff')) for r in (4.4, 5, 4.4, 4)]), 4, (7, 7))
add('dark', row([orb(r, ('5a1650', 'e0408c', 'ffd8ee')) for r in (3, 3.7, 3.2, 2.7)]), 4, (7, 7)); add('fly', row([orb(r, ('7aa82a', 'd8ff6a', 'ffffff')) for r in (1.6, 2.2, 1.8, 1.2)]), 4, (7, 7))
add('salt', row([Pen(9, 9).poly([(4.5, 0.5), (8, 4.5), (4.5, 8.5), (1, 4.5)], 'bfe0f2').poly([(4.5, 1.5), (6.4, 4.4), (4.5, 5), (2.6, 4.4)], 'ffffff').ink().end(), Pen(9, 9).rect(2, 2, 5, 5, 'bfe0f2').rect(2, 2, 3, 3, 'ffffff').ink().end()]), 2, (4, 4))
def spin(a, n): return row([turn(a, i * 360 / n) for i in range(n)])
add('needle', spin(Pen(18, 18).line(3, 9, 14, 9, '3f9a4e', 1.3).line(6, 8.4, 14, 8.6, 'b6f08a', 0.6).ink().end(), 16), 16, (9, 9)); add('gust', spin(Pen(18, 18).line(2, 9, 15, 9, '7ad8a8', 1.8).line(5, 8.4, 15, 8.6, 'eafff2', 0.8).ink().end(), 16), 16, (9, 9))
add('quill', spin(Pen(18, 18).poly([(2, 9), (7, 5.6), (15, 8.6), (15, 9.4), (7, 12.4)], '3a3478').line(3, 9, 15, 9, 'cfc8f0', 0.6).ink().end(), 16), 16, (9, 9))
kt = Pen(18, 22); kt.poly([(9, 1), (16, 8), (9, 16), (2, 8)], 'fff3ea').poly([(9, 1), (16, 8), (9, 8)], 'f07a9a').poly([(2, 8), (9, 8), (9, 16)], '7ac0f0').oval(9, 8, 2.2, 2.2, 'ffd24a').line(9, 16, 7, 19, 'f07a9a', 0.7).line(7, 19, 10, 21.5, 'f07a9a', 0.7); kt.ink()
dk = Pen(18, 22); dk.poly([(9, 1), (17, 7), (12, 15), (6, 15), (1, 7)], 'e0402c').poly([(9, 3), (14, 7), (9, 12), (4, 7)], 'ffb03a').rect(6, 6, 2, 2, 'fffbe0').rect(10, 6, 2, 2, 'fffbe0').line(9, 15, 6, 19, 'ffd24a', 0.9).line(6, 19, 11, 21.5, 'ffd24a', 0.8); dk.ink()
add('kite', row([kt.end(), turn(kt.end(), 9), kt.end(), turn(kt.end(), -9)]), 4, (9, 9)); add('dragon', row([dk.end(), turn(dk.end(), 9), dk.end(), turn(dk.end(), -9)]), 4, (9, 9))
pot = Pen(14, 14); pot.oval(7, 9, 5, 4.4, '8a4a2c').oval(7, 8, 4, 3, 'b8663a').rect(3, 4, 8, 2, '5a2c1c').rect(4, 3, 6, 2, 'ff9a3a').rect(6, 1, 2, 3, 'ffe06a'); add('pot', row([turn(pot.ink().end(), a) for a in (0, 90, 180, 270)]), 4, (7, 7))
coin = load('items/coin-2.png'); add('coin', row([cut(coin, i * 10, 0, 10, 10) for i in range(4)]), 4, (5, 9))
def gem(c, r):
    out = []
    for f in (0, 1, 2, 1): p = Pen(11, 11); p.poly([(5.5, 5.5 - r), (5.5 + r * 0.72, 5.5), (5.5, 5.5 + r), (5.5 - r * 0.72, 5.5)], c[0]).poly([(5.5, 5.5 - r * 0.7), (5.5 + r * 0.3, 5.5), (5.5, 5.5 + 0.4), (5.5 - r * 0.45, 5.5)], c[1]); p.ink(); (f == 1 and p.dot(4, 3, 'ffffff')); (f == 2 and p.dot(6, 6, 'ffffff').dot(4, 4, 'ffffff')); out.append(p.end())
    return row(out)
add('gem0', gem(('3f8ff0', 'b0e4ff'), 3.4), 4, (5, 8)); add('gem1', gem(('2fb86a', 'b8ffd0'), 4.2), 4, (5, 8)); add('gem2', gem(('e0508a', 'ffd0e4'), 5), 4, (5, 8))
rice = load('items/onigiri.png'); add('rice', ring_ink(rice), 1, (8, 13)); add('rice2', ring_ink(rice), 1, (8, 13))
bag = lambda o: Pen(18, 18).oval(9, 11, 6.4, 5.4, 'c8324a').oval(8, 10, 4.6, 3.8, 'ea5a68').rect(5, 5, 8, 2, 'ffd24a').poly([(5, 5), (13, 5), (15, 1 - o), (9, 3 - o), (3, 1 - o)], 'c8324a').rect(8, 9, 2, 4, 'ffe9a0').rect(7, 10, 4, 2, 'ffe9a0').ink().end()
add('bag', row([bag(0), bag(1)]), 2, (9, 16))
add('magnet', Pen(14, 14).poly([(1, 2), (5, 2), (5, 8), (9, 8), (9, 2), (13, 2), (13, 9), (10, 12.6), (4, 12.6), (1, 9)], 'd8344a').rect(1, 1, 4, 3, 'e8ecf4').rect(9, 1, 4, 3, 'e8ecf4').ink().end(), 1, (7, 12))
add('cracker', Pen(12, 16).rect(3, 5, 6, 9, 'e0402c').rect(3, 7, 6, 2, 'ffd24a').rect(3, 11, 6, 1, 'ffd24a').rect(5, 2, 2, 3, 'd8c8a0').rect(5, 1, 2, 1, 'fff0a0').ink().end(), 1, (6, 14))
add('oil', Pen(12, 14).oval(6, 9, 4.4, 4, 'c88a2a').oval(5, 8, 2.8, 2.4, 'ffd24a').rect(4, 2, 4, 4, 'e8dcc0').rect(4, 1, 4, 1, '9a6a3a').ink().end(), 1, (6, 12))

# ── 효과: 32칸 띠 ────────────────────────────────────
def fx(name, n, take=None, t=None):
    a = load(f'fx/{n}.png'); k = a.shape[1] // 32; fr = [cut(a, i * 32, 0, 32, 32) for i in (take or range(k))]; fr = [paint(f, t) if t else f for f in fr if f[..., 3].any()]; add(name, row(fr), len(fr), (16, 16))
fx('puff', 18); fx('ring', 2); fx('spark', 5); fx('flash', 3); fx('burst', 12); fx('water', 15); fx('bite', 17); fx('smoke', 1)
for name, n in (('slash', 8), ('claw', 20)):
    a = load(f'fx/{n}.png'); fr = [cut(a, i * 32, 0, 32, 32) for i in range(a.shape[1] // 32)]; fr = [f for f in fr if f[..., 3].any()]; add(name, np.concatenate([row([turn(f, d * 45) for f in fr]) for d in range(8)]), len(fr), (16, 16))
def flame(i, pal, w=14, h=18):
    p = Pen(w, h); t = i / 6 * 2 * math.pi; lean = math.sin(t) * 1.4; tall = 1 + 0.12 * math.sin(t * 2 + 1)
    for c, r, up in ((pal[0], 5.4, 14), (pal[1], 4, 10), (pal[2], 2.4, 6)):
        p.oval(w / 2, h - 5, r, r * 0.86, c); p.poly([(w / 2 - r, h - 5.4), (w / 2 + lean * 1.2 - r * 0.34, h - 5 - up * tall * 0.62), (w / 2 + lean * 2, h - 4 - up * tall), (w / 2 + lean + r * 0.5, h - 5 - up * tall * 0.5), (w / 2 + r, h - 5.4)], c)
    return p.end()
add('fire', row([flame(i, ('e8461e', 'ff9a2e', 'fff0a0')) for i in range(6)]), 6, (7, 16)); add('fire2', row([flame(i, ('5a35d8', '8f7aff', 'e8f0ff')) for i in range(6)]), 6, (7, 16))
def lick(i): p = Pen(9, 10); s = (0, 1, 0, -1)[i]; p.poly([(1, 9), (3 + s, 4), (4.5 + s, 0.5 + (i % 2)), (7, 4), (8, 9)], 'ff9a2e').poly([(3, 9), (4.5 + s * 0.5, 4), (6.4, 9)], 'fff0a0'); return p.end()
add('lick', row([lick(i) for i in range(4)]), 4, (4, 9))

# ── 땅과 놓인 것 ──────────────────────────────────────
T = load('tileset.png'); t = lambda c, r, w=1, h=1: cut(T, c * 16, r * 16, w * 16, h * 16)
def tex(name, *cells): add('t_' + name, row(list(cells)), len(cells))
spot = lambda x, y: cut(T, x, y, 16, 16)
tex('grass', t(22, 11), t(23, 11)); tex('field', t(25, 11), spot(25 * 16, 11 * 16)[:, ::-1]); tex('soil', t(21, 16), spot(21 * 16 - 4, 15 * 16 + 9), spot(21 * 16 + 5, 16 * 16 + 3)); tex('sand', t(18, 6), t(22, 6)); moon = lambda a: np.dstack([np.clip(a[..., :3] * np.array([0.80, 0.80, 0.93]), 0, 255), a[..., 3:]]).astype(np.uint8)  # 달빛 받은 돌
tex('stone', *map(moon, (t(26, 11), t(26, 11), t(26, 11)[::-1], t(24, 14)))); tex('moss', spot(22 * 16, 22 * 16), t(27, 23), t(27, 22), t(26, 26));
def boards(a, side):  # 널판 끝의 검은 줄을 빼고 이어 붙인다. 가장자리는 art.js 가 그린다
    a = a.copy()
    if side: a[:, 0] = a[:, 1]; a[:, 15] = a[:, 14]
    else: a[13:] = a[10:13]; a[0] = a[1]
    return a
tex('plankV', boards(t(25, 8), 0), boards(t(26, 8), 0)); tex('plankH', boards(spot(25 * 16, 6 * 16 + 2), 1), boards(spot(25 * 16, 6 * 16 + 5), 1)); tex('water', t(20, 8), t(23, 7), t(23, 9))
def clump(c, r): a = t(c, r, 4, 3); a[:16, :16] = 0; a[:16, 48:] = 0; return a  # 무리 그림 위 두 귀퉁이에는 다른 물건이 있다
def prop(name, a, at=None):
    ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; add(name, a, 1, at or (a.shape[1] // 2, a.shape[0] - 2))
prop('tree', t(0, 10, 2, 2)); prop('trees', clump(2, 9)); prop('pine', t(6, 10, 2, 2)); prop('pines', clump(8, 9)); prop('rock', t(12, 10, 2, 2)); prop('rocks', clump(14, 9)); prop('stone1', t(17, 9)); prop('stone2', t(1, 7)); prop('stone3', t(3, 6)); prop('bush', t(0, 6)); prop('bloom', t(11, 8, 2, 2)); prop('fern', t(13, 9)); prop('fern2', t(13, 8)); prop('stump', t(9, 8)); prop('bigstump', t(6, 18, 2, 2))
prop('dead', t(0, 28, 2, 2)); prop('deads', clump(2, 27)); prop('boulder', t(8, 25, 2, 2)); prop('boulder2', t(10, 25, 2, 2)); prop('house', t(0, 0, 4, 3)); prop('house2', t(8, 0, 4, 3)); prop('hall', t(12, 0, 4, 3)); prop('hut', t(16, 0, 3, 2)); prop('gate', t(0, 3, 3, 2)); prop('cart', t(5, 8, 2, 2)); prop('cart2', t(7, 8, 2, 2)); prop('boat', t(26, 10, 2, 1)); prop('sign', t(14, 6, 3, 1)); prop('cross', t(8, 7)); prop('buddha', t(26, 0, 2, 2)); prop('bear', t(23, 24, 2, 3)); prop('toad', t(25, 24, 2, 2)); prop('golem', t(23, 27, 2, 2)); prop('barrel', t(5, 6, 1, 2)); prop('boxes', t(6, 7, 2, 1)); prop('jar', t(12, 3)); prop('flag', t(8, 4, 2, 2)); prop('pillar', t(4, 3, 1, 3)); prop('wheat', t(3, 15)); prop('tuft', t(0, 5)); prop('tuft2', t(9, 19)); add('pebble', Pen(14, 7).oval(3, 4, 2, 1.6, '7d6a72').rect(2, 2, 2, 1, 'b7a6ac').oval(9, 5, 1.5, 1.2, '7d6a72').dot(8, 4, 'b7a6ac').dot(12, 2, '6a5862').end(), 1, (7, 5)); prop('twig', t(0, 18)); prop('petal', t(2, 8)); prop('flower', t(1, 8)); prop('lotus', paint(t(23, 8), {})); prop('weed', t(27, 24, 1, 2)); prop('snowrock', t(6, 24)); prop('snowbush', t(6, 20)); prop('fenceH', t(22, 3)); prop('fenceL', t(21, 3)); prop('fenceR', t(24, 3))
lt = t(23, 8); m = (lt[..., 1].astype(int) - lt[..., 2] < 40); lt[m] = 0; prop('lotus', lt)
# 석등: 꺼진 것과 켠 것. 불구멍은 새로 찍는다
def shrine(lit):
    a = blank(20, 38); put(a, t(11, 27, 1, 2), 2, 5); a = paint(a, {}); ys = a[..., 3] > 0; f = a[..., :3].astype(float); grey = f.mean(-1, keepdims=True); a[..., :3] = np.where(ys[..., None], np.clip(grey * np.array([0.92, 0.96, 1.08]), 0, 255), 0).astype(np.uint8)
    p = Pen(20, 38); p.a = a; p.rect(6, 23, 8, 8, '1a1626').rect(7, 24, 6, 6, 'ffb03a' if lit else '3a3348')
    if lit: p.rect(8, 25, 4, 5, 'fff0a8').rect(9, 26 - (lit == 2), 2, 3, 'ffffff')
    return p.end()
add('shrine', row([shrine(0), shrine(1), shrine(2)]), 3, (10, 35))
# 종각: 기와지붕, 기둥, 큰 종
def belfry(k):
    p = Pen(76, 74); a = p.a; roof = t(12, 0, 4, 2); pil = t(4, 3, 1, 3)
    for x in (8, 52): put(a, pil, x, 22)
    put(a, roof[:, :32], 4, 0); put(a, roof[:, 32:], 40, 0); mid = roof[:, 24:32]; put(a, mid, 36, 0)
    p.a = a; s = (0, 3, 0, -3)[k]; b = Pen(76, 74); b.rect(36, 30, 4, 5, '6a4a2a'); b.poly([(30 + s, 58), (31 + s * 0.6, 42), (34 + s * 0.3, 35), (42 + s * 0.3, 35), (45 + s * 0.6, 42), (46 + s, 58)], '3f7a5c').poly([(32 + s, 56), (33 + s * 0.6, 42), (36 + s * 0.3, 36), (39 + s * 0.3, 36), (38 + s * 0.6, 44), (37 + s, 56)], '62a883').rect(30 + s, 55, 16, 3, '2f5c46').rect(32 + s, 45, 12, 1, '2f5c46').oval(38 + s, 50, 2, 2, 'ffd86a'); b.ink(); put(a, b.end(), 0, 0); return a
add('belfry', row([belfry(k) for k in range(4)]), 4, (38, 68))
def reed(k, burnt=0):  # 밑동은 어둡고 이삭은 밝다. 앞줄의 밑동이 뒷줄의 이삭을 가려 겹이 보인다
    p = Pen(20, 26); rng = np.random.default_rng(7); lean = (-1, 0, 1, 0)[k]
    for i, x in enumerate((3, 14, 8, 17, 1, 11, 5)):
        h = (int(rng.integers(13, 19)) - (i % 3) * 2) if not burnt else 4 + i % 3; top = 25 - h; b = lean * (1.5 if i % 2 else 1)
        for y in range(top, 25):
            q = (25 - y) / h; X = int(round(x + b * q * q)); c = ('4a4a24', '7c7034', 'b0954a')[min(2, int(q * 3.2))] if not burnt else ('1e1820', '3a2c2e')[y % 2]; p.dot(X, y, c)
        if burnt: continue
        X = int(round(x + b)); p.rect(X, top - 1, 2, 4, 'd9b868').dot(X, top - 2, 'f4e2a4').dot(X + 1, top - 1, 'f4e2a4').dot(X + (1 if lean > 0 else 0), top + 3, '9a7638')
    return p.end()
add('reed', row([reed(0), reed(1), reed(2), reed(1), reed(1, 1)]), 5, (10, 24))

# ── 무기와 장신구 아이콘(16칸) ─────────────────────────────
def icon(name, f): p = Pen(18, 18); f(p); add('i_' + name, p.ink().end(), 1)
def small(name, a): b = blank(18, 18); put(b, a, (18 - a.shape[1]) // 2, (18 - a.shape[0]) // 2); add('i_' + name, ring_ink(b), 1)
small('lamp', lamp(1)); icon('halo', lambda p: ([p.line(9, 9, 9 + math.cos(i * math.pi / 4) * 7.4, 9 + math.sin(i * math.pi / 4) * 7.4, 'ff9a2e', 0.9) for i in range(8)], p.oval(9, 9, 4.6, 4.6, 'ffc84a'), p.oval(8.4, 8.4, 2.6, 2.6, 'fffbe0')))
icon('pine', lambda p: [p.line(4, 14, 4 + math.cos(a) * 11, 14 + math.sin(a) * 11, c, 0.9) for a, c in ((-0.1, '3f9a4e'), (-0.45, '6fcf6a'), (-0.8, 'b6f08a'), (-1.15, '6fcf6a'), (-1.5, '3f9a4e'))]); icon('gale', lambda p: [p.oval(9 + math.sin(i * 1.3) * 1.6, 3 + i * 2.4, 7 - i * 1.15, 1.5, ('7ad8a8', 'eafff2')[i % 2]) for i in range(6)])
def bell(p, c1, c2): p.rect(8, 2, 2, 2, 'a8662c').poly([(3, 13), (4.4, 7), (7, 3.6), (11, 3.6), (13.6, 7), (15, 13)], c1).poly([(5, 12), (6, 7), (8, 4.6), (9.4, 4.6), (8.4, 12)], c2).rect(3, 12, 12, 2, c1).oval(9, 15, 1.6, 1.4, 'ffd86a')
icon('bell', lambda p: bell(p, '3f7a9c', '8fc8e8')); icon('greatbell', lambda p: (bell(p, 'c8862a', 'ffe08a'), p.line(1, 5, 2, 10, 'fff0b0', 0.6), p.line(17, 5, 16, 10, 'fff0b0', 0.6)))
small('kite', cut(kt.end(), 0, 0, 18, 18)); small('dragonkite', cut(dk.end(), 0, 0, 18, 18)); small('ember', pot.end()); small('goblinfire', flame(1, ('5a35d8', '8f7aff', 'e8f0ff'), 14, 16))
icon('firefly', lambda p: (p.oval(6, 11, 2.4, 2.4, 'd8ff6a'), p.oval(12, 6, 2.6, 2.6, 'd8ff6a'), p.oval(6, 11, 1.1, 1.1, 'ffffff'), p.oval(12, 6, 1.2, 1.2, 'ffffff'), p.dot(3, 5, 'd8ff6a'), p.dot(13, 13, 'd8ff6a'))); icon('galaxy', lambda p: ([p.oval(9 + math.cos(i * 0.62) * (1.6 + i * 0.44), 9 + math.sin(i * 0.62) * (1.3 + i * 0.34), 1.3, 1.1, ('7a6ad8', 'd8ff6a', 'ffffff')[i % 3]) for i in range(14)], p.oval(9, 9, 1.8, 1.8, 'ffffff')))
icon('poker', lambda p: (p.line(3, 15, 13, 5, '6a5a68', 1.3), p.line(12, 6, 15, 3, 'ff7a2a', 1.6), p.dot(14, 3, 'fff0a0'), p.line(3, 15, 6, 12, '9a5a34', 1.7))); icon('fireporker', lambda p: (p.line(3, 15, 11, 7, '6a5a68', 1.4), p.oval(12.4, 5.6, 3.8, 3.8, 'e8461e'), p.oval(12.4, 5.4, 2.6, 2.6, 'ff9a2e'), p.oval(12.4, 5, 1.3, 1.3, 'fff0a0')))
small('charm', load('items/scroll-thunder.png')); icon('thunder', lambda p: (p.poly([(10, 1), (3.4, 10), (8, 10), (6, 17), (15, 7), (10, 7), (13, 1)], 'ffd24a'), p.poly([(10, 2), (6, 9), (8.6, 9), (11.6, 2)], 'fffbe0')))
icon('salt', lambda p: (p.oval(9, 11, 5.6, 4.6, 'e8dcc0'), p.rect(5, 4, 8, 3, 'c8b48a'), p.oval(9, 5, 3.4, 1.6, 'ffffff'), p.rect(7, 10, 4, 1, 'a88a5a'), p.dot(3, 3, 'ffffff'), p.dot(14, 2, 'ffffff'))); icon('saltstorm', lambda p: [p.poly([(x, y - 4), (x + 2.4, y), (x, y + 4), (x - 2.4, y)], c) for x, y, c in ((9, 6, 'ffffff'), (4.4, 11, 'bfe0f2'), (13.6, 11, 'bfe0f2'))])
icon('wick', lambda p: (p.rect(6, 8, 6, 8, 'f4ecd8'), p.rect(6, 8, 2, 8, 'ffffff'), p.rect(8, 6, 2, 2, '4a3a3a'), p.oval(9, 4, 1.9, 2.6, 'ff9a2e'), p.oval(9, 4.4, 1, 1.4, 'fff0a0'))); icon('brass', lambda p: (p.oval(9, 9, 7, 7, 'c8862a'), p.oval(8.6, 8.6, 5.8, 5.8, 'ffd86a'), p.oval(9, 9, 3.8, 3.8, '3a2438'))); icon('bellows', lambda p: (p.poly([(2, 4), (11, 7), (11, 11), (2, 14)], '9a5a34'), p.line(4, 5, 4, 13, '6a3a24', 0.6), p.line(7, 6, 7, 12, '6a3a24', 0.6), p.rect(11, 8, 4, 2, 'a8aab8'), p.oval(16, 9, 1.4, 1.4, 'ff9a2e')))
icon('thread', lambda p: (p.oval(9, 9, 6.4, 6.4, 'c8324a'), [p.line(4, 6 + i * 2.2, 14, 5 + i * 2.6, 'ff8a9a', 0.5) for i in range(4)], p.line(13, 14, 16.5, 15.5, 'c8324a', 0.7))); small('honey', load('items/honey.png')); icon('bangle', lambda p: (p.oval(9, 9, 7, 6.6, '6a7488'), p.oval(8.6, 8.4, 5.8, 5.4, 'b8c4d8'), p.oval(9, 9, 4, 3.6, '2a2438'), p.dot(4, 5, 'ffffff'), p.dot(5, 4, 'ffffff')))
icon('sandals', lambda p: ([(p.oval(5.4 + i * 7, 9.4, 2.9, 6.2, 'c89a4e'), p.oval(5.2 + i * 7, 9, 1.9, 5, 'e8c47a'), p.line(3 + i * 7, 8, 5.4 + i * 7, 5.4, 'a8442c', 0.7), p.line(8 + i * 7, 8, 5.4 + i * 7, 5.4, 'a8442c', 0.7)) for i in (0, 1)])); icon('brush', lambda p: (p.line(14.5, 2.5, 8, 9, 'b8864a', 1.3), p.poly([(9.6, 8), (6, 6.6), (2.4, 15), (10.6, 11.4)], '1f1b30'), p.line(7, 8, 9.4, 10.4, 'd8dce8', 0.7))); icon('ricecake', lambda p: (p.line(3, 16, 8, 10, 'b8864a', 0.8), p.oval(6.4, 11.4, 3, 2.8, '7ab86a'), p.oval(9.4, 8, 3, 2.8, 'f4ecd8'), p.oval(12.4, 4.8, 3, 2.8, 'f08aa8'))); icon('pouch', lambda p: (p.poly([(4, 6), (14, 6), (15.4, 13), (9, 16.4), (2.6, 13)], '5a9ac8'), p.poly([(5, 7), (9, 7), (8, 14), (4, 12.4)], '9ad0f0'), p.rect(5, 4, 8, 2, 'ffd24a'), p.poly([(5, 4), (13, 4), (15, 1), (3, 1)], '5a9ac8')))
small('rice', rice); small('coins', cut(coin, 0, 0, 10, 10)); small('bag', cut(bag(0), 1, 0, 17, 18)); small('oil', ITEMS['oil'][0]); small('cracker', ITEMS['cracker'][0])
icon('dash', lambda p: (p.poly([(6, 3), (16, 9), (6, 15), (9, 9)], 'fff0b0'), p.line(1, 6, 5, 6, 'ffc84a', 0.6), p.line(1, 9, 6, 9, 'ffc84a', 0.6), p.line(1, 12, 5, 12, 'ffc84a', 0.6)))
icon('flash', lambda p: ([p.line(9, 9, 9 + math.cos(i * math.pi / 5) * 7.8, 9 + math.sin(i * math.pi / 5) * 7.8, 'ffd24a', 0.8) for i in range(10)], p.oval(9, 9, 4, 4, 'fffbe0'))); icon('twister', lambda p: [p.oval(9 + math.sin(i * 1.3) * 1.6, 3 + i * 2.4, 7 - i * 1.15, 1.5, ('6fcf6a', 'e4ffd0')[i % 2]) for i in range(6)]); icon('toll', lambda p: ([p.oval(9, 9, r, r, c) for r, c in ((8, '4d86b8'), (6.6, '1a1636'), (5.2, '8fc8e8'), (3.8, '1a1636'))], p.oval(9, 9, 2, 2, 'ffffff'))); icon('ride', lambda p: (p.poly([(9, 1), (16, 7), (9, 13), (2, 7)], 'f07a9a'), p.poly([(9, 1), (16, 7), (9, 7)], 'fff3ea'), p.line(9, 13, 6, 17, 'ffd24a', 0.8))); icon('kiln', lambda p: (p.oval(9, 12, 7, 4.6, 'e8461e'), p.oval(9, 12, 5, 3, 'ff9a2e'), p.oval(9, 12, 2.6, 1.5, 'fff0a0'), p.line(4, 7, 5, 2, 'ff9a2e', 0.9), p.line(9, 6, 9, 1, 'ffd24a', 0.9), p.line(14, 7, 13, 2, 'ff9a2e', 0.9)))

# ── 한 장으로 묶기 ─────────────────────────────────────
W = 1024; order = sorted(ITEMS, key=lambda n: (-ITEMS[n][0].shape[0], -ITEMS[n][0].shape[1])); x = y = shelf = 0; at = {}
for n in order:
    h, w = ITEMS[n][0].shape[:2]
    if x + w > W: x = 0; y += shelf + 1; shelf = 0
    at[n] = (x, y); x += w + 1; shelf = max(shelf, h)
atlas = blank(W, y + shelf); lines = []
for n, (a, k, foot) in ITEMS.items():
    X, Y = at[n]; atlas[Y:Y + a.shape[0], X:X + a.shape[1]] = a; w = a.shape[1] // k
    cell = {'keeper': 16, 'elite': 32, 'bigmoss': 32, 'gloom': 48, 'serpent': 52}.get(n.rstrip('0123456789'), 16 if n in FOE else 32 if n in ('slash', 'claw') else a.shape[0]); foot = foot or (w // 2, cell - 1)
    lines.append(f"  {n}: [{X}, {Y}, {w}, {cell}, {k}, {a.shape[0] // cell}, {foot[0]}, {foot[1]}],")
(OUT / 'art').mkdir(exist_ok=True); im = Image.fromarray(atlas); im.save(OUT / 'art/lamp.webp', lossless=True, quality=100, method=6, exact=False)
(OUT / 'src/art-map.js').write_text('// artwork-source/build.py 가 만든다. 이름: [x, y, 한 장의 폭, 높이, 옆으로 장 수, 아래로 줄 수, 발 x, 발 y]\nexport const SIZE = [%d, %d];\nexport const MAP = {\n%s\n};\n' % (W, atlas.shape[0], '\n'.join(lines)), encoding='utf-8')
for f in (OUT / 'art/lamp.webp', OUT / 'src/art-map.js'): f.chmod(0o644)
if len(sys.argv) > 1: im.save(sys.argv[1])
print(len(ITEMS), atlas.shape[1], atlas.shape[0], (OUT / 'art/lamp.webp').stat().st_size)
