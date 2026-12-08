"""Building and resource models, centred on the origin, rendered in one direction (column 0).

Footprints are in metres and must fit data/buildings.json (tiles are 2 m, see data/tuning.json):
hq 8x8, reactor 4x4, barracks 6x6, factory 8x8, refinery 6x6, pylon 2x2, relay 4x4.
"""
import math
from models.common import Model, rx, ry, rz
from textures import PANEL, GLOW, HULL, DARK, BLACK, GUN, CONCRETE, TEAMS, CRYSTAL, CRYSTAL_CORE, ROCKS, ROCK


def pad(m, half, h=.15):
    m.box((0, 0, h / 2), (half, half, h / 2), CONCRETE, tex=PANEL)


def hq(team):
    """Command Nexus: armoured core block, command tower, sensor dish and a lit uplink ring."""
    T = TEAMS[team]
    m = Model()
    pad(m, 3.9)
    m.box((-.4, 0, 1.4), (3.0, 3.2, 1.3), HULL, tex=PANEL)
    m.box((2.75, 0, .9), (.4, 1.6, .75), DARK, tex=PANEL, R=ry(math.radians(-20)))   # sloped front
    m.box((3.05, 0, .75), (.04, 1.0, .45), T["glow"], tex=GLOW)                       # vehicle door light
    m.box((-.4, 0, 2.75), (2.6, 2.8, .06), T["trim"], tex=PANEL)
    m.cyl((-1.2, -1.0, 4.2), 1.0, 2.8, T["trim"], tex=PANEL)                          # tower
    m.cyl((-1.2, -1.0, 5.7), 1.15, .25, DARK, tex=PANEL)
    m.cyl((-1.2, -1.0, 5.2), 1.03, .18, T["glow"], tex=GLOW)                          # uplink ring
    m.tube((-1.2, -1.0, 5.8), (-1.2, -1.0, 7.4), .06, BLACK)                          # mast
    m.ell((.9, 1.4, 3.3), (.9, .9, .3), HULL, tex=PANEL, R=ry(math.radians(-35)))     # dish
    m.ell((1.0, 1.4, 3.35), (.15, .15, .15), T["glow"], tex=GLOW)
    for sx, sy in ((2.2, 2.6), (2.2, -2.6), (-3.0, 2.6)):
        m.box((sx, sy, 3.0), (.3, .3, .25), DARK, tex=PANEL)
    return m


def reactor(team):
    """Fusion Reactor: domed containment with a visible core and four cooling fins."""
    T = TEAMS[team]
    m = Model()
    pad(m, 1.9)
    m.cyl((0, 0, .9), 1.35, 1.5, DARK, tex=PANEL)
    m.ell((0, 0, 1.65), (1.35, 1.35, .9), HULL, tex=PANEL)
    m.cyl((0, 0, 1.6), 1.38, .3, T["glow"], tex=GLOW)                                # core window band
    m.ell((0, 0, 2.6), (.35, .35, .2), T["glow"], tex=GLOW)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        m.box((1.45 * math.cos(a), 1.45 * math.sin(a), 1.0), (.45, .07, .9), T["trim"], tex=PANEL, R=rz(a))
    return m


def barracks(team):
    """Trooper Bay: long hall with a lit drop door, roof vents and a comm antenna."""
    T = TEAMS[team]
    m = Model()
    pad(m, 2.9)
    m.box((-.2, 0, 1.3), (2.4, 2.5, 1.15), HULL, tex=PANEL)
    m.box((-.2, 0, 2.5), (2.2, 2.3, .08), T["trim"], tex=PANEL)
    m.box((2.22, 0, .9), (.06, 1.0, .75), BLACK)                                      # door
    m.box((2.26, 0, 1.75), (.04, 1.1, .06), T["glow"], tex=GLOW)
    for sy in (-1.2, 0, 1.2):
        m.cyl((-1.0, sy, 2.75), .3, .35, DARK, tex=PANEL)
    m.tube((1.4, 1.8, 2.5), (1.4, 1.8, 4.6), .05, BLACK)
    m.ell((1.4, 1.8, 4.65), (.1, .1, .1), T["glow"], tex=GLOW)
    return m


