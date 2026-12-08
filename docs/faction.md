# Factions

Mat's direction (2026-12-07): faction 1 is built from Mat's roster in `units.md` and is all firepower, horsepower and
explosions. Faction 2 might be alien. Faction 3 is a rogue-AI robot army (Mat, 2026-12-07). Most units should have a matching unit in the other two
factions, with a few unique to each, so the sides are roughly equal but play differently. The USA-style faction has
the best vehicles and the alien faction has the best aircraft. Commander abilities are unique to each faction.

**Decided (Mat, 2026-12-07):** the faction names (Union, Veyr, Axiom) and the unit names stay as written. The first
roles to build are listed under "Build order" below. Union drops the units.md Stealth Fighter but keeps
helicopters and jets. Buildings follow the same rule as units: mirrored core buildings plus a few unique ones per faction.
Abilities, numbers and the building names are still proposals. Costs are rough bands to keep the factions equal, not
tuned numbers.

## Build order (Mat accepted)
First version, for each faction: Builder, Harvester, basic infantry, anti-tank / anti-air infantry, main battle
unit, artillery, gunship and fighter (Axiom has no fighter: its Lattice Tower or Railgunner covers that role). Then
the rest of each roster.

---

## Balance rules
1. **Mirrored core.** Every faction has a unit for each *core role* (table below). Units in the same role sit in the
   same cost band and should trade roughly evenly with each other.
2. **One strength.** Each faction gets better value in one area: Union in vehicles, Veyr in aircraft, Axiom in
   infantry and holding ground. That means more options there and roughly 10-15% more value for the cost, not a
   unit that can't be beaten.
3. **One gap, with a workaround.** Each faction is weak somewhere but never helpless:
   - Union: few aircraft and slow ones. It answers with strong anti-air vehicles.
   - Veyr: fragile ground units. It answers with aircraft and shields.
   - Axiom: no fighters or bombers. It answers with the best anti-air infantry and towers, and flying drone swarms.
4. **Unique units:** three per faction, the units that give a faction its character.
5. **Unique commander:** each faction's General (twist 1) is its own unit with its own four powers. *Built (2026-12-07):* the three Generals and all powers but Network Surge, numbers in data/powers.json. Promotions (Mat): the first power starts unlocked, each power use earns a point, points unlock the other three.
6. **The twists play out differently per faction:** power grid, day and night, salvage and terrain scars (see the
   faction sections).

## Core roles side by side
| Role | Cost band | **Union** (faction 1) | **Veyr** (faction 2, alien) | **Axiom** (faction 3, rogue AI) |
|---|---|---|---|---|
| Builder | $1000 | Builder Rig (tracked) | Shaper (floating) | Assembler (spider bot) |
| Harvester | $1000 | Crystal Hauler (tracked truck) | Siphon (mines from range with a beam) | Extractor (walking drill) |
| Basic infantry | $200-250 | Exo-Trooper | Thrall | Sentry Frames (squad of 3) |
| Anti-tank / anti-air infantry | $300 | Lancer | Arc Warden | Railgunner |
| Sniper or scout infantry | $600 | Marksman | Seer | Watcher |
| Hero | $1500, 1 at a time | "Breaker" commando | Herald | Prototype Zero |
| Fast scout vehicle | $700 | Strike Rover | Skimmer | Skitter (fast spider) |
| Support / healer | $600 | Medevac Crawler | Mender orb | Repair Spider |
| Main battle unit | $900 | Bulldog tank | Hover Tank | Arbiter walker tank |
| Heavy unit | $1400 | Strider Mech | Prism Walker | Titan Frame |
| Artillery | $1200 | Hammerfall rocket launcher | Lance Spire (mobile, sets up to fire) | Vector Battery (sets up to fire) |
| Transport | $1200 | Hauler dropship | Warp Skiff | Carrier Crawler |
| Gunship | $1500 | Hornet gunship | Shard gunship | Drone Swarm (a flying cloud of drones) |
| Fighter | $1400 | Falcon jet | Wisp interceptor | none (the gap) |
| Bomber | $2500 | Lancet hypersonic bomber | Harbinger | none (the gap) |
| Anti-air defence | $600-900 | Flak tower | Pylon of Silence | Lattice Tower (the best of the three) |
| Superweapon | $5000 | Firestorm Silo | Singularity Projector | System Override |

