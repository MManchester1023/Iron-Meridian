"""Pack sprite sheet cells, each trimmed to its opaque bounding box, into atlas pages.

Each cell becomes [page, x, y, w, h, ox, oy]: where it sits in the atlas and where its top-left
is relative to the sheet's anchor (draw at anchor + (ox, oy)). An empty cell becomes null.
Packing is shelf packing, tallest first, with a fixed tie-break order, so it is deterministic.
"""
import numpy as np
from PIL import Image

PAGE = 2048
PAD = 1


def trim_cells(img, w, h, rows, ndir):
    a = np.asarray(img)
    cells = []
    for r in range(rows):
        for d in range(ndir):
            cell = a[r * h:(r + 1) * h, d * w:(d + 1) * w]
            ys, xs = np.nonzero(cell[:, :, 3])
            if len(ys) == 0:
                cells.append(None)
                continue
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            cells.append((r, d, x0, y0, cell[y0:y1, x0:x1]))
    return cells


def pack(sheets):
    """sheets: {name: (PIL image, meta with w, h, ax, ay, ndir, rows)}.
    Returns (list of page images, {name: {"rows": [[entry per dir] per row], ...meta}})."""
    items = []
    index = {}
    for name in sorted(sheets):
        img, m = sheets[name]
        rows, ndir = len(m["rows"]), m["ndir"]
        grid = [[None] * ndir for _ in range(rows)]
        index[name] = {"rowNames": m["rows"], "ndir": ndir, "cells": grid}
        for c in trim_cells(img, m["w"], m["h"], rows, ndir):
            if c is None:
                continue
            r, d, x0, y0, pix = c
            items.append((name, r, d, int(x0) - m["ax"], int(y0) - m["ay"], pix))
    items.sort(key=lambda it: (-it[5].shape[0], -it[5].shape[1], it[0], it[1], it[2]))

    pages, page = [], None
    x = y = shelf = 0
    for name, r, d, ox, oy, pix in items:
        h, w = pix.shape[:2]
        if page is None or x + w + PAD > PAGE:
            x, y, shelf = 0, y + shelf, 0
        if page is None or y + h + PAD > PAGE:
            page = np.zeros((PAGE, PAGE, 4), np.uint8)
            pages.append(page)
            x = y = shelf = 0
        page[y:y + h, x:x + w] = pix
        index[name]["cells"][r][d] = [len(pages) - 1, x, y, int(w), int(h), ox, oy]
        x += w + PAD
        shelf = max(shelf, h + PAD)

    images = []
    for p in pages:                       # crop the last page's unused bottom
        used = np.nonzero(p[:, :, 3].any(axis=1))[0]
        images.append(Image.fromarray(p[:used.max() + 1] if len(used) else p[:1]))
    return images, index
