"""Union faction models (first roster set). Filled in by a helper; see faction.md."""
import math
from models.common import Model, rx, ry, rz
from textures import PANEL, GLOW, HULL, DARK, BLACK, GUN, CONCRETE, TEAMS, STRIPE

OLIVE = [(86, 96, 62), (62, 70, 44), (102, 110, 74)]        # Union plate
OLIVE_DK = [(58, 66, 42), (42, 48, 32), (70, 78, 52)]       # shadowed plate, tracks
STEEL = [(120, 126, 132), (84, 88, 96), (140, 146, 152)]    # bare steel
HAZARD = [(226, 184, 30), (34, 34, 30)]                     # yellow/black stripes
CRYSTAL_COL = (90, 230, 200)
UP = ry(math.pi / 2)        # turns a cylinder's axis to run along x


def tracks(m, x, length, y, h=.42, w=.3):
    """A pair of tracks: dark skirt boxes with rounded ends and a steel guard on top."""
    for s in (-1, 1):
        m.box((x, s * y, h / 2 + .05), (length / 2, w / 2, h / 2), OLIVE_DK, tex=PANEL)
        for e in (-1, 1):
            m.cyl((x + e * length / 2, s * y, h / 2 + .05), h / 2 + .02, w, BLACK, R=rx(math.pi / 2))
        m.box((x, s * (y + w / 2 + .02), h + .05), (length / 2, .04, .04), STEEL)


def pad(m, half, h=.15):
    m.box((0, 0, h / 2), (half, half, h / 2), CONCRETE, tex=PANEL)


def rig(team):
    """Builder Rig: tracked construction dozer with a front blade and a fabricator arm."""
    T = TEAMS[team]
    m = Model()
    tracks(m, 0, 1.9, .55, h=.45, w=.32)
    m.box((-.05, 0, .65), (.85, .5, .22), OLIVE, tex=PANEL)                # chassis
    m.box((.55, .0, .95), (.35, .42, .3), OLIVE, tex=PANEL)               # cab
    m.box((.9, 0, 1.0), (.02, .34, .14), T["glow"], tex=GLOW)             # windscreen
    m.box((.55, 0, 1.27), (.38, .44, .03), T["trim"], tex=PANEL)          # roof
    m.cyl((-.55, .3, 1.15), .05, .7, BLACK)                               # exhaust stack
    m.box((-.5, -.2, .95), (.3, .3, .2), OLIVE_DK, tex=PANEL)             # engine block
    for s in (-1, 1):                                                     # blade arms and blade
        m.tube((.7, s * .55, .55), (1.25, s * .6, .45), .05, GUN)
    m.box((1.3, 0, .5), (.07, .85, .3), STEEL, tex=PANEL, R=ry(math.radians(-12)))
    m.box((1.32, 0, .27), (.08, .85, .04), HAZARD, tex=STRIPE)
    m.cyl((-.25, 0, .95), .18, .2, DARK, tex=PANEL)                       # crane base
    m.tube((-.25, 0, 1.0), (.1, -.1, 1.7), .06, T["trim"])                # boom
    m.tube((.1, -.1, 1.7), (.55, -.1, 1.45), .05, T["trim"])              # fabricator arm
    m.ell((.58, -.1, 1.42), (.07, .07, .07), T["glow"], tex=GLOW)
    return m


