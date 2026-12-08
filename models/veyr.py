"""Veyr faction models (first roster set). Filled in by a helper; see faction.md."""
import math
from models.common import Model, rx, ry, rz
from textures import PANEL, GLOW, HULL, DARK, BLACK, GUN, CONCRETE, TEAMS

BONE = [(226, 220, 204), (190, 184, 168), (240, 236, 224)]       # pale bone shell
BONE_DK = [(168, 160, 142), (136, 130, 116), (184, 178, 160)]    # shaded bone
TEAL = [(40, 120, 124), (28, 86, 92), (60, 150, 150)]            # teal plating
TEAL_DK = [(24, 66, 72), (16, 46, 52)]
CRYST = [(90, 230, 200)]                                         # crystal glow

UNITS = {}
BUILDINGS = {}


def pt(a, r, z):
    return (r * math.cos(a), r * math.sin(a), z)


def siphon(team):
    """Siphon: floating bone-shell hauler with a front beam prong and a glowing crystal belly."""
    T = TEAMS[team]
    m = Model()
    z = .85
    m.ell((0, 0, z), (1.35, .8, .5), BONE, tex=PANEL)
    m.ell((-.3, 0, z + .3), (.9, .6, .3), BONE_DK, tex=PANEL)             # rear hump
    m.ell((0, 0, z - .35), (1.0, .55, .3), CRYST, tex=GLOW)               # crystal belly
    m.ell((-1.1, 0, z + .05), (.4, .4, .3), TEAL, tex=PANEL)              # aft pod
    m.ell((.2, 0, z + .08), (.9, .3, .46), T["trim"], tex=PANEL)          # team stripe
    for sy in (-.62, .62):
        m.ell((-.1, sy, z + .05), (.7, .16, .24), TEAL, tex=PANEL)        # side shells
        m.ell((-.2, sy, z - .2), (.5, .12, .06), T["glow"], tex=GLOW)     # lift seam
    m.cone((1.9, 0, z), .22, 1.0, TEAL, tex=PANEL, R=ry(math.pi / 2))     # emitter prong
    m.ell((1.45, 0, z), (.3, .3, .3), BONE_DK, tex=PANEL)
    m.ell((2.45, 0, z), (.13, .13, .13), CRYST, tex=GLOW)                 # beam tip
    m.ell((1.0, 0, z + .42), (.18, .18, .1), T["glow"], tex=GLOW)
    return m


def thrall(team):
    """Thrall: slender cloned soldier, elongated head with an eye slit, bone armour, plasma rifle."""
    T = TEAMS[team]
    m = Model()
    for sy in (-.11, .11):
        m.tube((0, sy, .06), (-.02, sy, .55), .06, TEAL_DK)
        m.tube((-.02, sy, .55), (0, sy, .98), .07, BONE, tex=PANEL)
        m.ell((.07, sy, .06), (.14, .07, .06), TEAL, tex=PANEL)
    m.ell((0, 0, 1.2), (.17, .21, .3), BONE, tex=PANEL)                   # torso
    m.ell((0, 0, 1.05), (.15, .17, .12), TEAL, tex=PANEL)
    m.ell((.1, 0, 1.3), (.08, .12, .12), T["trim"], tex=PANEL)            # chest plate
    for sy in (-.26, .26):
        m.ell((0, sy, 1.42), (.12, .1, .09), BONE_DK, tex=PANEL)          # shoulders
    m.tube((0, -.26, 1.38), (.2, -.2, 1.15), .05, BONE_DK, tex=PANEL)
    m.tube((0, .26, 1.38), (.3, .12, 1.2), .05, BONE_DK, tex=PANEL)
    m.tube((0, 0, 1.45), (0, 0, 1.55), .05, TEAL_DK)                      # neck
    m.ell((.04, 0, 1.75), (.2, .1, .22), BONE, tex=PANEL, R=ry(math.radians(-20)))   # long head
    m.ell((.2, 0, 1.76), (.03, .07, .03), T["glow"], tex=GLOW)            # eye slit
    m.tube((.1, 0, 1.12), (.85, 0, 1.2), .05, TEAL_DK)                    # rifle
    m.ell((.45, 0, 1.18), (.2, .06, .08), BONE_DK, tex=PANEL)
    m.ell((.9, 0, 1.21), (.06, .06, .06), T["glow"], tex=GLOW)            # muzzle glow
    return m


