# Status: open items, most important first

1. **Mat: playtest the General and its powers; decide promotions** (twist 1, first part built): each faction's General is built at its HQ ($1500, one at a time) and its powers work only within 40 m of it, each on its own recharge. Built: Union Artillery Barrage, Carpet Bomb, Armour Drop, Fuel-Air Bomb; Veyr Phase Shift, Gravity Well, Recall, Ion Lance (two clicks for a start and end instead of steering); Axiom Override, EMP Storm, Drone Deployment.
   Needs Mat: how promotion points are earned and spent (all powers are open from the start until then); Network Surge waits for Axiom's Networked trait (#4); does the AI get a General (it doesn't build one now)? Every number in data/powers.json is a guess; the three General sprites are unseen by eye.
2. **Salvage and stolen tech** (twist 2): wrecks recycled for credits or hauled to a lab to unlock an enemy unit. Stolen tech needs the faction rosters first; recycling does not.
3. **Superweapons**: one per faction, detailed in faction.md ($5000, 6 min charge, 5 s warning).
4. **Rest of each roster and the faction traits**: abilities and upgrades (none built yet), Veyr Phase Shield, Axiom Networked, Resonance Spire broadcast area, anti-air and base defences, heavy units for Veyr and Axiom, the remaining roles (sniper, hero, scout, support, transport, bomber), unique units and buildings. Jets don't rearm at an airfield yet; aircraft just hover like gunships.
5. Hover tank turret turning on its own: the model already tags turret parts as a layer.
6. Animations: walker legs, trooper walk, drone rotors (static poses today).
7. Pathing for big units and crowds: units share tiles and only push apart.
8. Selling, repairing and powering down buildings, only if Mat wants them.
9. Map fairness: crystal scatter and rocks are not mirrored, and in an AI-vs-AI test run team 0 lost. The map may favour the top-right start.
