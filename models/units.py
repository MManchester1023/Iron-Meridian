"""Unit models: one static pose each for now, built facing +x, ground at z = 0.

Every builder takes a team index (0 player, 1 enemy) for trim and glow colours.
Names and looks are first proposals (see design.md); sizes are in metres.
"""
import math
from models.common import Model, ry
from textures import (PANEL, GLOW, HULL, DARK, BLACK, GUN, TEAMS)


def drone(team):
    """Builder Drone: hovering construction disc with four ducted rotors and a fabricator arm."""
    T = TEAMS[team]
    m = Model()
    z = 1.1                                            # hover height
    m.ell((0, 0, z), (.75, .6, .28), HULL, tex=PANEL)
    m.ell((0, 0, z + .2), (.45, .38, .16), T["trim"], tex=PANEL)
    m.ell((0, 0, z - .22), (.22, .22, .1), T["glow"], tex=GLOW)   # lift core
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = (sx * .62, sy * .55, z + .05)
            m.cyl(c, .26, .14, DARK, tex=PANEL)
            m.cyl((c[0], c[1], c[2] + .02), .2, .12, BLACK)
    # fabricator arm reaching forward and down
    m.tube((.55, 0, z - .05), (1.0, 0, z - .4), .06, GUN)
    m.ell((1.02, 0, z - .45), (.09, .09, .09), T["glow"], tex=GLOW)
    return m


def trooper(team):
    """Exo-Trooper: infantry in powered armour with a rail rifle and a lit visor."""
    T = TEAMS[team]
    m = Model()
    for sy in (-.13, .13):                             # legs
        m.tube((0, sy, .05), (0, sy, .5), .09, DARK, tex=PANEL)
        m.tube((0, sy, .5), (.02, sy, .92), .1, HULL, tex=PANEL)
        m.box((.05, sy, .05), (.14, .08, .05), BLACK)
    m.box((0, 0, 1.18), (.16, .23, .28), T["trim"], tex=PANEL)    # torso
    m.box((-.17, 0, 1.2), (.08, .18, .22), DARK, tex=PANEL)       # power pack
    m.cyl((-.2, 0, 1.47), .04, .16, T["glow"], tex=GLOW)          # pack vent
    for sy in (-.3, .3):
        m.ell((0, sy, 1.38), (.12, .12, .1), HULL, tex=PANEL)     # shoulders
    m.ell((.02, 0, 1.6), (.13, .12, .14), HULL, tex=PANEL)        # helmet
    m.box((.12, 0, 1.6), (.03, .09, .035), T["glow"], tex=GLOW)   # visor
    m.tube((.05, -.28, 1.3), (.25, -.18, 1.18), .05, HULL)        # arms to the rifle
    m.tube((.05, .28, 1.3), (.35, .05, 1.2), .05, HULL)
    m.box((.35, -.05, 1.2), (.32, .04, .05), GUN)                 # rail rifle
    m.box((.68, -.05, 1.2), (.06, .025, .025), T["glow"], tex=GLOW)
    return m


def hovertank(team):
    """Hover Tank: wedge hull on a lift skirt, turret with twin plasma barrels."""
    T = TEAMS[team]
    m = Model()
    m.ell((0, 0, .45), (2.1, 1.25, .3), DARK, tex=PANEL)          # lift skirt
    for sx in (-1.2, 0, 1.2):
        m.ell((sx, 0, .22), (.35, .8, .08), T["glow"], tex=GLOW)  # thrusters underneath
    m.box((-.1, 0, .85), (1.7, 1.0, .3), HULL, tex=PANEL)         # hull
    m.box((1.55, 0, .78), (.3, .85, .2), HULL, tex=PANEL, R=ry(math.radians(25)))  # sloped nose
    m.box((-.1, 0, 1.16), (1.4, .7, .04), T["trim"], tex=PANEL)   # deck stripe
    m.layer = "turret"
    m.ell((-.15, 0, 1.38), (.85, .7, .32), T["trim"], tex=PANEL)
    m.box((-.15, 0, 1.38), (.6, .5, .18), HULL, tex=PANEL)
    for sy in (-.2, .2):
        m.tube((.45, sy, 1.4), (2.0, sy, 1.42), .08, GUN)
        m.cyl((2.02, sy, 1.42), .06, .02, T["glow"], tex=GLOW, R=ry(math.pi / 2))
    m.cyl((-.6, .4, 1.75), .025, .5, BLACK)                       # antenna
    return m


