# Future C&C (working title) - design draft

A Generals-style RTS, skirmish only for now, (base building, builder units, power, one resource, combined arms)
set in the future. **Everything here is a first proposal for Mat to accept, change or throw out.**

## Stack (copied from HumanZ, not yet confirmed for this project)
- `build.py` (Python, numpy, Pillow) builds models from boxes, cylinders, ellipsoids and cones and runs `rt.c`.
- `rt.c` (gcc) ray traces them into 32-direction sprite sheets (buildings: 1 direction).
  Added here: PANEL (hull plates) and GLOW (unlit lights) textures, and an optional `ndir` argument.
- Game: plain JavaScript on a 2D canvas, built into one file, `out/index.html`, with no external requests.
- Starting values: 16 px per metre (HumanZ uses 24), camera 35 degrees down, tiles of 2 m, a map of 80 x 80 tiles.

## What the groundwork has
| Generals idea | Future twist in this build |
|---|---|
| Dozer builds bases | **Builder Drone**: a hovering construction disc |
| Supply docks and trucks | **Energy crystals** mined by a hovering **Crystal Harvester**, unloaded at a **Crystal Refinery** (which comes with one free harvester) |
| Power plant | **Fusion Reactor** (+10 power). Low power halves production speed |
| Command Center | **Command Nexus** (builds drones) |
| Barracks / Ranger | **Trooper Bay** / **Exo-Trooper** (powered armour, rail rifle) |
| War Factory / tanks | **Fabricator** / **Hover Tank** (twin plasma), **Strider Mech** (two-legged rail walker) |

Tech chain: Nexus → Reactor → Trooper Bay and Refinery → Fabricator.
Weapons: rail hits instantly and draws a beam; plasma fires a travelling bolt.

## Factions: proposal only, nothing built
Generals has three asymmetric sides. Three possible future versions:
1. **Coalition**: clean high tech, drones, shields, orbital strikes (the current blue models fit here).
2. **Dominion**: heavy mechs, plasma, mass armour, propaganda towers turned into "neural relays".
3. **Swarm**: nanite scavengers. Buildings grow, units self-repair and burrow, cheap and numerous.

## Decisions (Mat, 2026-12-07)
| Topic | Decision |
|---|---|
| Factions | Three. Names still open; the three themes above are still proposals |
| General's powers / promotions, veterancy, superweapons | Yes, all three |
| Fog of war | Yes |
| Enemy AI | Yes, one that builds, harvests and attacks |
| Modes | Skirmish only for now (no campaign) |
| Sprite scale | 16 px per metre is fine for now |

## Reference
- `units.md` (Mat): the USA-style roster (units, abilities, upgrades) to give future twists to. Read it before designing faction rosters.

## Still open
- Faction names, and whether the three themes above are the right ones.