Units this game has already built become Union and Veyr units: the Exo-Trooper and the Strider Mech go to Union, and
the Hover Tank and the Builder Drone (as the Shaper) go to Veyr. The Crystal Harvester stays a shared stand-in until
each faction has its own harvester.

---

## 1. Union: "firepower, horsepower and explosions" (from `units.md`)
**Look:** heavy plate, treads, exhaust stacks, big barrels, hazard stripes. Olive and steel, with team-coloured trim.
**Plays:** a strong push with tanks, artillery behind the tanks, and plenty of explosions. It's the slowest faction,
and the most forgiving to play.
**Strength: vehicles.** All Union vehicles can be given armour and drone upgrades (Composite Armour, Scout Drone,
Battle Drone from `units.md`), and the unique units below are all vehicles.

**Full roster** (abilities and upgrades from `units.md` where it has them, renamed for the future):

| Role | units.md unit | Union unit | What it does | Ability | Upgrade |
|---|---|---|---|---|---|
| Builder | Construction Dozer | Builder Rig | Tracked builder, built at the HQ; builds and repairs | Clear Scars: flattens craters and wrecks in an area (was Clear Mines) | |
| Harvester | (Chinook role) | Crystal Hauler | Tracked crystal truck, the toughest harvester of the three | | Reinforced Hopper: +25% load |
| Basic infantry | Ranger | Exo-Trooper | Already built: rail rifle, anti-infantry, good at clearing garrisons | Flashbang: stuns infantry in a small area | Advanced Training |
| Anti-tank / anti-air infantry | Missile Defender | Lancer | Slow; missiles against vehicles and aircraft | Laser Lock: 3 s lock-on, then extra accuracy (units.md) | Advanced Training |
| Drone infantry (Union only) | (none) | FPV Team | Two soldiers with medium-range rifles; one flies FPV drones (Mat, 2026-12-07; built, the AI uses it too) | FPV Strike: launches a kamikaze FPV drone at a target up to 35 m away, ground or air; 30 s recharge | |
| Sniper or scout infantry | Pathfinder | Marksman | Long-range sniper rifle, stealthed while standing still | | Advanced Training |
| Hero | Colonel Burton | "Breaker" commando | Fast, stealthy, one at a time | Knife Attack, Timed Charge, Remote Charge, Detonate (units.md) | Advanced Training |
| Fast scout vehicle | Humvee | Strike Rover | Fast, 5 seats, passengers fire out | Evacuate | TOW Missiles (adds anti-air), Scout / Battle Drone |
| Support / healer | Ambulance | Medevac Crawler | Heals infantry; its repair kit restarts vehicles shut down by EMP (the Axiom counter) | Clean Area: clears EMP and plague effects | Scout / Battle Drone |
| Main battle unit | Crusader | Bulldog tank | Fast for its weight, 120 mm cannon | | Composite Armour, Scout / Battle Drone |
| Heavy unit | Paladin | Bastion tank | Heavy cannon plus a laser that shoots down missiles and plasma bolts | | Composite Armour, Scout / Battle Drone |
| Heavy unit (walker) | (none) | Strider Mech | Already built: two-legged rail walker that climbs wrecks | | Composite Armour |
| Artillery | Tomahawk | Hammerfall launcher | Long-range rockets, weak up close | | Scout / Battle Drone, Advanced Training |
| Transport | Chinook | Hauler dropship | 8 seats (vehicles take 3); can also carry crystals | Evacuate, Combat Drop (units.md) | |
| Gunship | Comanche | Hornet gunship | Nose cannon against infantry; reloads in the air | Fire Rockets (after the upgrade, 1 min cooldown) | Rocket Pods, Advanced Training |
| Fighter | Raptor | Falcon jet | Fast missiles against air and ground, light armour | | Laser-Guided Missiles (+25% damage) |
| Bomber | Aurora | Lancet bomber | Can't be hit on the way in; slow and exposed on the way out | | Advanced Training |
| Anti-air defence | (none) | Flak Tower | Flak cannon, strong against aircraft | | |
| Base defence | (none) | Bunker | Infantry garrison; up to 4 troopers fire out | | |
| Vehicle add-ons | Scout / Battle Drone | Scout / Battle Drone | Scout Drone sees stealthed units; Battle Drone shoots infantry and repairs its host | | Drone Armour |

