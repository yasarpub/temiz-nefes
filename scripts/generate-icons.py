"""Generate crisp anti-aliased Android launcher & PWA PNG icons using Python stdlib only."""
import math
import os
import struct
import zlib

MIPMAP_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def lerp(a, b, t):
    return a + (b - a) * t


def clamp01(v):
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def smoothstep(edge0, edge1, x):
    if edge0 == edge1:
        return 0.0
    t = clamp01((x - edge0) / (edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def blend(bg, fg, alpha):
    a = clamp01(alpha)
    return (
        lerp(bg[0], fg[0], a),
        lerp(bg[1], fg[1], a),
        lerp(bg[2], fg[2], a),
    )


def dist_segment(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    c1 = vx * wx + vy * wy
    if c1 <= 0.0:
        return math.hypot(px - ax, py - ay)
    c2 = vx * vx + vy * vy
    if c2 <= c1:
        return math.hypot(px - bx, py - by)
    t = c1 / c2
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def render_pixel(u, v):
    # Emerald -> Teal diagonal background
    t_diag = clamp01((u + v) * 0.5)
    col = (
        lerp(15, 13, t_diag),
        lerp(157, 124, t_diag),
        lerp(120, 140, t_diag),
    )

    # Soft inner radial glow
    glow = 1.0 - smoothstep(0.05, 0.58, math.hypot(u - 0.35, v - 0.32))
    col = blend(col, (110, 231, 183), glow * 0.22)

    # Leaf silhouette (intersection of two circles rotated 45 deg)
    # Transform to leaf local frame centered around (0.5, 0.5)
    dx = u - 0.50
    dy = v - 0.50
    # Rotate by +45 deg so leaf points top-right
    c45 = 0.70710678
    lx = dx * c45 - dy * c45
    ly = dx * c45 + dy * c45

    # Vesica piscis (leaf body)
    r_arc = 0.36
    offset = 0.21
    d1 = math.hypot(lx, ly - offset) - r_arc
    d2 = math.hypot(lx, ly + offset) - r_arc
    leaf_sdf = max(d1, d2)

    # Filled crisp white leaf with subtle translucent center
    leaf_fill = 1.0 - smoothstep(-0.014, 0.014, leaf_sdf)
    if leaf_fill > 0.0:
        col = blend(col, (255, 255, 255), leaf_fill * 0.96)

    # Central vein cutout (emerald line along leaf axis)
    vein_d = dist_segment(u, v, 0.29, 0.71, 0.64, 0.36)
    vein_a = 1.0 - smoothstep(0.018, 0.028, vein_d)
    if vein_a > 0.0 and leaf_fill > 0.2:
        col = blend(col, (15, 150, 118), vein_a * 0.95)

    # Stem extending bottom-left
    stem_d = dist_segment(u, v, 0.24, 0.76, 0.33, 0.67)
    stem_a = 1.0 - smoothstep(0.019, 0.029, stem_d)
    if stem_a > 0.0:
        col = blend(col, (236, 253, 245), stem_a * 0.95)

    # Community accent dot (subtle breath bubble top-left)
    dot_d = math.hypot(u - 0.29, v - 0.31)
    dot_a = 1.0 - smoothstep(0.040, 0.050, dot_d)
    if dot_a > 0.0:
        col = blend(col, (209, 250, 229), dot_a * 0.85)

    # Rounded square alpha mask
    rad = 0.22
    qx = abs(u - 0.5) - (0.5 - rad)
    qy = abs(v - 0.5) - (0.5 - rad)
    box_d = math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - rad
    mask_a = 1.0 - smoothstep(-0.012, 0.012, box_d)
    return (
        int(round(clamp01(col[0] / 255.0) * 255)),
        int(round(clamp01(col[1] / 255.0) * 255)),
        int(round(clamp01(col[2] / 255.0) * 255)),
        int(round(clamp01(mask_a) * 255)),
    )


def write_png(path, size):
    rows = []
    offsets = (-0.25, 0.25)
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            r = g = b = a = 0
            for oy in offsets:
                for ox in offsets:
                    pr, pg, pb, pa = render_pixel((x + 0.5 + ox) / size, (y + 0.5 + oy) / size)
                    r += pr
                    g += pg
                    b += pb
                    a += pa
            row.extend((r // 4, g // 4, b // 4, a // 4))
        rows.append(bytes(row))

    raw = b"".join(rows)

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    res_dir = os.path.join(root, "android-webview", "res")
    for folder, size in MIPMAP_SIZES.items():
        out = os.path.join(res_dir, folder, "ic_launcher.png")
        write_png(out, size)
        print(f"Generated {out} ({size}x{size})")

    # PWA / Web icons
    assets_dir = os.path.join(root, "assets")
    for pwa_size in (192, 512):
        out = os.path.join(assets_dir, f"icon-{pwa_size}.png")
        write_png(out, pwa_size)
        print(f"Generated {out} ({pwa_size}x{pwa_size})")


if __name__ == "__main__":
    main()