def arcwarden(team):
    """Arc Warden: robed armoured figure holding a staff topped with a lightning coil."""
    T = TEAMS[team]
    m = Model()
    m.cone((0, 0, .55), .42, 1.1, TEAL, tex=PANEL)                        # robe
    m.ell((0, 0, .1), (.38, .38, .08), TEAL_DK, tex=PANEL)
    m.ell((0, 0, 1.2), (.2, .26, .28), BONE, tex=PANEL)                   # torso
    m.ell((0, 0, 1.0), (.22, .26, .08), T["trim"], tex=PANEL)             # sash
    for sy in (-.3, .3):
        m.ell((0, sy, 1.4), (.14, .12, .1), BONE_DK, tex=PANEL)
    m.tube((0, -.3, 1.4), (.2, -.3, 1.1), .05, BONE_DK, tex=PANEL)
    m.tube((0, .3, 1.4), (.3, .3, 1.15), .05, BONE_DK, tex=PANEL)
    m.ell((0, 0, 1.68), (.15, .11, .2), BONE, tex=PANEL)                  # head
    m.ell((.1, 0, 1.7), (.03, .06, .03), T["glow"], tex=GLOW)
    m.tube((.3, .3, .05), (.3, .3, 1.95), .035, BONE_DK)                  # staff
    for k, r in enumerate((.12, .16, .12)):
        m.cyl((.3, .3, 1.7 + k * .1), r, .04, T["glow"], tex=GLOW)        # coil rings
    m.ell((.3, .3, 2.0), (.08, .08, .08), T["glow"], tex=GLOW)
    return m


def lancespire(team):
    """Lance Spire: tripod artillery holding a tall lance emitter, glowing lens at the tip."""
    T = TEAMS[team]
    m = Model()
    for k in range(3):
        a = k * 2 * math.pi / 3 + math.pi
        m.tube(pt(a, 1.2, .1), pt(a, .3, 1.8), .09, BONE, tex=PANEL)
        m.ell(pt(a, 1.2, .1), (.2, .2, .08), TEAL, tex=PANEL)
        m.ell(pt(a, .75, .95), (.1, .1, .1), T["glow"], tex=GLOW)         # knee glow
    m.ell((0, 0, 1.9), (.5, .5, .3), BONE, tex=PANEL)                     # hub
    m.ell((0, 0, 1.75), (.35, .35, .1), T["trim"], tex=PANEL)
    m.layer = "turret"
    m.tube((-.2, 0, 1.95), (1.3, 0, 3.0), .14, TEAL, tex=PANEL)           # lance
    for f in (.3, .55, .8):
        p = (-.2 + 1.5 * f, 0, 1.95 + 1.05 * f)
        m.cyl(p, .2, .06, T["glow"], tex=GLOW, R=ry(math.radians(55)))    # rings along lance
    m.ell((1.35, 0, 3.03), (.16, .16, .16), T["glow"], tex=GLOW)          # lens
    m.ell((-.3, 0, 1.95), (.3, .25, .22), BONE_DK, tex=PANEL)
    return m


def shard(team):
    """Shard: crystal-plated gunship with angular shards around a glowing core and plasma emitters."""
    T = TEAMS[team]
    m = Model()
    z = .9
    m.ell((0, 0, z), (1.2, .55, .35), BONE, tex=PANEL)
    m.ell((0, 0, z), (.35, .35, .3), T["glow"], tex=GLOW)                 # core
    m.cone((1.9, 0, z), .38, 1.4, TEAL, tex=PANEL, R=ry(math.pi / 2))     # nose shard
    m.cone((-1.5, 0, z + .15), .3, 1.0, TEAL_DK, tex=PANEL, R=ry(-math.pi / 2))   # tail shard
    for sy in (-1, 1):
        m.cone((.2, sy * 1.0, z - .1), .22, 1.5, TEAL, tex=PANEL, R=rx(-sy * math.radians(75)))  # wing shards
        m.cone((-.5, sy * .55, z + .4), .13, .8, BONE_DK, tex=PANEL, R=ry(math.radians(-25)))   # dorsal
        m.ell((.9, sy * .5, z - .22), (.28, .1, .1), T["trim"], tex=PANEL)
        m.tube((.9, sy * .5, z - .3), (1.6, sy * .5, z - .3), .06, GUN)    # plasma emitter
        m.ell((1.65, sy * .5, z - .3), (.07, .07, .07), T["glow"], tex=GLOW)
    m.ell((0, 0, z - .3), (.7, .3, .08), CRYST, tex=GLOW)
    m.ell((.5, 0, z + .3), (.4, .15, .12), T["trim"], tex=PANEL)
    return m