The units.md Stealth Fighter is dropped: stealth aircraft go to Veyr, so that aircraft stay Veyr's strength. Union's
air force (Mat): helicopters (Hornet gunship, Hauler dropship) and jets (Falcon fighter, Lancet bomber).

**Faction upgrades** (researched at the Union tech building, the units.md Strategy Center):
- **Composite Armour:** +25% hull for the vehicles marked above.
- **Advanced Training:** units gain veterancy twice as fast (units.md).
- **Laser-Guided Missiles:** +25% damage for the Falcon (units.md).
- **Drone Armour:** tougher Scout and Battle Drones (units.md Scout Armour).
- **Floodlights:** vehicle headlights and floodlight towers (see the night twist below).

**Unique units (vehicles):**
- **Juggernaut:** a super-heavy tank with twin cannons and a machine-gun turret. It crushes wrecks and infantry. Only one
  at a time unless the General is promoted.
- **Recovery Rig:** a salvage truck that tows wrecks to a Scrapyard for credits (twist 2). It can also tow a damaged
  friendly vehicle home.
- **Inferno Crawler:** a flamethrower and incendiary mortar vehicle that clears infantry and burrowed units. It leaves
  burning ground for a while.

**Twists:**
- *Power grid:* cables and pylons, as built today. Pylons are cheap and tough, and relays have extra armour.
- *Night:* a Floodlight Tower upgrade, and vehicle headlights that keep 80% of sight at night. They also show your
  position to the enemy.
- *Salvage:* the Recovery Rig and Scrapyard turn wrecks into credits; reverse-engineering enemy tech is done at the
  Scrapyard.
- *Terrain:* treads cross craters at full speed; Builder Rigs flatten scars.

**General: Field Marshal in a Command Crawler** (a slow armoured command vehicle with a radar mast)
- *Artillery Barrage:* shells over a wide area, a few seconds after you call it.
- *Carpet Bomb:* a line of bombs along a path you draw.
- *Armour Drop:* two Bulldog tanks parachute in near the Marshal.
- *Fuel-Air Bomb:* one huge blast; it also flattens wrecks and leaves a big crater.

**Superweapon: Firestorm Silo** (an armoured launch silo with a sliding roof). Details proposed:
- **Cost and timer:** $5000, then a 6-minute charge, the same as the other two factions. Both players see the
  countdown once it's built.
- **Effect:** a missile flies in and splits into twelve warheads over a 25 m circle. Each warhead hits hard where it
  lands; together they flatten most buildings and wreck any army caught in the circle.
- **Leaves scars:** every warhead leaves a crater, and the ground burns for 20 s, hurting anything that walks through.
- **Counterplay:** the warheads land in a spread, so units that scatter lose less. A Bastion tank's point-defence laser
  can shoot down one warhead in its range.
- **Warning:** a red target marker shows for 5 s before impact.

---

## 2. Veyr: alien hover and air (proposal)
**Look:** smooth shells, floating parts with no visible joints, glowing seams. Pale bone and teal, with team-coloured
light. Shapes are ellipsoids and cones (easy to build in our model code).
**Plays:** fast and fragile. It hits from the air, shields absorb the first damage, and units warp around the map.
It's the hardest of the three to play well.
**Strength: aircraft.** The cheapest, fastest and most varied aircraft of the three factions, plus stealth.
**Gap:** ground units are lighter than the other factions'. Every Veyr unit has a **Phase Shield** that soaks the first
damage and recharges out of combat, but has less hull behind it.

**Full roster** (the units.md style: each unit with its ability and upgrades):

