"""Axiom faction models (first roster set): rogue-AI robots, bare gunmetal and white frames,
exposed cables and pistons, spider legs and single glowing eyes. See faction.md section 3."""
import math
from models.common import Model, rx, ry, rz
from textures import PANEL, GLOW, HULL, DARK, BLACK, GUN, CONCRETE, TEAMS

GUNMETAL = [(86, 90, 98), (62, 66, 74), (104, 108, 116)]
WHITE = [(224, 226, 230), (196, 200, 208), (238, 240, 244)]
CABLE = [(34, 36, 42), (48, 50, 58)]
CRYS = (90, 230, 200)

UNITS = {}
BUILDINGS = {}
SQUADS = {}


def pad(m, half, h=.15):
    m.box((0, 0, h / 2), (half, half, h / 2), CONCRETE, tex=PANEL)


def eye(m, T, c, r=.08):
    """Single glowing camera eye with a dark housing."""
    m.cyl((c[0] - r * .3, c[1], c[2]), r * 1.4, r * .8, BLACK, R=ry(math.pi / 2))
    m.ell(c, (r * .8, r, r), T["glow"], tex=GLOW)


def leg(m, a, knee, foot, r=.05, col=GUNMETAL):
    """Two-segment spider leg from body point a over a raised knee to a foot on the ground."""
    m.tube(a, knee, r, col, tex=PANEL)
    m.tube(knee, foot, r * .8, col, tex=PANEL)
    m.ell(knee, (r * 1.4, r * 1.4, r * 1.4), DARK, tex=PANEL)


def spider_legs(m, n, ang0, a_r, a_z, k_r, k_z, f_r, r, zfoot=0.0, sx=1.0, sy=1.0):
    """n legs spread evenly round the body (angles from ang0)."""
    for i in range(n):
        a = ang0 + i * 2 * math.pi / n
        c, s = math.cos(a), math.sin(a)
        leg(m, (a_r * c * sx, a_r * s * sy, a_z), (k_r * c * sx, k_r * s * sy, k_z),
            (f_r * c * sx, f_r * s * sy, zfoot), r)


# ---------------------------------------------------------------- units

def assembler(team):
    """Assembler: six-legged spider builder with a fabricator arm and one glowing eye."""
    T = TEAMS[team]
    m = Model()
    z = .62
    m.ell((0, 0, z), (.6, .5, .22), GUNMETAL, tex=PANEL)
    m.ell((-.1, 0, z + .17), (.4, .35, .14), WHITE, tex=PANEL)
    m.box((0, 0, z + .3), (.28, .05, .03), T["trim"], tex=PANEL)
    for i, a in enumerate((50, 90, 130, 230, 270, 310)):
        a = math.radians(a)
        c, s = math.cos(a), math.sin(a)
        if abs(s) > .9:
            c *= .7
        leg(m, (.4 * c, .35 * s, z), (.85 * c, .72 * s, 1.0), (1.05 * c, 1.0 * s, 0), .05)
    eye(m, T, (.58, 0, z + .08), .09)
    m.tube((.1, .1, z + .25), (.45, .3, z + .75), .05, GUN)                # fabricator arm
    m.ell((.45, .3, z + .75), (.07, .07, .07), DARK, tex=PANEL)
    m.tube((.45, .3, z + .75), (.85, .3, z + .45), .04, GUN)
    m.box((.9, .3, z + .4), (.1, .06, .05), WHITE, tex=PANEL)
    m.ell((.99, .3, z + .4), (.04, .04, .04), T["glow"], tex=GLOW)          # welding spark
    m.tube((-.4, -.2, z + .25), (-.2, -.1, z + .45), .03, CABLE)            # exposed cable
    return m