def hauler(team):
    """Crystal Hauler: tracked heavy truck with cab, crystal hopper and a front cutter."""
    T = TEAMS[team]
    m = Model()
    tracks(m, -.1, 3.0, .8, h=.55, w=.4)
    m.box((-.1, 0, .85), (1.5, .75, .25), OLIVE, tex=PANEL)               # chassis
    m.box((1.1, 0, 1.2), (.4, .62, .4), OLIVE, tex=PANEL)                 # cab
    m.box((1.51, 0, 1.3), (.02, .5, .16), T["glow"], tex=GLOW)            # windscreen
    m.box((1.1, 0, 1.63), (.42, .64, .03), T["trim"], tex=PANEL)
    m.box((.1, 0, 1.55), (1.0, .8, .08), OLIVE_DK, tex=PANEL)             # hopper floor
    for s in (-1, 1):                                                     # hopper walls
        m.box((-.55, s * .78, 1.65), (1.0, .05, .5), OLIVE, tex=PANEL)
    m.box((-1.5, 0, 1.65), (.05, .78, .5), OLIVE, tex=PANEL)
    m.box((.45, 0, 1.65), (.05, .78, .5), OLIVE, tex=PANEL)
    m.box((-.5, 0, 1.95), (.9, .7, .1), CRYSTAL_COL, tex=GLOW)            # crystal band
    m.ell((-.2, .2, 2.1), (.18, .12, .16), CRYSTAL_COL, tex=GLOW)
    m.ell((-.8, -.15, 2.08), (.15, .1, .14), CRYSTAL_COL, tex=GLOW)
    m.box((-.5, .83, 1.2), (1.0, .02, .05), HAZARD, tex=STRIPE)
    for s in (-1, 1):                                                     # stacks
        m.cyl((.55, s * .55, 2.05), .06, .8, BLACK)
    m.tube((1.45, 0, .6), (2.1, 0, .35), .15, GUN)                        # cutter arm
    m.cyl((2.2, 0, .4), .3, .5, STEEL, tex=PANEL, R=UP)                   # cutter drum
    for a in range(3):
        m.box((2.2, 0, .4), (.28, .03, .38), DARK, R=rx(a * math.pi / 3))
    return m


def lancer(team):
    """Lancer: powered-armour missile trooper with a shoulder launcher tube."""
    T = TEAMS[team]
    m = Model()
    for sy in (-.13, .13):                                                # legs
        m.tube((0, sy, .05), (0, sy, .5), .09, OLIVE_DK, tex=PANEL)
        m.tube((0, sy, .5), (.02, sy, .92), .1, OLIVE, tex=PANEL)
        m.box((.05, sy, .05), (.14, .08, .05), BLACK)
    m.box((0, 0, 1.18), (.16, .23, .28), T["trim"], tex=PANEL)            # torso
    m.box((-.17, 0, 1.2), (.08, .18, .22), OLIVE_DK, tex=PANEL)           # pack
    m.cyl((-.2, 0, 1.47), .04, .16, T["glow"], tex=GLOW)
    for sy in (-.3, .3):
        m.ell((0, sy, 1.38), (.12, .12, .1), OLIVE, tex=PANEL)
    m.ell((.02, 0, 1.6), (.13, .12, .14), OLIVE, tex=PANEL)               # helmet
    m.box((.12, 0, 1.6), (.03, .09, .035), T["glow"], tex=GLOW)
    m.tube((.05, .28, 1.3), (.2, .3, 1.2), .05, OLIVE)                    # arm steadying tube
    m.tube((.05, -.28, 1.3), (.25, -.2, 1.45), .05, OLIVE)
    m.tube((-.35, .3, 1.55), (.65, .3, 1.7), .1, GUN)                     # launcher tube on shoulder
    m.cyl((-.37, .3, 1.55), .12, .06, DARK, R=ry(math.radians(84)))       # rear flare
    m.cyl((.66, .3, 1.7), .085, .04, T["glow"], tex=GLOW, R=ry(math.radians(84)))   # missile tip
    m.box((.2, .3, 1.5), (.1, .05, .04), HAZARD, tex=STRIPE)
    return m


def bulldog(team):
    """Bulldog: heavy main battle tank with sloped plate hull and a 120 mm cannon."""
    T = TEAMS[team]
    m = Model()
    tracks(m, 0, 3.5, 1.0, h=.65, w=.5)
    m.box((0, 0, .85), (1.65, .85, .3), OLIVE, tex=PANEL)                 # hull
    m.box((1.75, 0, .85), (.5, .82, .22), OLIVE, tex=PANEL, R=ry(math.radians(28)))  # glacis
    m.box((-1.75, 0, .85), (.2, .8, .25), OLIVE_DK, tex=PANEL)            # rear plate
    m.box((.1, 0, 1.17), (1.2, .7, .04), T["trim"], tex=PANEL)            # deck stripe
    for s in (-1, 1):
        m.box((0, s * .98, .95), (1.4, .03, .1), OLIVE, tex=PANEL)        # skirt plate
        m.cyl((-1.5, s * .45, 1.3), .07, .5, BLACK)                       # exhaust stacks
    m.box((1.6, 0, .6), (.03, .6, .06), HAZARD, tex=STRIPE)
    m.layer = "turret"
    m.box((-.1, 0, 1.45), (.95, .7, .27), OLIVE, tex=PANEL)               # turret
    m.box((.8, 0, 1.45), (.3, .6, .22), OLIVE, tex=PANEL, R=ry(math.radians(20)))
    m.box((-.1, 0, 1.73), (.7, .55, .03), T["trim"], tex=PANEL)
    m.cyl((-.5, .25, 1.9), .18, .16, OLIVE_DK, tex=PANEL)                 # hatch
    m.box((.95, 0, 1.45), (.2, .3, .22), STEEL, tex=PANEL)                # mantlet
    m.tube((1.0, 0, 1.45), (3.3, 0, 1.45), .1, GUN)                       # barrel
    m.cyl((2.4, 0, 1.45), .15, .35, STEEL, tex=PANEL, R=UP)               # fume extractor
    m.cyl((3.3, 0, 1.45), .14, .22, DARK, R=UP)                           # muzzle brake
    m.cyl((-.55, -.4, 1.95), .025, .6, BLACK)                             # antenna
    return m