| Role | Veyr unit | What it does | Ability | Upgrade |
|---|---|---|---|---|
| Builder | Shaper | Floating builder (the Builder Drone already built). Buildings *grow* from a seed of light | Restore: slowly heals Veyr buildings and units | |
| Harvester | Siphon | Mines with a beam from 10 m away, so it never drives into the field | Overdraw: mines twice as fast for 20 s, then stalls for 20 s | Wider Beam: mines two crystals at once |
| Basic infantry | Thrall | Cloned soldier with a plasma rifle | Blink: short teleport, 30 s cooldown | Shield Weave: +50% shield |
| Anti-tank / anti-air infantry | Arc Warden | A lightning arc that jumps to two more targets, air or ground | Static Field: plants a field that slows vehicles inside it | Chain Amplifier: arc jumps to four targets |
| Sniper or scout infantry | Seer | Long sight, sees cloaked units, invisible at night (and by day while standing still) | Far Sight: reveals an area anywhere on the map for 8 s | |
| Hero | Herald | Psionic fighter; one at a time | Dominate: takes control of one enemy unit for 20 s; Psi Storm: damage over time in an area | |
| Fast scout vehicle | Skimmer | Fast hover bike with a twin needle gun, against infantry | Afterburn: double speed for 5 s | Phase Cloak: invisible while not firing |
| Support / healer | Mender Orb | A floating orb that recharges shields and heals infantry and vehicles nearby | Shield Burst: refills all nearby shields at once | |
| Main battle unit | Hover Tank | Already built: twin plasma, ignores craters | Phase Dash: short teleport forward | Shield Weave |
| Heavy unit | Prism Walker | Tall tripod with a beam that grows stronger the longer it holds one target | Focus: locks the beam on, can't move | Refracting Prism: the beam splits to a second target |
| Artillery | Lance Spire | Drops its legs and fires a long-range beam that pierces through a line of targets | Deploy / Undeploy | Extended Lens: +30% range |
| Transport | Warp Skiff | Carries 8 infantry or 2 vehicles. Warps short distances instead of flying | Mass Warp: warps its passengers to any spot a Seer can see | |
| Gunship | Shard | Crystal-plated gunship with plasma bolts that hit ground and air | Shard Rain: a burst of crystal shrapnel on an area | Crystal Plating: +25% hull |
| Fighter | Wisp | Cheapest, fastest fighter of the three factions; light plasma, air and ground | Swarm: Wisps near each other fire faster | Shield Weave |
| Bomber | Harbinger | Heavy bomber that drops a gravity bomb, which crushes and slows everything in the blast | Gravity Bomb | |
| Anti-air defence | Pylon of Silence | Tower with a long-range anti-air beam; also cloaks nearby buildings at night | | |
| Base defence | Warden Spire | Ground defence tower with an arc beam (the Arc Warden's weapon, bigger) | | |

**Faction upgrades** (researched at the Veyr tech building, like the units.md Strategy Center):
- **Shield Weave:** +50% Phase Shield on the units marked above.
- **Harmonic Engines:** +15% speed for all hover and air units.
- **Psionic Link:** Seers share their sight with all Veyr aircraft in range, which then see cloaked units too.
- **Advanced Training:** as in units.md; units gain veterancy twice as fast.

**Unique units (aircraft):**
- **Ark:** a huge flying carrier that launches and rebuilds Wisp interceptors. It's slow, and the strongest thing in
  the sky.
- **Veil Ship:** a flying stealth field. Nearby friendly units are invisible while they don't fire.
- **Wraith:** a stealth striker (the units.md Stealth Fighter idea) that is invisible until it attacks.

**Twists:**
- *Power grid:* broadcast power. Resonance Spires have twice the area of a pylon but are fragile and expensive; there
  are no cables to cut.
- *Night:* the strongest at night. Seers and the Veil Ship cloak, and Veyr sight drops only to 80%.
- *Salvage:* can't recycle wrecks (they're too alien). Instead, a Veyr aircraft can lift an enemy wreck away to study
  its tech.
- *Terrain:* almost everything hovers or flies, so craters don't matter; wrecks still block hover units.

**General: Overseer aboard a Command Disc** (a floating command ship that can fly)
- *Phase Shift:* units in an area become untouchable for 5 seconds, and can't fire either.
- *Gravity Well:* pulls enemy units into a point and slows them; aircraft caught in it crash.
- *Recall:* warps a group of units back to the Overseer.
- *Ion Lance:* a beam from orbit that you steer across the ground for a few seconds.

**Superweapon: Singularity Projector** (a tall ring floating over a dark core). Details proposed:
- **Cost and timer:** $5000, then a 6-minute charge, the same as the other two factions. Both players see the
  countdown once it's built.
- **Effect:** opens a small black hole at the target point for 10 s. Everything within 20 m is pulled toward the
  centre: units slide in, aircraft are dragged down. Anything that reaches the core is destroyed. Buildings don't move
  but take heavy damage, the most near the centre.