def extractor(team):
    """Extractor: walking drill, boxy body on six legs, cone drill at the front, crystal hopper."""
    T = TEAMS[team]
    m = Model()
    z = 1.0
    m.box((0, 0, z), (1.0, .75, .4), GUNMETAL, tex=PANEL)
    m.box((.1, 0, z + .42), (.9, .6, .05), T["trim"], tex=PANEL)
    for sx in (-.65, 0, .65):
        for sy in (-1, 1):
            leg(m, (sx, sy * .65, z - .1), (sx * 1.15, sy * 1.2, 1.35), (sx * 1.3, sy * 1.45, 0), .07)
    # hopper
    m.box((-.5, 0, z + .75), (.55, .55, .3), WHITE, tex=PANEL)
    m.box((-.5, 0, z + 1.05), (.45, .45, .08), CRYS, tex=GLOW)
    m.box((-.5, .56, z + .75), (.3, .02, .2), CRYS, tex=GLOW)
    m.box((-.5, -.56, z + .75), (.3, .02, .2), CRYS, tex=GLOW)
    # drill
    m.cyl((1.15, 0, z - .05), .4, .5, DARK, tex=PANEL, R=ry(math.pi / 2))
    m.cone((1.75, 0, z - .05), .45, .9, GUN, tex=PANEL, R=ry(math.pi / 2))
    m.cone((1.75, 0, z - .05), .46, .5, T["trim"], tex=PANEL, R=ry(math.pi / 2))
    m.tube((1.0, .3, z + .2), (1.35, .3, z + .4), .04, CABLE)
    eye(m, T, (1.0, 0, z + .3), .08)
    m.cyl((-.9, .4, z + .55), .1, .5, DARK, tex=PANEL)                       # exhaust
    m.tube((-.9, -.3, z + .4), (-.5, -.3, z + .6), .04, CABLE)
    return m


def _railgunner_body(m, T, ox=0.0, oy=0.0, gun="rail"):
    """Robot infantry ~1.9 m tall with a rail cannon on the shoulder (ox, oy shifts it)."""
    for sy in (-.15, .15):
        m.tube((ox, oy + sy, .08), (ox - .04, oy + sy, .5), .06, GUNMETAL, tex=PANEL)
        m.tube((ox - .04, oy + sy, .5), (ox, oy + sy, .95), .07, DARK, tex=PANEL)
        m.box((ox + .06, oy + sy, .05), (.14, .07, .05), BLACK)
    m.box((ox, oy, 1.2), (.15, .25, .3), WHITE, tex=PANEL)
    m.box((ox, oy, 1.0), (.12, .18, .12), DARK, tex=PANEL)                   # exposed waist
    m.tube((ox - .1, oy - .1, 1.05), (ox - .1, oy + .1, 1.35), .02, CABLE)
    m.ell((ox + .02, oy, 1.55), (.1, .1, .09), GUNMETAL, tex=PANEL)
    eye(m, T, (ox + .1, oy, 1.57), .05)
    m.tube((ox, oy - .27, 1.35), (ox + .1, oy - .3, 1.1), .045, GUNMETAL)    # arm
    m.tube((ox, oy + .27, 1.35), (ox + .25, oy + .15, 1.4), .045, GUNMETAL)
    return m


def railgunner(team):
    """Railgunner: robot infantry with a heavy rail cannon carried on the shoulder, one eye."""
    T = TEAMS[team]
    m = Model()
    _railgunner_body(m, T)
    m.box((.25, .27, 1.55), (.6, .05, .06), GUN)                             # cannon on the shoulder
    m.box((.1, .27, 1.52), (.25, .08, .1), DARK, tex=PANEL)
    m.box((.45, .27, 1.62), (.3, .03, .02), T["glow"], tex=GLOW)             # rail glow
    m.box((.9, .27, 1.55), (.03, .06, .06), T["glow"], tex=GLOW)
    m.box((-.18, 0, 1.35), (.06, .15, .2), GUNMETAL, tex=PANEL)              # power cell
    return m


def arbiter(team):
    """Arbiter: four-legged walker tank, turret with a rail cannon."""
    T = TEAMS[team]
    m = Model()
    z = 1.25
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = (sx * .9, sy * .55, z)
            k = (sx * 1.5, sy * 1.15, 1.75)
            f = (sx * 1.65, sy * 1.35, 0)
            m.tube(a, k, .13, GUNMETAL, tex=PANEL)
            m.ell(k, (.2, .2, .2), DARK, tex=PANEL)
            m.tube(k, f, .1, DARK, tex=PANEL)
            m.box((f[0] + .08, f[1], .06), (.2, .13, .06), BLACK)
            m.tube((k[0] - sx * .1, k[1], k[2] - .1), (a[0], a[1], z - .2), .035, CABLE)  # piston
    m.box((0, 0, z), (1.5, .85, .35), GUNMETAL, tex=PANEL)
    m.box((.1, 0, z + .37), (1.3, .7, .05), WHITE, tex=PANEL)
    m.box((1.5, 0, z - .05), (.2, .7, .25), DARK, tex=PANEL, R=ry(math.radians(25)))
    m.cyl((-.8, 0, z - .3), .2, .3, T["glow"], tex=GLOW)
    m.layer = "turret"
    m.ell((-.1, 0, z + .65), (.8, .65, .3), WHITE, tex=PANEL)
    m.box((-.1, 0, z + .5), (.5, .45, .2), DARK, tex=PANEL)
    m.box((.1, 0, z + .95), (.2, .15, .05), T["trim"], tex=PANEL)
    eye(m, T, (.6, 0, z + .75), .09)
    m.box((.9, 0, z + .6), (.6, .12, .12), GUN)                              # rail cannon
    m.box((.9, .17, z + .6), (.55, .03, .06), GUNMETAL)
    m.box((.9, -.17, z + .6), (.55, .03, .06), GUNMETAL)
    m.box((1.55, 0, z + .6), (.05, .14, .14), T["glow"], tex=GLOW)
    m.tube((-.5, .3, z + .85), (-.5, .3, z + 1.3), .02, BLACK)
    return m