def factory(team):
    """Fabricator: vehicle hangar with a gantry crane and an assembly bay light."""
    T = TEAMS[team]
    m = Model()
    pad(m, 3.9)
    m.box((-.6, 0, 1.8), (3.0, 3.3, 1.7), HULL, tex=PANEL)
    m.ell((-.6, 0, 3.4), (3.0, 3.3, .6), T["trim"], tex=PANEL)                       # curved roof
    m.box((2.45, 0, 1.3), (.06, 2.0, 1.2), BLACK)                                     # hangar door
    m.box((2.5, 0, 2.6), (.04, 2.2, .08), T["glow"], tex=GLOW)
    for sy in (-3.0, 3.0):                                                            # gantry legs
        m.box((3.3, sy, 2.0), (.15, .15, 2.0), DARK, tex=PANEL)
    m.box((3.3, 0, 4.05), (.2, 3.15, .15), DARK, tex=PANEL)                           # gantry beam
    m.box((3.3, 1.0, 3.7), (.3, .3, .2), GUN)
    m.tube((3.3, 1.0, 3.5), (3.3, 1.0, 2.6), .03, BLACK)
    m.cyl((-2.6, 2.4, 4.2), .35, 1.6, DARK, tex=PANEL)                                # exhaust stack
    m.cyl((-2.6, 2.4, 5.05), .3, .1, T["glow"], tex=GLOW)
    return m


def refinery(team):
    """Crystal Refinery: intake pad, two processing silos and a lit transfer line."""
    T = TEAMS[team]
    m = Model()
    pad(m, 2.9)
    m.box((1.3, 0, .25), (1.4, 1.8, .1), DARK, tex=PANEL)                             # harvester dock
    m.box((1.3, 0, .36), (1.2, .06, .01), T["glow"], tex=GLOW)
    for sy in (-1.3, 1.3):
        m.cyl((-1.3, sy, 1.8), 1.05, 3.3, HULL, tex=PANEL)
        m.ell((-1.3, sy, 3.45), (1.05, 1.05, .45), T["trim"], tex=PANEL)
        m.cyl((-1.3, sy, 2.0), 1.08, .2, (90, 230, 200), tex=GLOW)
    m.tube((-.3, 0, 1.4), (1.0, 0, .5), .22, GUN)
    m.box((-1.3, 0, 2.6), (.4, .3, .25), DARK, tex=PANEL)
    return m


def crystal(seed):
    """A cluster of energy crystals (resource). seed picks one of a few layouts."""
    m = Model()
    m.ell((0, 0, .05), (.9, .8, .18), ROCKS, tex=ROCK)
    layouts = [[(0, 0, 1.3, 0, 0), (.4, .2, .8, .5, 1.2), (-.35, .3, .7, .6, 3.0), (.1, -.45, .9, .45, 4.5)],
               [(.1, .1, 1.0, .2, .5), (-.4, -.1, 1.1, .5, 2.6), (.45, -.3, .6, .6, 5.0)],
               [(0, 0, .9, .1, 0), (.35, .35, 1.2, .35, 1.0), (-.4, -.25, .8, .55, 3.8), (-.2, .45, .5, .7, 2.2)]]
    for x, y, h, tilt, yaw in layouts[seed % len(layouts)]:
        R = rz(yaw) @ rx(tilt)
        c = (x + R[0, 2] * h / 2, y + R[1, 2] * h / 2, .1 + R[2, 2] * h / 2)
        m.cone(c, .22 + h * .08, h, CRYSTAL, R=R)
    m.ell((0, 0, .25), (.2, .2, .15), CRYSTAL_CORE, tex=GLOW)
    return m


def pylon(team):
    """Power Pylon: slim lattice mast on a small base, cross-arm with two insulators and a lit tip."""
    T = TEAMS[team]
    m = Model()
    pad(m, .9)
    m.box((0, 0, .35), (.4, .4, .2), DARK, tex=PANEL)                                 # base block
    m.cyl((0, 0, .6), .3, .12, T["trim"], tex=PANEL)
    m.cyl((0, 0, 2.4), .09, 3.6, GUN, tex=PANEL)                                      # mast
    for z in (1.2, 2.0, 2.8):                                                         # lattice rungs
        m.box((0, 0, z), (.2, .03, .03), DARK, tex=PANEL)
        m.box((0, 0, z + .4), (.03, .2, .03), DARK, tex=PANEL)
    m.box((0, 0, 3.55), (.08, .7, .06), DARK, tex=PANEL)                              # cross-arm
    for sy in (-.6, .6):
        m.ell((0, sy, 3.4), (.1, .1, .2), HULL, tex=PANEL)                            # insulators
    m.cyl((0, 0, 3.0), .16, .12, T["glow"], tex=GLOW)                                 # glow ring
    m.ell((0, 0, 4.3), (.12, .12, .12), T["glow"], tex=GLOW)                          # tip light
    return m