- **Leaves no trace:** wrecks and craters in the area are swallowed, and the ground comes back clean.
- **Counterplay:** fast units can drive out of the pull at its edge; Union's Fuel-Air Bomb or Axiom's EMP Storm can't
  stop it, but spreading out limits the losses. Warning: a ring of light marks the target for 5 s before it opens.
- **Twist:** at night (twist 4) the pull radius is 25% larger, because the Veyr are strongest at night.

---

## 3. Axiom: a rogue AI and its robot army
A war machine that woke up and kept building. It isn't a second alien race or another human army, so all three
factions feel far apart.

**Look:** bare metal frames, exposed cables and pistons, spider legs, single glowing camera eyes. Gunmetal and white,
with team-coloured light. Spider legs and frames are built from cylinders and boxes.
**Plays:** methodical and hard to dislodge. It fights inside its own network, pushes that network forward, and
turns enemy wrecks into its own units.
**Strength: infantry and holding ground.** Sentry Frame squads are cheap and tough, Lattice Towers are the best static
defence, and one faction-wide trait (Mat: Networked only; Backups dropped as too strong):
- **Networked:** units inside Axiom's own power grid area share targeting, with +15% range and fire rate. Outside it
  they fight at normal strength.

**Gap:** no fighters or bombers, and all its vehicles walk, so it's slower than Union tanks. Its anti-air is
Railgunners, Lattice Towers and Drone Swarms.

**Full roster:**

| Role | Axiom unit | What it does | Ability | Upgrade |
|---|---|---|---|---|
| Builder | Assembler | Spider bot; builds, and repairs other Axiom units and buildings | Scrap Collect: takes a few credits from a wreck | |
| Harvester | Extractor | Walking drill; slow but climbs wrecks, so its route is never blocked | Anchor: plants itself and mines faster, can't move | Twin Drill: mines faster |
| Basic infantry | Sentry Frames | Squad of 3 robot soldiers with pulse rifles; a squad that ranks up adds a fourth | Brace: no movement, +30% armour | Hardened Frames: +20% hull |
| Anti-tank / anti-air infantry | Railgunner | Heavy rail cannon against vehicles and aircraft; the best anti-air infantry of the three | Overcharge: one shot at double damage, then a long reload | Hardened Frames |
| Sniper or scout infantry | Watcher | Long sight | Sensor Node: plants a hidden node that sees through fog (3 at a time) | |
| Hero | Prototype Zero | Fast combat frame with a blade and a rail pistol, one at a time | Overload: takes control of one enemy vehicle for 20 s; Reboot: full repair once per minute | |
| Fast scout vehicle | Skitter | Fast spider with a twin pulse gun, against infantry | Leap: jumps over a wall or a line of units | |
| Support / healer | Repair Spider | Repairs robots and vehicles nearby (Axiom has no living infantry) | Patch: repairs one unit instantly | |
| Main battle unit | Arbiter | Four-legged walker tank, climbs wrecks | Lock Legs: +20% range, can't move | Reactive Plating: +25% hull |
| Heavy unit | Titan Frame | Big two-armed walker with a heavy rail cannon and a flak arm | | Reactive Plating |
| Artillery | Vector Battery | Sets up to fire guided shells that adjust for moving targets | Deploy / Undeploy | Targeting Uplink: +30% range while Networked |
| Transport | Carrier Crawler | Six-legged carrier, 8 seats; climbs wrecks | Unload | Reactive Plating |
| Gunship | Drone Swarm | A flying cloud of small drones; spread out, so splash damage hurts it most | Swarm Split: splits into two smaller swarms | Drone Plating |
| Fighter | none (the gap) | | | |
| Bomber | none (the gap) | | | |
| Anti-air defence | Lattice Tower | Rail anti-air tower; the strongest of the three, longest range inside the grid | | |
| Base defence | Sentinel Turret | Pulse turret that unfolds from the ground; hidden until it fires | | |

**Faction upgrades** (researched at the Axiom tech building):
- **Hardened Frames:** +20% hull for infantry.
- **Reactive Plating:** +25% hull for walkers.
- **Mesh Protocol:** the Networked bonus reaches 50% further past the grid's edge.
- **Advanced Training:** units gain veterancy twice as fast.