def architect(team):
    """Architect: large slow spider robot, armoured body with a glowing processor core, eight legs."""
    T = TEAMS[team]
    m = Model()
    z = 1.5
    for i in range(8):
        a = math.radians(22.5) + i * math.pi / 4
        c, s = math.cos(a), math.sin(a)
        m.tube((.8 * c, .8 * s, z), (1.5 * c, 1.5 * s, 2.1), .12, GUNMETAL, tex=PANEL)
        m.tube((1.5 * c, 1.5 * s, 2.1), (1.95 * c, 1.95 * s, 0), .09, DARK, tex=PANEL)
        m.ell((1.5 * c, 1.5 * s, 2.1), (.18, .18, .18), DARK, tex=PANEL)
        m.cyl((1.95 * c, 1.95 * s, .05), .13, .1, BLACK)
        m.tube((1.35 * c, 1.35 * s, 2.0), (.85 * c, .85 * s, z - .25), .03, CABLE)   # piston
    m.ell((0, 0, z), (1.0, .95, .4), GUNMETAL, tex=PANEL)                 # body
    m.box((0, 0, z + .3), (.85, .8, .06), WHITE, tex=PANEL)               # top plate
    m.box((.95, 0, z + .05), (.15, .6, .25), DARK, tex=PANEL, R=ry(math.radians(20)))
    m.cyl((0, 0, z - .45), .4, .2, T["glow"], tex=GLOW)                   # belly glow
    m.layer = "turret"
    m.cyl((0, 0, z + .5), .5, .3, DARK, tex=PANEL)                        # core housing
    m.cyl((0, 0, z + .5), .36, .36, CRYS, tex=GLOW)                       # processor core
    m.ell((0, 0, z + .75), (.3, .3, .2), T["glow"], tex=GLOW)
    for sy in (-1, 1):
        m.tube((0, sy * .45, z + .5), (-.5, sy * .8, z + 1.0), .03, CABLE)
        m.box((-.5, sy * .8, z + 1.05), (.12, .08, .08), T["trim"], tex=PANEL)
    eye(m, T, (.95, 0, z + .35), .1)
    m.tube((-.6, 0, z + .3), (-.6, 0, z + 1.2), .03, BLACK)               # antenna
    return m


