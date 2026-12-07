"""Texture ids (must match the enum in rt.c) and the colour palettes models use.

Each texture picks one of up to three colours per surface point; a palette is a list of
1 to 3 RGB tuples in that order (base, accent, detail). GLOW is unlit (lights, energy cores).
"""
FLAT, CAMO, BRICK, WOOD, ROCK, LEAF, STRIPE, BIRCH, DENIM, BLOTCH, RUST, PANEL, GLOW = range(13)

# --- shared hull colours ---
HULL = [(150, 156, 164), (96, 100, 110), (170, 174, 180)]        # light alloy, seams, odd plate
DARK = [(58, 62, 72), (40, 42, 50), (74, 78, 88)]                 # dark alloy
CONCRETE = [(132, 128, 120), (100, 96, 90), (148, 144, 134)]
BLACK = [(30, 32, 38)]
GUN = [(64, 66, 74)]

# --- team colours (team 0 = player, team 1 = enemy): hull trim and glow ---
TEAMS = [
    {"trim": [(52, 112, 196), (34, 76, 140), (82, 140, 220)], "glow": [(120, 220, 255), (200, 245, 255)]},
    {"trim": [(186, 54, 46), (126, 34, 30), (214, 88, 70)], "glow": [(255, 150, 70), (255, 220, 150)]},
]

# --- resources and terrain ---
CRYSTAL = [(70, 220, 190), (40, 160, 150), (150, 255, 230)]
CRYSTAL_CORE = [(170, 255, 235), (230, 255, 250)]
ROCKS = [(104, 98, 92), (130, 122, 112), (78, 74, 70)]