def hammerfall(team):
    """Hammerfall: tracked rocket launcher with a big pod tilted skyward."""
    T = TEAMS[team]
    m = Model()
    tracks(m, 0, 3.2, .95, h=.55, w=.42)
    m.box((-.1, 0, .8), (1.5, .8, .25), OLIVE, tex=PANEL)                 # chassis
    m.box((1.35, 0, 1.0), (.4, .65, .38), OLIVE, tex=PANEL)               # cab
    m.box((1.76, 0, 1.08), (.02, .5, .14), T["glow"], tex=GLOW)
    m.box((1.35, 0, 1.4), (.42, .67, .03), T["trim"], tex=PANEL)
    m.box((-.2, 0, 1.08), (1.0, .7, .04), HAZARD, tex=STRIPE)
    m.cyl((-1.4, .5, 1.2), .07, .6, BLACK)
    for s in (-1, 1):                                                     # stabiliser feet
        m.box((-1.45, s * 1.0, .45), (.15, .08, .3), STEEL, tex=PANEL)
    m.layer = "turret"
    m.box((-.4, 0, 1.2), (.6, .6, .15), OLIVE_DK, tex=PANEL)              # turntable
    tilt = ry(math.radians(-30))
    pc, d = (-.3, 0, 1.9), (math.cos(math.radians(30)), 0, math.sin(math.radians(30)))
    m.box(pc, (1.1, .62, .5), OLIVE, tex=PANEL, R=tilt)                   # pod
    m.box((pc[0] + .06, 0, pc[2] + .1), (1.0, .5, .4), T["trim"], tex=PANEL, R=tilt)
    for r in range(2):                                                    # rocket tips, 2x3
        for c in range(3):
            y = (c - 1) * .34
            z = (r - .5) * .5
            nx = pc[0] + 1.1 * d[0] - z * d[2]
            nz = pc[2] + 1.1 * d[2] + z * d[0]
            m.cone((nx + .12 * d[0], y, nz + .12 * d[2]), .13, .35, STEEL, R=ry(math.radians(60)))
            m.cyl((nx - .02 * d[0], y, nz - .02 * d[2]), .15, .06, DARK, R=ry(math.radians(60)))
    m.tube((-.8, 0, 1.3), (-.5, 0, 1.6), .06, GUN)                        # elevation ram
    return m


