# Status: open items, most important first

1. **Mat: playtest the AI**: is the first wave at 4 min, and are the wave sizes (6, then +2, up to 16), too soon, too late, too big or too small? All guesses.
2. **Mat: playtest the fog of war and veterancy**: veterancy ranks (1x/2x/4x own cost in kills) and bonuses (+20% damage, -10% damage taken per rank), Heroic self-heal (1% hp/s) and the AI pulling hurt ranked units home (below 35% hp) are guesses.
   Fog: are the sight ranges right? The enemy AI now obeys fog too.
   New (all guesses): power areas (station 12 m, pylon 10 m, relay 12 m), chain limit 40 m, pylon $100 / relay $400; day/night 5 min cycle, 40% night, sight x0.6 at night; craters slow legged units to x0.6, wrecks to x0.5.
   Look: the pylon, relay and wreck sprites, the craters, power lines and the night tint (not checked by eye).
3. **Mat: look at and playtest the three factions** (first set built): every new sprite (20 units, 17 buildings) is unseen by eye; all unit and building numbers are guesses (faction cost bands, but builders kept at the drone's $600 and main battle units at the Hover Tank's $800). Questions: should artillery (30 m range, 14 m sight) need spotters as now? Is a gunship ($1500) beating a lone Lancer right? Shaper is now the Builder Drone's name (faction.md); the shared Crystal Harvester is no longer built by anyone.
4. **General on the field, with powers and promotions** (twist 1): the Generals and their four powers are now in faction.md. Needs Mat: how promotion points are earned and spent.
5. **Salvage and stolen tech** (twist 2): wrecks recycled for credits or hauled to a lab to unlock an enemy unit. Stolen tech needs the faction rosters first; recycling does not.
6. **Superweapons**: one per faction, detailed in faction.md ($5000, 6 min charge, 5 s warning).
7. **Rest of each roster and the faction traits**: abilities and upgrades (none built yet), Veyr Phase Shield, Axiom Networked, Resonance Spire broadcast area, anti-air and base defences, heavy units for Veyr and Axiom, the remaining roles (sniper, hero, scout, support, transport, bomber), unique units and buildings. Jets don't rearm at an airfield yet; aircraft just hover like gunships.
8. Hover tank turret turning on its own: the model already tags turret parts as a layer.
9. Animations: walker legs, trooper walk, drone rotors (static poses today).
10. Pathing for big units and crowds: units share tiles and only push apart.
11. Selling, repairing and powering down buildings, only if Mat wants them.
12. Git remote: none is set up, so nothing is pushed yet.
13. Map fairness: crystal scatter and rocks are not mirrored, and in an AI-vs-AI test run team 0 lost. The map may favour the top-right start.