**Unique units:**
- **Node Walker:** a walking relay that carries the power grid and the Networked bonus with the army. It's slow and
  fragile, and an obvious target. (Replaces the Recompiler; Mat accepted.)
- **Assimilator:** takes an enemy wreck (twist 2) and rebuilds it as an Axiom copy of that unit. That makes Axiom the
  stolen-tech faction.
- **Mimic:** scans an enemy unit, then takes that unit's weapon and armour until it scans another.

**Twists:**
- *Power grid:* a data grid. Pylons carry power *and* the Networked bonus, so cutting a relay hurts Axiom twice. Relays
  can be hidden underground; they're cheaper to rebuild, but fragile.
- *Night:* thermal optics, so Axiom has no night penalty at all. In exchange, none of its units can cloak, ever.
- *Salvage:* the Assimilator turns wrecks into units; any Axiom unit can collect scrap from a wreck for a small amount
  of credits.
- *Terrain:* every Axiom vehicle walks, so wrecks never block them; craters slow them like any legged unit.

**General: the Core, inside an Architect** (a large, slow spider that carries the AI's main processor)
- *Override:* takes permanent control of one enemy vehicle near the Architect.
- *EMP Storm:* enemy vehicles and buildings in an area shut down for 10 s. Infantry is not affected.
- *Drone Deployment:* a free Drone Swarm launches from the Architect and lasts 60 s.
- *Network Surge:* for 15 s the Networked bonus doubles, and it reaches every Axiom unit on the map, in the grid or not.
  (Replaces Restore Point; Mat accepted.)

**Superweapon: System Override** (a tall antenna array on a server block). Details proposed:
- **Cost and timer:** $5000, then a 6-minute charge, the same as the other two factions. Both players see the
  countdown once it's built.
- **Effect:** a pulse over a 30 m circle. For 20 s every enemy unit and building inside shuts down: no power, no
  firing, no moving. It does no damage itself; Axiom has 20 s to destroy what it can.
- **Leaves no scars:** nothing is destroyed by the pulse, so it leaves no craters or wrecks of its own.
- **Counterplay:** units outside the circle can still fight; Union's Medevac Crawler can restart vehicles early.
  Veyr's Phase Shift makes units untouchable but leaves them shut down.
- **Warning:** the target area flickers for 5 s before the pulse.

---

## Buildings (proposal; Mat: same core-plus-unique rule as units)
Every faction has a building for each core role, with its own look and name. The buildings the game has already built
become Union's.

| Role | **Union** | **Veyr** | **Axiom** |
|---|---|---|---|
| HQ (builds the builder) | Command Nexus (built) | Conclave | Core Node |
| Power station | Fusion Reactor (built) | Resonance Core | Generator Stack |
| Grid link | Power Pylon (built) | Resonance Spire (broadcast: twice the area, fragile) | Data Pylon (also carries Networked) |
| Grid booster | Power Relay (built) | Great Spire | Buried Relay (hidden, fragile) |
| Infantry | Trooper Bay (built) | Cloning Vat | Frame Foundry |
| Vehicles | Fabricator (built) | Shaping Forge | Walker Works |
| Crystal refinery | Crystal Refinery (built) | Siphon Well | Smelter |
| Aircraft | Helipad | Sky Nest | Drone Hive (gunship swarms only) |
| Tech and upgrades | War Room (the units.md Strategy Center) | Sanctum | Compute Cluster |
| Base defence | Bunker | Warden Spire | Sentinel Turret |
| Anti-air defence | Flak Tower | Pylon of Silence | Lattice Tower |
| Superweapon | Firestorm Silo | Singularity Projector | System Override |

**Unique buildings:**
- **Union:**
  - *Scrapyard:* the Recovery Rig brings wrecks here for credits, and enemy tech is reverse-engineered here.
  - *Floodlight Tower:* lights up a wide area at night, for both sides.
- **Veyr:**
  - *Warp Gate:* units step into one gate and out of any other Veyr gate.
  - *Psionic Beacon:* at night, shows a wide area around it as if it were day.
- **Axiom:**
  - *Uplink Mast:* doubles the Networked area around it but gives no power.
  - *Recycler Plant:* scrap collected from wrecks by any Axiom unit is worth twice as much once a Recycler Plant
    exists.