def marshal(team):
    """Marshal: slow armoured command crawler, boxy hull, command cupola and a tall radar mast."""
    T = TEAMS[team]
    m = Model()
    tracks(m, 0, 3.8, 1.2, h=.7, w=.55)
    m.box((0, 0, .95), (1.8, 1.0, .38), OLIVE, tex=PANEL)                 # hull
    m.box((1.85, 0, .9), (.4, .95, .25), OLIVE, tex=PANEL, R=ry(math.radians(25)))   # glacis
    m.box((-1.9, 0, .9), (.2, .95, .3), OLIVE_DK, tex=PANEL)              # rear plate
    m.box((0, 0, 1.35), (1.5, .85, .06), T["trim"], tex=PANEL)            # deck stripe
    m.box((1.05, 0, 1.5), (.6, .6, .12), OLIVE, tex=PANEL)                # command block
    m.box((1.66, 0, 1.52), (.02, .45, .07), T["glow"], tex=GLOW)          # viewport slit
    m.box((-.4, 0, 1.55), (.9, .8, .12), OLIVE_DK, tex=PANEL)             # equipment deck
    m.box((-1.0, 0, 1.45), (.5, .7, .04), HAZARD, tex=STRIPE)
    for s in (-1, 1):
        m.box((0, s * 1.1, 1.0), (1.6, .03, .15), OLIVE, tex=PANEL)       # skirt plate
        m.cyl((-1.6, s * .6, 1.5), .07, .5, BLACK)                        # exhaust stacks
        m.box((-1.95, s * .8, .5), (.12, .1, .3), STEEL, tex=PANEL)       # stabiliser
    m.cyl((.7, .35, 1.8), .24, .22, OLIVE_DK, tex=PANEL)                  # cupola
    m.cyl((.7, .35, 1.94), .2, .06, T["trim"], tex=PANEL)
    m.box((.92, .35, 1.82), (.03, .15, .05), T["glow"], tex=GLOW)
    m.layer = "turret"
    m.cyl((-.6, 0, 1.8), .3, .3, OLIVE_DK, tex=PANEL)                     # mast base
    m.tube((-.6, 0, 1.9), (-.6, 0, 3.4), .06, STEEL)                      # mast
    m.box((-.6, 0, 3.0), (.12, .3, .03), BLACK)                           # cross arm
    m.cyl((-.6, 0, 2.6), .12, .08, T["trim"], tex=PANEL)
    m.ell((-.35, 0, 3.15), (.1, .45, .4), STEEL, tex=PANEL, R=ry(math.radians(-15)))   # radar dish
    m.ell((-.2, 0, 3.15), (.04, .08, .08), T["glow"], tex=GLOW)           # feed horn
    for sy in (-.45, .45):
        m.tube((-.6, sy, 2.4), (-.6, sy * 1.6, 3.0), .02, BLACK)          # antenna arms
        m.ell((-.6, sy * 1.6, 3.02), (.04, .04, .04), T["glow"], tex=GLOW)
    m.ell((-.6, 0, 3.45), (.07, .07, .07), T["glow"], tex=GLOW)           # beacon
    return m


def hornet(team):
    """Hornet: gunship helicopter with rocket pods, nose cannon and a spinning main rotor."""
    T = TEAMS[team]
    m = Model()
    z = .75
    m.ell((0, 0, z + .3), (1.3, .5, .45), OLIVE, tex=PANEL)               # fuselage
    m.ell((1.0, 0, z + .3), (.55, .38, .32), DARK, tex=PANEL)             # nose
    m.ell((.95, 0, z + .5), (.45, .34, .25), T["glow"], tex=GLOW)         # cockpit glass
    m.box((-.3, 0, z + .8), (.7, .2, .05), T["trim"], tex=PANEL)          # spine
    m.ell((-.5, 0, z + .75), (.5, .3, .2), OLIVE_DK, tex=PANEL)           # engine housing
    m.cyl((-.9, .22, z + .95), .05, .3, BLACK)                            # exhaust
    m.tube((-1.1, 0, z + .4), (-3.0, 0, z + .6), .12, OLIVE, tex=PANEL)   # tail boom
    m.box((-3.05, 0, z + .95), (.2, .04, .35), OLIVE, tex=PANEL)          # tail fin
    m.box((-3.05, 0, z + .6), (.25, .45, .03), OLIVE, tex=PANEL)          # tailplane
    m.cyl((-3.05, .1, z + 1.0), .3, .03, DARK, R=rx(math.pi / 2))         # tail rotor
    m.cyl((0, 0, z + 1.0), .1, .45, GUN, tex=PANEL)                       # rotor mast (hub)
    m.cyl((0, 0, z + 1.25), 2.2, .03, DARK)                               # main rotor disc
    for s in (-1, 1):
        m.box((-.1, s * .85, z + .3), (.55, .6, .04), OLIVE, tex=PANEL)   # stub wing
        m.cyl((.0, s * 1.2, z + .1), .17, .9, OLIVE_DK, tex=PANEL, R=UP)  # rocket pod
        m.cyl((.47, s * 1.2, z + .1), .13, .05, T["glow"], tex=GLOW, R=UP)
        m.tube((.45, s * .3, z - .2), (.45, s * .3, z - .1), .03, GUN)
        m.box((.5, s * .35, z - .15), (.7, .04, .03), GUN)                # skid
    m.tube((1.4, 0, z + .05), (1.95, 0, z + .0), .05, GUN)                # nose cannon
    m.box((1.2, 0, z + .08), (.2, .1, .08), STEEL, tex=PANEL)
    return m