def walker(team):
    """Strider Mech: two-legged assault walker with shoulder rail cannons."""
    T = TEAMS[team]
    m = Model()
    for sy in (-.75, .75):
        m.box((.15, sy, .12), (.55, .3, .12), DARK, tex=PANEL)    # feet
        m.tube((.05, sy, .2), (-.3, sy, 1.4), .2, HULL, tex=PANEL)  # shin, raked back
        m.ell((-.3, sy, 1.45), (.3, .28, .28), DARK, tex=PANEL)   # knee
        m.tube((-.3, sy, 1.45), (0, sy * .7, 2.6), .22, HULL, tex=PANEL)  # thigh
    m.box((0, 0, 2.9), (.9, .8, .5), T["trim"], tex=PANEL)        # body
    m.box((.75, 0, 2.95), (.3, .55, .3), HULL, tex=PANEL)         # cockpit
    m.box((1.02, 0, 3.0), (.04, .38, .08), T["glow"], tex=GLOW)   # canopy slit
    m.ell((-.6, 0, 3.0), (.35, .55, .35), DARK, tex=PANEL)        # reactor hump
    m.ell((-.92, 0, 3.0), (.08, .25, .2), T["glow"], tex=GLOW)
    for sy in (-1.0, 1.0):                                        # rail cannons
        m.box((.1, sy, 3.2), (.5, .2, .22), HULL, tex=PANEL)
        m.box((1.1, sy, 3.22), (.7, .07, .07), GUN)
        m.box((1.82, sy, 3.22), (.04, .06, .06), T["glow"], tex=GLOW)
    return m


def harvester(team):
    """Crystal Harvester: hover hauler with a cutting head and a lit cargo tank."""
    T = TEAMS[team]
    m = Model()
    m.ell((0, 0, .4), (2.0, 1.2, .28), DARK, tex=PANEL)
    for sx in (-1.0, 1.0):
        m.ell((sx, 0, .2), (.4, .75, .07), T["glow"], tex=GLOW)
    m.box((-.3, 0, .85), (1.4, 1.0, .35), T["trim"], tex=PANEL)   # chassis
    m.box((1.25, 0, 1.0), (.4, .7, .45), HULL, tex=PANEL)         # cab
    m.box((1.66, 0, 1.15), (.02, .5, .15), T["glow"], tex=GLOW)   # windscreen
    m.cyl((-.5, 0, 1.55), .55, 1.6, HULL, tex=PANEL, R=ry(math.pi / 2))  # cargo tank, lengthwise
    m.box((-.5, 0, 1.55), (.6, .82, .12), (90, 230, 200), tex=GLOW)  # crystal sight band
    m.tube((1.6, 0, .75), (2.3, 0, .35), .14, GUN)                # cutting arm
    m.cone((2.35, 0, .32), .28, .4, HULL, R=ry(math.pi / 2))
    return m


UNITS = {"drone": drone, "trooper": trooper, "hovertank": hovertank, "walker": walker,
         "harvester": harvester}

# Faction units (models/union.py, veyr.py, axiom.py) join the shared registry.
from models import union, veyr, axiom  # noqa: E402
for _f in (union, veyr, axiom):
    UNITS.update(_f.UNITS)
# Squads: name -> (fn(team, n), largest size); one sheet row per size, largest first.
SQUADS = {"sentries": (axiom.SQUADS["sentries"], 3)}
SQUADS.update(getattr(union, "SQUADS", {}))