def wisp(team):
    """Wisp: small fast interceptor, teardrop body, two swept fins and a bright engine glow."""
    T = TEAMS[team]
    m = Model()
    z = .6
    m.ell((.1, 0, z), (1.0, .38, .3), BONE, tex=PANEL)
    m.cone((1.2, 0, z), .28, .6, BONE, tex=PANEL, R=ry(math.pi / 2))      # sharp nose
    m.ell((.2, 0, z + .2), (.5, .2, .14), T["trim"], tex=PANEL)
    for sy in (-1, 1):
        m.ell((-.35, sy * .65, z - .02), (.7, .5, .04), TEAL, tex=PANEL,
              R=rz(sy * math.radians(-35)))                               # swept fins
        m.ell((-.75, sy * .95, z), (.1, .1, .1), T["glow"], tex=GLOW)
    m.ell((-1.0, 0, z), (.3, .3, .28), T["glow"], tex=GLOW)               # engine glow
    m.ell((.3, 0, z - .25), (.5, .15, .06), CRYST, tex=GLOW)
    return m


# ---------------------------------------------------------------- buildings

def overseer(team):
    """Overseer: floating command disc, broad bone saucer with a domed bridge and glowing rim lights."""
    T = TEAMS[team]
    m = Model()
    z = .9
    m.ell((0, 0, z), (1.9, 1.9, .3), BONE, tex=PANEL)                     # saucer
    m.ell((0, 0, z - .12), (1.6, 1.6, .22), BONE_DK, tex=PANEL)           # underside
    m.ell((0, 0, z - .3), (.8, .8, .16), TEAL, tex=PANEL)
    m.ell((0, 0, z - .4), (.55, .55, .1), CRYST, tex=GLOW)                # crystal drive
    m.ell((0, 0, z + .08), (1.5, 1.5, .12), T["trim"], tex=PANEL)         # team band
    m.ell((0, 0, z + .3), (.85, .85, .38), TEAL, tex=PANEL)               # bridge dome
    m.ell((.15, 0, z + .5), (.5, .5, .25), CRYST, tex=GLOW)               # glass canopy
    for k in range(10):
        a = k * 2 * math.pi / 10
        m.ell(pt(a, 1.78, z + .02), (.12, .12, .07), T["glow"], tex=GLOW)  # rim lights
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        m.cone(pt(a, 1.3, z + .35), .1, .7, BONE_DK, tex=PANEL)           # spines
    m.tube((0, 0, z + .6), (0, 0, z + 1.3), .03, TEAL_DK)                  # sensor needle
    m.ell((0, 0, z + 1.33), (.07, .07, .07), T["glow"], tex=GLOW)
    return m


def base(m, half, h=.2):
    """Low pale ellipsoid base in place of a concrete pad."""
    m.ell((0, 0, h * .3), (half, half, h), BONE_DK, tex=PANEL)


def conclave(team):
    """Conclave: domed hall with floating rings and a tall spire."""
    T = TEAMS[team]
    m = Model()
    base(m, 3.85, .3)
    m.ell((0, 0, .6), (3.7, 3.7, 1.0), BONE_DK, tex=PANEL)
    m.ell((0, 0, 1.5), (3.0, 3.0, 1.9), BONE, tex=PANEL)                  # dome
    m.cyl((0, 0, .85), 3.5, .14, T["glow"], tex=GLOW)                     # glowing seam
    m.ell((0, 0, 2.6), (2.0, 2.0, .7), TEAL, tex=PANEL)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        m.ell(pt(a, 2.9, 1.3), (.5, .35, 1.0), TEAL, tex=PANEL, R=rz(a))  # buttress shells
    m.ell((3.0, 0, 1.0), (.8, 1.0, .9), TEAL_DK, tex=PANEL)               # entrance
    m.ell((3.65, 0, 1.0), (.1, .6, .65), T["glow"], tex=GLOW)
    m.cone((0, 0, 5.8), .5, 5.0, BONE, tex=PANEL)                         # spire
    m.ell((0, 0, 8.6), (.28, .28, .28), T["glow"], tex=GLOW)
    for z, r in ((3.9, 2.2), (5.0, 1.6), (6.2, 1.1)):
        m.cyl((0, 0, z), r, .12, T["glow"], tex=GLOW)                      # floating rings
        m.cyl((0, 0, z + .12), r * .96, .08, T["trim"], tex=PANEL)
    return m