def falcon(team):
    """Falcon: slim jet fighter with delta wings, twin tail fins and a glowing exhaust."""
    T = TEAMS[team]
    m = Model()
    z = .75
    m.ell((0, 0, z), (2.4, .38, .33), STEEL, tex=PANEL)                   # fuselage
    m.cone((2.35, 0, z), .22, 1.0, DARK, R=UP)                            # nose cone
    m.ell((.9, 0, z + .28), (.65, .2, .17), T["glow"], tex=GLOW)          # canopy
    m.box((-.1, 0, z + .3), (1.0, .06, .05), OLIVE, tex=PANEL)            # spine
    for s in (-1, 1):
        m.box((-.4, s * 1.0, z - .05), (1.0, 1.0, .04), OLIVE, tex=PANEL,
              R=rz(s * math.radians(-28)))                                # delta wing
        m.box((-.3, s * 1.8, z - .05), (.5, .05, .04), T["trim"], tex=PANEL)   # wingtip
        m.box((-1.7, s * .35, z + .45), (.4, .03, .45), OLIVE, tex=PANEL,
              R=rx(s * math.radians(-12)))                                # tail fin
        m.box((-1.7, s * .75, z - .05), (.45, .4, .03), OLIVE, tex=PANEL)  # tailplane
        m.cyl((-2.25, s * .17, z), .15, .2, DARK, R=UP)                   # nozzle
        m.cyl((-2.37, s * .17, z), .11, .06, T["glow"], tex=GLOW, R=UP)   # engine glow
        m.tube((.6, s * .7, z - .1), (1.1, s * .7, z - .1), .05, GUN)     # underwing missile
    m.box((.2, 0, z - .35), (.5, .1, .06), GUN)
    return m


def helipad(team):
    """Helipad: concrete pad with a lit landing platform, control tower and fuel tank."""
    T = TEAMS[team]
    m = Model()
    pad(m, 2.9)
    m.cyl((.3, -.4, .3), 1.55, .3, STEEL, tex=PANEL)                      # landing platform
    m.cyl((.3, -.4, .47), 1.38, .05, OLIVE_DK, tex=PANEL)
    m.cyl((.3, -.4, .51), 1.42, .03, T["trim"], tex=PANEL)                # team ring
    m.cyl((.3, -.4, .52), 1.15, .03, OLIVE_DK, tex=PANEL)
    m.box((.3, -.4, .55), (.8, .12, .02), HAZARD, tex=STRIPE)             # H marking
    m.box((.3, -.4, .55), (.12, .6, .02), HAZARD, tex=STRIPE)
    for a in range(8):                                                    # rim lights
        t = a * math.pi / 4
        m.cyl((.3 + 1.5 * math.cos(t), -.4 + 1.5 * math.sin(t), .5), .07, .08, T["glow"], tex=GLOW)
    # control tower, back corner
    m.box((-1.9, 1.9, .6), (.75, .75, .45), OLIVE, tex=PANEL)             # base
    m.box((-1.9, 1.9, 1.6), (.35, .35, .55), STEEL, tex=PANEL)            # shaft
    m.box((-1.9, 1.9, 2.4), (.65, .65, .3), OLIVE, tex=PANEL)             # cab
    m.box((-1.9, 1.9, 2.45), (.67, .67, .1), T["glow"], tex=GLOW)         # lit window band
    m.box((-1.9, 1.9, 2.75), (.7, .7, .05), T["trim"], tex=PANEL)         # roof
    m.cyl((-1.9, 1.9, 3.3), .03, 1.0, BLACK)                              # antenna
    m.ell((-1.9, 1.9, 3.8), (.06, .06, .06), T["glow"], tex=GLOW)
    m.box((-.5, 2.35, .3), (.4, .3, .15), HAZARD, tex=STRIPE)             # tower access ramp
    # fuel tank, front-right corner
    m.cyl((-1.7, -1.9, .85), .6, 1.4, OLIVE, tex=PANEL, R=UP)
    m.box((-1.7, -1.9, .85), (.08, .62, .62), STEEL, tex=PANEL)
    m.cyl((-1.3, -1.9, 1.35), .1, .25, DARK, tex=PANEL)
    for sx in (-2.2, -1.2):
        m.box((sx, -1.9, .3), (.1, .55, .3), DARK, tex=PANEL)             # cradle
    return m