def relay(team):
    """Power Relay: squat transformer block, three glowing coils and a short mast with a lit tip."""
    T = TEAMS[team]
    m = Model()
    pad(m, 1.9)
    m.box((0, -.5, .8), (1.5, 1.1, .65), HULL, tex=PANEL)                             # transformer block
    m.box((0, -.5, 1.5), (1.55, 1.15, .06), T["trim"], tex=PANEL)
    m.box((0, -1.62, .8), (.5, .04, .35), DARK, tex=PANEL)                            # service hatch
    for sx in (-1.0, 0, 1.0):
        m.cyl((sx, .8, 1.1), .42, 1.7, DARK, tex=PANEL)                               # coils
        m.cyl((sx, .8, 1.35), .45, .2, T["glow"], tex=GLOW)
        m.cyl((sx, .8, .75), .45, .14, T["glow"], tex=GLOW)
        m.cyl((sx, .8, 2.0), .3, .1, HULL, tex=PANEL)
    m.tube((0, -.5, 1.55), (0, -.5, 3.3), .07, BLACK)                                 # mast
    m.box((0, -.5, 2.8), (.5, .05, .05), DARK, tex=PANEL)
    m.ell((0, -.5, 3.4), (.18, .18, .18), T["glow"], tex=GLOW)
    return m


def wreck(seed):
    """A burnt scrap heap (prop, not team coloured). seed picks one of a few layouts."""
    m = Model()
    m.ell((0, 0, .05), (1.0, .8, .12), BLACK, tex=ROCK)                               # scorch patch
    layouts = [
        {"boxes": [((-.3, .1, .3), (.6, .4, .08), DARK, .3, .5, .2), ((.3, -.2, .25), (.5, .35, .07), GUN, -.4, .2, 1.1),
                   ((.0, .3, .4), (.35, .3, .06), HULL, .5, -.3, 2.0)],
         "cyl": ((.5, .3, .22), .2, .8, 1.4, .3), "ember": (-.2, 0, .45)},
        {"boxes": [((.2, .1, .28), (.7, .3, .08), GUN, -.3, .4, .6), ((-.4, -.2, .3), (.45, .45, .07), DARK, .4, -.2, 1.7),
                   ((.1, -.4, .2), (.4, .25, .06), BLACK, .2, .6, 2.6)],
         "cyl": ((-.5, .35, .2), .22, .7, 1.5, 2.2), "ember": (.3, 0, .35)},
        {"boxes": [((-.5, .0, .25), (.5, .35, .07), HULL, .5, .3, .4), ((.1, .25, .35), (.6, .4, .08), DARK, -.2, -.4, 1.3),
                   ((.5, -.3, .22), (.4, .3, .06), GUN, .3, .5, 2.4), ((-.1, -.35, .18), (.35, .25, .06), BLACK, -.5, .1, 3.3)],
         "cyl": ((.3, .0, .2), .18, .7, 1.45, .8), "ember": (-.1, .1, .5)},
    ]
    L = layouts[seed % len(layouts)]
    for c, h, col, ax, ay, yaw in L["boxes"]:
        m.box(c, h, col, tex=PANEL, R=rz(yaw) @ ry(ax) @ rx(ay))
    c, r, ln, tilt, yaw = L["cyl"]
    m.cyl(c, r, ln, GUN, tex=PANEL, R=rz(yaw) @ rx(tilt))                             # broken barrel
    m.ell(L["ember"], (.12, .1, .06), (255, 110, 30), tex=GLOW)                       # dim ember
    return m


BUILDINGS = {"hq": hq, "reactor": reactor, "barracks": barracks, "factory": factory, "refinery": refinery,
             "pylon": pylon, "relay": relay}

from models import union, veyr, axiom  # noqa: E402
for _f in (union, veyr, axiom):
    BUILDINGS.update(_f.BUILDINGS)
