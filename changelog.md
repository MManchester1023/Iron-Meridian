# Changelog

- 2026-12-07 v0.1 groundwork: render pipeline copied from HumanZ (rt.c + PANEL/GLOW textures + ndir arg, atlas.py, model base);
  5 units and 5 buildings in two team colours plus crystals; playable skirmish with selection, A* pathing, drone construction,
  power, production queues, harvesting, rail/plasma combat, minimap and win/lose; sim tests (tests/sim.test.js); design.md draft.
- 2026-12-07 Decisions logged: three factions (names open); powers, veterancy and superweapons yes; fog of war and enemy AI yes; skirmish only; 16 px/m kept. STATUS re-ranked.
- 2026-12-07 ✔ Enemy AI (game/ai.js, data/ai.json): keeps a drone, follows a build order with power checks, places buildings with gaps (refineries near crystals), trains harvesters, troopers and vehicles while saving for buildings, defends its base, and sends growing attack waves from 4 min. Sim gains an attack-move order. The skirmish start is now symmetric (enemy: HQ + drone + 2 troopers). Atlas loads with onload (decode() could stall). Tests: tests/ai.test.js (9 tests, by a helper).
- 2026-12-07 ✔ Fog of war (game/fog.js): per-team unexplored / explored / visible tiles from unit and building sight. Enemy units are hidden outside vision; enemy buildings stay as remembered ghosts that can still be clicked to attack; fog on the minimap too. The AI is not limited by fog yet. Tests: tests/fog.test.js (by a helper). units.md committed as Mat's edit.
- 2026-12-07 ✔ Enemy AI obeys fog: it defends only against enemies it can see, attacks buildings it has seen (live or remembered), and otherwise sends waves to the enemy start spot, then to unexplored ground. Refinery spots use only crystals it has seen. Tests: tests/aifog.test.js.
