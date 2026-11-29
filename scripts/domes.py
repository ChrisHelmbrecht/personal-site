#!/usr/bin/env python3
"""Cut the three large domes out of the Saint Basil's plate, as the two leaves of a door each.

  python3 scripts/domes.py            # writes assets/bio/domes.webp and prints the table js/bio.js carries

In the bio the cathedral is the way into "After hours" (moscow.html): its onion domes open like doors before the
page changes. For that each dome is needed twice, as a left and a right leaf that can turn on its outer edge.
The plate (assets/bio/moscow.webp) is see-through wherever the paper shows, also inside a dome, between its
stripes; a leaf has to be solid, or the dark behind an opening door would show through it while it is still shut.
So every leaf is the drawing laid on paper colour, inside the dome's outline.

The outlines are read from the plate, row by row (left edge, right edge, in the plate's own 600 x 883 pixels):
the right dome stands free; the middle one stands free on its right and above the left one; the left one runs
behind the middle one, so its right leaf ends where that begins. If the plate is ever drawn anew, these rows
have to be read again (the runs of covered pixels per row show them).

All six leaves stand side by side in one small picture, so the door costs one fetch. The table that is printed
says where each dome sits on the plate (in percent) and where its leaves sit in that picture.
"""
import json
import numpy as np
from PIL import Image, ImageFilter

PLATE, OUT, PAPER = 'assets/bio/moscow.webp', 'assets/bio/domes.webp', (214, 217, 214)
# name: (axis, {row: (left, right)})
DOMES = {
    'left': (96, {380: (90, 103), 384: (88, 104), 392: (85, 108), 400: (82, 112), 408: (77, 117), 416: (70, 122), 424: (62, 129), 432: (53, 130), 440: (46, 132), 448: (39, 134),
                  456: (34, 135), 464: (30, 133), 472: (28, 134), 480: (28, 132), 488: (30, 124), 496: (34, 124), 504: (39, 125), 508: (43, 125)}),
    'middle': (196, {334: (193, 201), 336: (192, 203), 344: (189, 206), 352: (184, 209), 360: (179, 215), 368: (171, 221), 376: (164, 229), 384: (154, 236), 392: (145, 243), 400: (139, 248),
                     408: (134, 251), 416: (131, 252), 424: (131, 253), 432: (132, 252), 440: (134, 249), 448: (137, 245), 456: (140, 241), 460: (142, 239)}),
    'right': (507, {334: (504, 511), 336: (503, 512), 344: (500, 515), 352: (497, 518), 360: (492, 522), 368: (486, 528), 376: (480, 536), 384: (473, 544), 392: (465, 550), 400: (459, 554),
                    408: (454, 555), 416: (450, 560), 424: (449, 559), 432: (449, 560), 440: (451, 557), 448: (453, 554), 456: (455, 547), 460: (456, 546)}),
}

plate = Image.open(PLATE).convert('RGBA'); W, H = plate.size
cells, table, x = [], [], 0
for name, (axis, rows) in DOMES.items():
    ys = sorted(rows); y0, y1 = ys[0], ys[-1]
    left = np.interp(np.arange(y0, y1 + 1), ys, [rows[y][0] for y in ys]); right = np.interp(np.arange(y0, y1 + 1), ys, [rows[y][1] for y in ys])
    x0, x1 = int(left.min()), int(right.max()) + 1
    mask = np.zeros((y1 - y0 + 1, x1 - x0), np.uint8)
    for i in range(mask.shape[0]): mask[i, int(round(left[i])) - x0:int(round(right[i])) + 1 - x0] = 255
    m = Image.fromarray(mask).filter(ImageFilter.GaussianBlur(.7))
    leaf = Image.new('RGBA', m.size, PAPER + (255,)); leaf.alpha_composite(plate.crop((x0, y0, x1, y1 + 1))); leaf.putalpha(m)
    halves = []
    for a, b in ((0, axis - x0), (axis - x0, x1 - x0)):
        cells.append((x, leaf.crop((a, 0, b, leaf.height)))); halves.append([x, b - a]); x += b - a + 2
    table.append(dict(box=[round(v, 3) for v in (x0 / W * 100, y0 / H * 100, (x1 - x0) / W * 100, (y1 - y0 + 1) / H * 100)], axis=round((axis - x0) / (x1 - x0) * 100, 2), h=leaf.height, leaves=halves))
sheet = Image.new('RGBA', (x - 2, max(c.height for _, c in cells)), (0, 0, 0, 0))
for at, c in cells: sheet.paste(c, (at, 0))
sheet.save(OUT, quality=82, method=6)
print(f'{OUT}: {sheet.width} x {sheet.height}')
print(json.dumps(dict(w=sheet.width, h=sheet.height, domes=table), separators=(',', ':')))