def vector(team):
    """Vector Battery: walker artillery, long gun barrel tilted up about 35 degrees."""
    T = TEAMS[team]
    m = Model()
    z = 1.05
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = (sx * .8, sy * .5, z)
            k = (sx * 1.3, sy * 1.0, 1.5)
            f = (sx * 1.4, sy * 1.2, 0)
            m.tube(a, k, .11, GUNMETAL, tex=PANEL)
            m.ell(k, (.17, .17, .17), DARK, tex=PANEL)
            m.tube(k, f, .09, DARK, tex=PANEL)
            m.box((f[0], f[1], .06), (.18, .12, .06), BLACK)
    m.box((-.1, 0, z), (1.3, .8, .3), GUNMETAL, tex=PANEL)
    m.box((-.2, 0, z + .32), (1.1, .65, .05), WHITE, tex=PANEL)
    m.box((.9, 0, z + .05), (.15, .5, .12), DARK, tex=PANEL)
    eye(m, T, (1.2, 0, z + .05), .07)
    m.box((-1.0, 0, z + .1), (.1, .4, .18), DARK, tex=PANEL)                 # capacitor bank
    m.cyl((-1.12, 0, z + .1), .1, .06, T["glow"], tex=GLOW, R=ry(math.pi / 2))
    m.layer = "turret"
    t = math.radians(35)
    d = (math.cos(t), 0, math.sin(t))
    p0 = (-.2, 0, z + .5)
    m.cyl(p0, .45, .25, WHITE, tex=PANEL)                                    # turret ring
    m.ell((-.35, 0, z + .5), (.4, .3, .2), DARK, tex=PANEL)                  # breech
    b0 = (p0[0] + d[0] * -.2, 0, p0[2] + d[2] * -.2)
    b1 = (p0[0] + d[0] * 1.4, 0, p0[2] + d[2] * 1.4)
    m.tube(b0, b1, .12, GUN)
    b2 = (p0[0] + d[0] * 1.9, 0, p0[2] + d[2] * 1.9)
    m.tube(b1, b2, .08, GUNMETAL)
    m.tube((p0[0] + d[0] * .3, .15, p0[2] + d[2] * .3 + .1), (p0[0] + d[0] * 1.1, .15, p0[2] + d[2] * 1.1 + .1),
           .03, CABLE)
    m.ell(b2, (.07, .07, .07), T["glow"], tex=GLOW)
    return m


def _drone_into(m, T, c, s=1.0):
    m.ell(c, (.12 * s, .1 * s, .06 * s), WHITE, tex=PANEL)
    m.ell((c[0] + .1 * s, c[1], c[2] - .01), (.035 * s, .035 * s, .035 * s), T["glow"], tex=GLOW)
    m.box((c[0], c[1], c[2] + .06 * s), (.1 * s, .015, .01), GUNMETAL)       # rotor blur bar


def swarm(team):
    """Drone Swarm: a loose cloud of small armed drones, each with a glowing eye."""
    T = TEAMS[team]
    m = Model()
    pts = []
    for i in range(14):
        a = i * 2.399963                         # golden angle: fixed, even-looking scatter
        r = 1.35 * math.sqrt((i + .5) / 14)
        pts.append((r * math.cos(a) * .8, r * math.sin(a), .5 + 1.2 * ((i * 0.618034) % 1.0)))
    for c in pts:
        _drone_into(m, T, c)
    return m


# ---------------------------------------------------------------- squad

def sentries(team, n):
    """Sentry Frames: small humanoid robot frames with pulse rifles, n in a triangle."""
    T = TEAMS[team]
    m = Model()
    spots = {3: [(.6, 0), (-.5, .75), (-.5, -.75)], 2: [(0, .6), (0, -.6)], 1: [(0, 0)]}[n]
    for (ox, oy) in spots:
        for sy in (-.1, .1):
            m.tube((ox, oy + sy, .05), (ox, oy + sy, .45), .045, GUNMETAL, tex=PANEL)
            m.tube((ox, oy + sy, .45), (ox + .02, oy + sy, .78), .05, DARK, tex=PANEL)
            m.box((ox + .04, oy + sy, .04), (.1, .05, .04), BLACK)
        m.box((ox, oy, 1.0), (.11, .18, .24), WHITE, tex=PANEL)
        m.box((ox - .13, oy, 1.02), (.05, .12, .16), DARK, tex=PANEL)
        m.ell((ox + .01, oy, 1.36), (.08, .08, .075), GUNMETAL, tex=PANEL)
        eye(m, T, (ox + .08, oy, 1.37), .04)
        m.tube((ox, oy - .2, 1.12), (ox + .12, oy - .22, .95), .03, GUNMETAL)
        m.tube((ox, oy + .2, 1.12), (ox + .22, oy + .1, 1.0), .03, GUNMETAL)
        m.box((ox + .28, oy - .05, .98), (.22, .03, .04), GUN)               # pulse rifle
        m.ell((ox + .5, oy - .05, .98), (.03, .03, .03), T["glow"], tex=GLOW)
    return m


# ---------------------------------------------------------------- buildings

