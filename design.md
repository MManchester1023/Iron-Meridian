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
| Twists on the Generals formula (2026-12-07) | Yes, all five below. Details are proposals |

## The five twists (accepted 2026-12-07; the details are proposals)
1. **The General is on the field.** The commander is one unit (a command walker or dropship). Powers work only within its
   range, and it earns promotion points from what happens near it. If it dies, powers lock until a new one is built.
   *Open:* what the unit is per faction, power range, rebuild cost and time, whether the AI gets one.
2. **Salvage and stolen tech.** Dead units and buildings leave wrecks. Drones recycle them for credits, or haul one to a
   lab to unlock that enemy unit type. *Open:* the share of cost recycled, how long wrecks last, which units can be stolen.
3. **Power runs through a grid.** Reactors power buildings in range, chained by relay pylons; cut a relay and that part
   of the base goes dark. The factions could differ (wired, broadcast, grown). *Built:* an unpowered building stops entirely
   (Mat). Stations (HQ, reactor) also power their own area; chains past `grid.maxChain` need a relay (restarts
   the count) or another station. *Open:* faction differences.
4. **A fast-spinning planet.** A day/night cycle every few minutes: sight drops at night, cloaked or burrowing units
   get stronger, solar power fades. *Open:* cycle length, night sight multiplier, who uses solar power.
5. **The ground keeps scars.** Plasma leaves craters that slow units; walkers can climb wreck piles that hover tanks
   cannot cross. *Open:* crater size and slow, whether craters fade, how this joins up with salvage wrecks.

## Reference
- `faction.md`: the three factions (draft): balance rules, the core roles side by side, unique units, Generals and superweapons.
- `units.md` (Mat): the USA-style roster (units, abilities, upgrades) to give future twists to. Read it before designing faction rosters.

## Still open
- Faction names, and whether the three themes above are the right ones.