def rescore(team):
    """Resonance Core: glowing orb held between curved prongs."""
    T = TEAMS[team]
    m = Model()
    base(m, 1.9, .2)
    m.cyl((0, 0, .35), 1.2, .3, TEAL, tex=PANEL)
    for k in range(3):
        a = k * 2 * math.pi / 3 + .3
        m.tube(pt(a, 1.3, .4), pt(a, 1.0, 1.7), .18, BONE, tex=PANEL)
        m.tube(pt(a, 1.0, 1.7), pt(a, .5, 3.1), .13, BONE, tex=PANEL)
        m.ell(pt(a, .5, 3.15), (.15, .15, .15), T["glow"], tex=GLOW)
    m.ell((0, 0, 1.9), (.7, .7, .7), T["glow"], tex=GLOW)                 # orb
    m.ell((0, 0, 1.9), (.4, .4, .4), CRYST, tex=GLOW)
    m.cyl((0, 0, .6), .5, .2, T["trim"], tex=PANEL)
    return m


def rspire(team):
    """Resonance Spire: tall thin spire with a floating glowing tip."""
    T = TEAMS[team]
    m = Model()
    base(m, .95, .15)
    m.ell((0, 0, .35), (.7, .7, .3), TEAL, tex=PANEL)
    m.cone((0, 0, 1.8), .3, 2.8, BONE, tex=PANEL)
    m.cyl((0, 0, .75), .34, .1, T["trim"], tex=PANEL)
    m.cyl((0, 0, 1.4), .24, .08, T["glow"], tex=GLOW)
    m.ell((0, 0, 3.5), (.22, .22, .3), T["glow"], tex=GLOW)               # floating tip
    return m


def greatspire(team):
    """Great Spire: bigger spire with three floating rings."""
    T = TEAMS[team]
    m = Model()
    base(m, 1.9, .2)
    m.ell((0, 0, .6), (1.5, 1.5, .6), TEAL, tex=PANEL)
    m.cyl((0, 0, 1.0), 1.0, .3, BONE_DK, tex=PANEL)
    m.cone((0, 0, 3.0), .75, 4.0, BONE, tex=PANEL)
    for z, r in ((2.0, 1.4), (3.1, 1.1), (4.2, .8)):
        m.cyl((0, 0, z), r, .1, T["glow"], tex=GLOW)
        m.cyl((0, 0, z + .1), r * .95, .07, T["trim"], tex=PANEL)
    m.ell((0, 0, 5.4), (.3, .3, .4), T["glow"], tex=GLOW)
    m.ell((0, 0, 1.15), (1.05, 1.05, .08), T["glow"], tex=GLOW)
    return m


def vat(team):
    """Cloning Vat: shell building with upright glowing clone tubes."""
    T = TEAMS[team]
    m = Model()
    base(m, 2.9, .25)
    m.ell((-.3, 0, 1.0), (2.5, 2.7, 1.2), BONE, tex=PANEL)                # shell
    m.ell((-.3, 0, 2.0), (1.6, 1.8, .7), BONE_DK, tex=PANEL)
    m.cyl((-.3, 0, .55), 2.7, .12, T["glow"], tex=GLOW)                   # seam
    for i, sy in enumerate((-1.5, -.5, .5, 1.5)):
        x = 1.7 - (0.15 if i in (1, 2) else 0)
        m.cyl((x, sy, 1.4), .38, 2.0, CRYST, tex=GLOW)                    # tube
        m.cyl((x, sy, .4), .46, .2, TEAL, tex=PANEL)
        m.cyl((x, sy, 2.5), .46, .16, TEAL, tex=PANEL)
        m.ell((x, sy, 1.4), (.14, .14, .5), T["glow"], tex=GLOW)          # clone silhouette glow
    m.ell((-1.2, 0, 2.7), (.5, .5, .35), T["trim"], tex=PANEL)
    return m