def corenode(team):
    """Core Node: server block with a big glowing lens and an antenna array."""
    T = TEAMS[team]
    m = Model()
    pad(m, 3.9)
    m.box((-.3, 0, 1.6), (3.0, 3.2, 1.45), GUNMETAL, tex=PANEL)
    m.box((-.3, 0, 3.1), (3.1, 3.3, .1), T["trim"], tex=PANEL)
    for sy in (-2.2, -1.1, 0, 1.1, 2.2):                                      # server racks on the face
        m.box((2.72, sy, 1.5), (.06, .4, 1.1), WHITE, tex=PANEL)
        m.box((2.8, sy, 2.25), (.02, .3, .05), T["glow"], tex=GLOW)
    m.box((-1.0, 0, 4.1), (1.6, 1.8, .9), WHITE, tex=PANEL)                  # upper block
    m.cyl((.7, 0, 4.1), 1.0, .3, BLACK, R=ry(math.pi / 2))                    # lens housing
    m.ell((.8, 0, 4.1), (.35, .8, .8), T["glow"], tex=GLOW)                  # big lens
    for sy in (-2.9, 2.9):
        m.cyl((2.4, sy, 1.6), .3, 2.6, DARK, tex=PANEL)
        m.cyl((2.4, sy, 2.95), .32, .1, T["glow"], tex=GLOW)
    for i, (sx, sy) in enumerate(((-2.0, -1.4), (-2.0, 1.4), (-2.8, 0))):    # antenna array
        h = 6.2 + i * .6
        m.tube((sx, sy, 4.6), (sx, sy, h), .05, BLACK)
        m.box((sx, sy, h - .6), (.02, .4, .02), GUN)
    m.ell((-2.8, 0, 7.4), (.1, .1, .1), T["glow"], tex=GLOW)
    m.tube((2.5, 0, 3.2), (.9, 0, 3.8), .05, CABLE)
    m.tube((-3.2, -2.0, 2.0), (-3.2, -2.0, 0.3), .08, CABLE)
    return m


def genstack(team):
    """Generator Stack: stacked cylinder generators with glowing coils."""
    T = TEAMS[team]
    m = Model()
    pad(m, 1.9)
    z = .15
    for i, (r, h) in enumerate(((1.3, .6), (1.1, .6), (.9, .6))):
        m.cyl((0, 0, z + h / 2), r, h, GUNMETAL if i % 2 == 0 else WHITE, tex=PANEL)
        m.cyl((0, 0, z + h + .06), r + .03, .12, T["glow"], tex=GLOW)         # glowing coil
        z += h + .12
    m.cyl((0, 0, z + .3), .4, .6, DARK, tex=PANEL)
    m.ell((0, 0, z + .7), (.3, .3, .25), T["glow"], tex=GLOW)
    for sy in (-1.5, 1.5):
        m.cyl((.3, sy, .8), .22, 1.3, DARK, tex=PANEL)
        m.tube((.3, sy * .9, 1.4), (0, sy * .4, 2.0), .05, CABLE)
    m.tube((1.5, 0, .3), (1.0, 0, 1.0), .06, CABLE)
    return m


def datapylon(team):
    """Data Pylon: lattice mast with cables and a blinking light."""
    T = TEAMS[team]
    m = Model()
    pad(m, .9)
    for sx in (-.4, .4):
        for sy in (-.4, .4):
            m.tube((sx, sy, .15), (sx * .35, sy * .35, 3.6), .045, GUNMETAL)
    for z, k in ((.7, .85), (1.5, .65), (2.3, .5), (3.1, .38)):               # cross bracing
        for sx in (-1, 1):
            m.tube((sx * .4 * k, -.4 * k, z), (-sx * .4 * k, .4 * k, z + .6), .02, DARK)
        m.box((0, 0, z), (.4 * k, .4 * k, .02), DARK)
    m.cyl((0, 0, 3.8), .25, .4, WHITE, tex=PANEL)
    m.tube((0, 0, 4.0), (0, 0, 4.8), .03, BLACK)
    m.ell((0, 0, 4.0), (.12, .12, .12), T["glow"], tex=GLOW)                  # blinking light
    m.tube((.3, 0, 3.7), (.8, 0, 1.0), .02, CABLE)
    m.box((.8, 0, .4), (.15, .15, .25), DARK, tex=PANEL)
    return m