def _armour(m, T, ox, oy):
    """One powered-armour soldier body at (ox, oy): legs, torso, pack, shoulders, helmet."""
    for sy in (-.13, .13):
        m.tube((ox, oy + sy, .05), (ox, oy + sy, .5), .09, OLIVE_DK, tex=PANEL)
        m.tube((ox, oy + sy, .5), (ox + .02, oy + sy, .92), .1, OLIVE, tex=PANEL)
        m.box((ox + .05, oy + sy, .05), (.14, .08, .05), BLACK)
    m.box((ox, oy, 1.18), (.16, .23, .28), T["trim"], tex=PANEL)          # torso
    for sy in (-.3, .3):
        m.ell((ox, oy + sy, 1.38), (.12, .12, .1), OLIVE, tex=PANEL)      # shoulders
    m.ell((ox + .02, oy, 1.6), (.13, .12, .14), OLIVE, tex=PANEL)         # helmet


def fpvteam(team, n):
    """FPV Team: a rifleman and a goggled drone operator (quadcopter on his back).
    n = 2 shows both, n = 1 leaves the operator alone at the centre."""
    T = TEAMS[team]
    m = Model()
    if n >= 2:
        ox, oy = 0, .4                                                    # soldier A: rifleman
        _armour(m, T, ox, oy)
        m.box((ox - .17, oy, 1.2), (.08, .18, .22), OLIVE_DK, tex=PANEL)  # pack
        m.box((ox + .12, oy, 1.6), (.03, .09, .035), T["glow"], tex=GLOW)  # visor
        m.tube((ox, oy - .28, 1.3), (ox + .2, oy - .15, 1.12), .05, OLIVE)   # arms to the rifle
        m.tube((ox, oy + .28, 1.3), (ox + .38, oy - .02, 1.15), .05, OLIVE)
        m.box((ox + .38, oy - .08, 1.12), (.3, .04, .05), GUN)            # rifle body
        m.box((ox + .1, oy - .08, 1.1), (.1, .035, .09), DARK, tex=PANEL)  # stock
        m.tube((ox + .66, oy - .08, 1.13), (ox + .95, oy - .08, 1.13), .02, GUN)   # barrel
        m.box((ox + .45, oy - .08, 1.2), (.1, .02, .03), BLACK)           # sight
        m.box((ox + .35, oy - .08, 1.03), (.03, .03, .08), DARK)          # magazine
    ox, oy = 0, (-.4 if n >= 2 else 0)                                    # soldier B: operator
    _armour(m, T, ox, oy)
    m.box((ox + .1, oy, 1.6), (.05, .15, .05), T["glow"], tex=GLOW)       # FPV goggle band
    m.box((ox + .08, oy, 1.68), (.03, .13, .015), BLACK)                  # goggle strap top
    m.box((ox - .17, oy, 1.2), (.08, .18, .22), OLIVE_DK, tex=PANEL)      # pack
    dx, dz = ox - .27, 1.25                                               # drone on the back
    m.box((dx, oy, dz), (.12, .1, .035), DARK, tex=PANEL)                 # body
    m.ell((dx, oy, dz + .04), (.04, .04, .02), T["glow"], tex=GLOW)       # status light
    for ax in (-1, 1):
        for ay in (-1, 1):
            px, py = dx + ax * .17, oy + ay * .17
            m.tube((dx, oy, dz), (px, py, dz + .05), .012, GUN)           # arm
            m.cyl((px, py, dz + .06), .08, .01, STEEL)                    # rotor disc
    m.tube((ox, oy - .28, 1.3), (ox + .18, oy - .2, 1.1), .05, OLIVE)     # arms to controller
    m.tube((ox, oy + .28, 1.3), (ox + .22, oy + .15, 1.1), .05, OLIVE)
    m.box((ox + .25, oy, 1.08), (.07, .13, .04), DARK, tex=PANEL)         # controller box
    m.box((ox + .25, oy, 1.12), (.04, .08, .01), T["glow"], tex=GLOW)     # screen
    for sy in (-.1, .1):
        m.tube((ox + .25, oy + sy, 1.1), (ox + .3, oy + sy * 1.8, 1.32), .012, BLACK)  # antennas
    return m

UNITS = {"rig": rig, "hauler": hauler, "lancer": lancer, "bulldog": bulldog,
         "hammerfall": hammerfall, "hornet": hornet, "falcon": falcon, "marshal": marshal}
BUILDINGS = {"helipad": helipad}
SQUADS = {"fpvteam": (fpvteam, 2)}