def forge(team):
    """Shaping Forge: long curved hall with a glowing arch opening on the +x side."""
    T = TEAMS[team]
    m = Model()
    base(m, 3.85, .25)
    m.ell((-.4, 0, 1.4), (3.4, 3.4, 1.5), BONE, tex=PANEL)                # long hall
    m.ell((-.9, 0, 2.5), (2.6, 2.3, .9), BONE_DK, tex=PANEL)
    m.ell((-1.3, 0, 3.3), (1.2, 1.0, .5), TEAL, tex=PANEL)
    m.ell((3.0, 0, 1.3), (.9, 1.8, 1.3), TEAL_DK, tex=PANEL)              # door frame shell
    m.ell((3.75, 0, 1.2), (.14, 1.4, 1.1), T["glow"], tex=GLOW)           # glowing arch
    m.ell((3.8, 0, 1.0), (.1, 1.0, .85), BLACK)                           # dark inside
    m.ell((3.65, 0, 2.5), (.2, 1.7, .15), T["trim"], tex=PANEL)
    for sy in (-3.0, 3.0):
        m.ell((-.4, sy, 1.0), (2.6, .3, .12), T["glow"], tex=GLOW)        # side seams
    for sx in (-2.2, .2):
        m.cyl((sx, 0, 3.4), .9, .1, T["glow"], tex=GLOW)
    return m


def well(team):
    """Siphon Well: ring basin with crystal glow and a dock on the +x side."""
    T = TEAMS[team]
    m = Model()
    base(m, 2.9, .2)
    m.cyl((-.2, 0, .55), 2.4, .8, BONE, tex=PANEL)                        # basin wall
    m.cyl((-.2, 0, .98), 2.0, .1, CRYST, tex=GLOW)                        # crystal pool
    for k in range(5):
        a = k * 2 * math.pi / 5 + .4
        m.cone((-.2 + 1.0 * math.cos(a), .9 * math.sin(a), 1.4), .2 + .03 * (k % 3), 1.0 + .2 * (k % 2),
               CRYST, tex=GLOW)
    m.ell((-.2, 0, 1.4), (.5, .5, .7), CRYST, tex=GLOW)
    m.ell((-.2, 0, 1.0), (2.45, 2.45, .15), TEAL, tex=PANEL)
    m.ell((2.3, 0, .6), (.6, 1.1, .35), TEAL, tex=PANEL)                  # dock
    m.ell((2.6, 0, .85), (.5, .9, .08), T["glow"], tex=GLOW)
    for sy in (-1.2, 1.2):
        m.ell((2.55, sy, 1.0), (.12, .12, .4), BONE, tex=PANEL)
        m.ell((2.55, sy, 1.45), (.1, .1, .1), T["glow"], tex=GLOW)
    return m


def skynest(team):
    """Sky Nest: raised floating landing disc on curved stalks with glowing landing lights."""
    T = TEAMS[team]
    m = Model()
    base(m, 2.9, .2)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        m.tube(pt(a, 2.0, .2), pt(a, 1.6, 1.2), .2, BONE, tex=PANEL)
        m.tube(pt(a, 1.6, 1.2), pt(a, .8, 2.0), .15, BONE, tex=PANEL)
    m.ell((0, 0, 1.5), (.7, .7, .5), TEAL, tex=PANEL)                     # central root
    m.cyl((0, 0, 2.3), 2.6, .22, BONE, tex=PANEL)                         # disc
    m.cyl((0, 0, 2.45), 2.2, .06, TEAL, tex=PANEL)
    m.ell((0, 0, 2.2), (2.0, 2.0, .1), T["glow"], tex=GLOW)               # underglow
    for k in range(8):
        a = k * math.pi / 4
        m.ell(pt(a, 2.35, 2.5), (.1, .1, .06), T["glow"], tex=GLOW)       # landing lights
    m.ell((0, 0, 2.5), (.4, .4, .03), T["trim"], tex=PANEL)
    return m


UNITS.update({"siphon": siphon, "thrall": thrall, "arcwarden": arcwarden, "lancespire": lancespire,
              "shard": shard, "wisp": wisp, "overseer": overseer})
BUILDINGS.update({"conclave": conclave, "rescore": rescore, "rspire": rspire, "greatspire": greatspire,
                  "vat": vat, "forge": forge, "well": well, "skynest": skynest})