def buriedrelay(team):
    """Buried Relay: low armoured hatch flush with the ground and a short emitter."""
    T = TEAMS[team]
    m = Model()
    m.box((0, 0, .05), (1.9, 1.9, .05), CONCRETE, tex=PANEL)
    m.box((0, 0, .17), (1.6, 1.6, .08), GUNMETAL, tex=PANEL)
    m.box((0, 0, .26), (1.3, 1.3, .03), DARK, tex=PANEL)
    for sy in (-1, 1):
        m.box((0, sy * .65, .3), (1.1, .04, .02), T["glow"], tex=GLOW)         # hatch seams
    m.box((0, 0, .3), (.04, 1.1, .02), BLACK)
    m.cyl((0, 0, .5), .3, .5, WHITE, tex=PANEL)                               # emitter
    m.cyl((0, 0, .8), .2, .3, GUN, tex=PANEL)
    m.ell((0, 0, 1.0), (.15, .15, .15), T["glow"], tex=GLOW)
    for sx, sy in ((1.3, 1.3), (-1.3, 1.3), (1.3, -1.3), (-1.3, -1.3)):
        m.cyl((sx, sy, .3), .12, .2, DARK, tex=PANEL)
    return m


def foundry(team):
    """Frame Foundry: assembly block with robotic arms and an open bay facing +x."""
    T = TEAMS[team]
    m = Model()
    pad(m, 2.9)
    m.box((-.6, 0, 1.3), (1.9, 2.5, 1.15), GUNMETAL, tex=PANEL)
    m.box((-.6, 0, 2.5), (2.0, 2.6, .08), WHITE, tex=PANEL)
    m.box((1.5, -1.6, 1.3), (.5, .9, 1.15), GUNMETAL, tex=PANEL)              # bay side walls
    m.box((1.5, 1.6, 1.3), (.5, .9, 1.15), GUNMETAL, tex=PANEL)
    m.box((1.5, 0, 2.5), (.5, 2.6, .08), WHITE, tex=PANEL)
    m.box((1.5, 0, .4), (.4, .7, .25), DARK, tex=PANEL)                       # bay floor, open to +x
    m.box((1.0, 0, 1.3), (.06, .7, 1.0), BLACK)                               # bay back wall
    m.box((1.05, 0, 2.2), (.04, .7, .08), T["glow"], tex=GLOW)
    for sy in (-.6, .6):                                                      # robotic arms inside
        m.tube((1.2, sy, 2.3), (1.7, sy * .6, 1.7), .07, GUN)
        m.ell((1.7, sy * .6, 1.7), (.1, .1, .1), DARK, tex=PANEL)
        m.tube((1.7, sy * .6, 1.7), (2.1, sy * .3, 1.0), .05, GUNMETAL)
        m.ell((2.1, sy * .3, .95), (.06, .06, .06), T["glow"], tex=GLOW)
    m.cyl((-1.8, 1.6, 3.1), .3, 1.2, DARK, tex=PANEL)
    m.cyl((-1.8, 1.6, 3.75), .25, .1, T["glow"], tex=GLOW)
    m.tube((-2.4, -2.5, 2.4), (-2.4, -2.5, .3), .06, CABLE)
    m.tube((-.6, 2.55, 2.0), (-.6, 2.55, .3), .05, CABLE)
    return m


def works(team):
    """Walker Works: big hangar with a gantry crane, opening on +x."""
    T = TEAMS[team]
    m = Model()
    pad(m, 3.9)
    m.box((-1.0, 0, 1.9), (2.6, 3.3, 1.75), GUNMETAL, tex=PANEL)
    m.box((-1.0, 0, 3.7), (2.7, 3.4, .12), WHITE, tex=PANEL)
    for sy in (-2.9, 2.9):                                                    # open bay side walls
        m.box((1.5, sy, 1.9), (.9, .4, 1.75), GUNMETAL, tex=PANEL)
    m.box((1.5, 0, 3.7), (.9, 3.4, .12), WHITE, tex=PANEL)
    m.box((1.5, 0, .3), (.9, 2.5, .15), DARK, tex=PANEL)                      # bay floor
    m.box((.9, 0, 1.6), (.06, 2.4, 1.3), BLACK)
    m.box((.95, 0, 2.7), (.04, 2.4, .08), T["glow"], tex=GLOW)
    for sy in (-3.4, 3.4):                                                    # gantry
        m.box((3.3, sy, 2.2), (.15, .15, 2.2), DARK, tex=PANEL)
    m.box((3.3, 0, 4.5), (.2, 3.55, .15), DARK, tex=PANEL)
    m.box((3.3, -1.0, 4.2), (.35, .3, .2), GUN)
    m.tube((3.3, -1.0, 4.0), (3.3, -1.0, 3.0), .03, CABLE)
    m.box((3.3, -1.0, 2.9), (.15, .15, .1), T["trim"], tex=PANEL)
    m.tube((3.3, 1.2, 4.4), (3.3, 1.2, 4.0), .03, CABLE)
    m.cyl((-3.0, 2.8, 4.4), .4, 1.5, DARK, tex=PANEL)
    m.cyl((-3.0, 2.8, 5.2), .34, .1, T["glow"], tex=GLOW)
    m.cyl((-3.0, -2.8, 4.2), .3, 1.0, DARK, tex=PANEL)
    return m


