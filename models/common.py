"""Model: a list of primitives (box, cylinder, ellipsoid, cone) for rt.c. Copied from HumanZ.

Units are metres. z is up, models face +x, their left is +y, the ground is z = 0.
Every primitive carries a layer tag (set `model.layer` before adding parts). text() renders the
whole model; text(layer) renders one layer for stacking at draw time (see rt.c and LAYER_ORDER).
"""
import math
import numpy as np
from textures import FLAT

BOX, CYL, ELL, CONE = range(4)
PPM = 16        # pixels per metre (starting value for an RTS: smaller than HumanZ's 24)
ELEVATION = math.radians(35)
FRAME_MARGIN = 3        # px of clear border around every sprite cell


def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


I3 = np.eye(3)


class Model:
    def __init__(self):
        self.p = []
        self.layer = "body"

    def add(self, kind, c, s, col, tex=FLAT, R=I3):
        cols = list(col) if isinstance(col[0], (list, tuple)) else [col]
        while len(cols) < 3:
            cols.append(cols[-1])
        self.p.append([kind, tex, np.array(c, float), s, np.array(R, float), cols, self.layer])

    def box(self, c, s, col, **k): self.add(BOX, c, s, col, **k)
    def ell(self, c, s, col, **k): self.add(ELL, c, s, col, **k)
    def cyl(self, c, r, h, col, **k): self.add(CYL, c, (r, r, h / 2), col, **k)
    def cone(self, c, r, h, col, **k): self.add(CONE, c, (r, r, h / 2), col, **k)

    def tube(self, a, b, r, col, tex=FLAT):
        """Cylinder from point a to point b."""
        a, b = np.array(a, float), np.array(b, float)
        v = b - a; L = np.linalg.norm(v); z = v / L
        x = np.cross([0, 1, 0] if abs(z[1]) < .9 else [1, 0, 0], z); x /= np.linalg.norm(x)
        self.add(CYL, (a + b) / 2, (r, r, L / 2), col, tex, np.column_stack([x, np.cross(z, x), z]))

    def transform(self, R, pivot=(0, 0, 0), move=(0, 0, 0), start=0):
        pivot, move = np.array(pivot, float), np.array(move, float)
        for q in self.p[start:]:
            q[2] = R @ (q[2] - pivot) + pivot + move
            q[4] = R @ q[4]

    def layers(self):
        return sorted({q[6] for q in self.p}, key=LAYER_ORDER.index)

    def text(self, layer=None):
        """Scene text. layer=None: everything drawn. layer="body": the body alone, so it is
        complete under any outfit. Any other layer: drawn, with every other primitive as a hold."""
        rows = []
        for i, (kind, tex, c, s, R, cols, tag) in enumerate(self.p):
            if layer == "body" and tag != "body":
                continue
            hold = int(layer not in (None, "body") and tag != layer)
            nums = [*c, *s, *R.flatten(), *[v for col in cols for v in col]]
            rows.append(f"{kind} {tex} {hold} {i} " + " ".join(f"{v:.5f}" for v in nums))
        return "\n".join([str(len(rows))] + rows)


# Stacking order at draw time, bottom first. Each layer is depth-resolved against the others
# when rendered, so the order only matters where two layers' outlines touch.
LAYER_ORDER = ["body", "turret"]


def frame_for(model, layer=None):
    """(w, h, ax, ay) that fits the model (or just one layer of it) in all 32 directions with a
    margin, anchored at the model origin. Each primitive is bounded by a sphere of radius
    max(size) (box: norm of the half sizes) at its horizontal distance from the origin."""
    sx = up = down = 0.0
    ce, se = math.cos(ELEVATION), math.sin(ELEVATION)
    for kind, tex, c, s, R, cols, tag in model.p:
        if layer is not None and tag != layer:
            continue
        s = np.asarray(s, float)
        r = float(np.linalg.norm(s)) if kind == BOX else float(s.max())
        d = math.hypot(c[0], c[1])
        sx = max(sx, d + r)
        up = max(up, c[2] * ce + d * se + r)
        down = max(down, -c[2] * ce + d * se + r * se + r * ce)

    def even(v): return 2 * math.ceil((v * PPM + FRAME_MARGIN) / 2)
    half, u, dn = even(sx), even(up), even(down)
    return (2 * half, u + dn, half, u)