def smelter(team):
    """Smelter: furnace block with a chimney and crystal glow, dock on +x."""
    T = TEAMS[team]
    m = Model()
    pad(m, 2.9)
    m.box((1.5, 0, .25), (1.4, 1.8, .1), DARK, tex=PANEL)                     # dock
    m.box((1.5, 0, .38), (1.0, 1.3, .03), T["trim"], tex=PANEL)
    m.box((-.8, 0, 1.2), (1.7, 2.2, 1.0), GUNMETAL, tex=PANEL)               # furnace block
    m.box((-.8, 0, 2.25), (1.7, 2.2, .06), WHITE, tex=PANEL)
    m.box((.92, 0, 1.0), (.05, .9, .6), CRYS, tex=GLOW)                       # furnace mouth
    m.box((.95, 0, 1.75), (.04, 1.2, .06), T["glow"], tex=GLOW)
    m.cyl((-1.6, .9, 3.6), .5, 2.8, DARK, tex=PANEL)                          # chimney
    m.cyl((-1.6, .9, 5.05), .42, .2, GUN, tex=PANEL)
    m.ell((-1.6, .9, 5.2), (.35, .35, .12), CRYS, tex=GLOW)
    m.cyl((-.3, -1.4, 2.8), .4, 1.2, WHITE, tex=PANEL)
    m.ell((-.3, -1.4, 3.45), (.3, .3, .2), CRYS, tex=GLOW)
    m.box((.4, 1.7, 1.0), (.2, .02, .5), CRYS, tex=GLOW)
    m.tube((-.3, -1.4, 2.3), (.9, -1.0, 1.7), .06, CABLE)
    m.tube((-2.3, 0, 1.5), (-2.3, 1.5, .3), .06, CABLE)
    return m


def hive(team):
    """Drone Hive: honeycomb tower of stacked short cylinders with glowing openings."""
    T = TEAMS[team]
    m = Model()
    pad(m, 2.9)
    m.cyl((0, 0, .45), 2.2, .6, GUNMETAL, tex=PANEL)                          # base
    m.box((2.0, 0, .55), (.5, 1.2, .3), DARK, tex=PANEL)                      # launch apron
    # honeycomb: cell centres on a hex grid, stacked in three layers
    cells = [(0, 0)]
    for k in range(6):
        a = k * math.pi / 3
        cells.append((1.0 * math.cos(a), 1.0 * math.sin(a)))
    z = .75
    for layer in range(3):
        for i, (cx, cy) in enumerate(cells):
            if layer == 2 and i not in (0, 1, 3, 5):
                continue
            col = WHITE if (i + layer) % 2 == 0 else GUNMETAL
            m.cyl((cx, cy, z + .35), .55, .7, col, tex=PANEL)
            if cx > .2 or i == 0:                                              # lit openings face +x
                m.cyl((cx + .5, cy, z + .35), .2, .06, T["glow"], tex=GLOW, R=ry(math.pi / 2))
        z += .7
    m.cyl((0, 0, z + .2), .6, .4, DARK, tex=PANEL)
    m.tube((0, 0, z + .4), (0, 0, z + 1.6), .04, BLACK)
    m.ell((0, 0, z + 1.65), (.1, .1, .1), T["glow"], tex=GLOW)
    m.tube((-1.9, 0, 1.0), (-1.9, 1.5, .2), .06, CABLE)
    return m


UNITS.update({"assembler": assembler, "extractor": extractor, "railgunner": railgunner,
              "arbiter": arbiter, "vector": vector, "swarm": swarm, "architect": architect})
BUILDINGS.update({"corenode": corenode, "genstack": genstack, "datapylon": datapylon,
                  "buriedrelay": buriedrelay, "foundry": foundry, "works": works,
                  "smelter": smelter, "hive": hive})
SQUADS["sentries"] = sentries
