# RIFT RIOT

[Play now](https://rift-riot.joshapps.workers.dev/) · Bend reality. Break everything.

A 2D multiplayer arena shooter for the browser. Jetpack pilots fight over destructible terrain against friends or bots, in modes from free-for-all to team sieges and a public 4v4 hunt. It plays on desktop and on landscape touch screens, installs as an app, and solo practice works offline. No login.

![Pilot lobby, flight, tactical map and touch play](docs/crown.webp)

[Pilot close-ups](docs/pilots.webp) · In-engine helmet designs and expressions during combat.

[Combat preview](docs/combat.webp) · All six blasters, ability effects and staged in-engine detonations.

[Rift Rush and Pilot Career screenshots](docs/rush.webp) · [Explore the regions](docs/depth.webp) · [Explore Eclipse Station](docs/eclipse.webp)

Release history is in [CHANGELOG.md](CHANGELOG.md).

## Playing

### Lobby

Use Quick Play for the public room, Host room or Join for private matches, or choose map, mode, AI and modifiers under Solo match. Pick a pilot and power, create a room, copy the invite, then start. Choose one gadget in addition to your power and weapons, and a companion beside the gadget selector.

**Playing alone?** Tap Play vs bots. Choose 0–7 opponents on Easy, Normal or Brutal. Zero keeps free practice. Private hosts can add bots up to eight total pilots. Bots use the same controls, damage, terrain, ammo and fuel rules as players. All solo modes run locally.

Select Quick Play to join one shared public Total Mayhem room. It starts with two connected pilots, allows mid-round joins up to 15 seats, enables bosses and storms and alternates maps after an eight-second intermission. Public seats are reserved for 15 seconds after a disconnect. Private rooms keep their own host controls, zero default bots and 90-second reconnect window.

Private rooms accept up to 15 pilots. Starting a match with bots fills only the first eight slots. Hosts start with zero bots. Team preferences apply to Siege and Capture the Flag, subject to balance. Hosts can enable infinite jet fuel.

Pilot settings and results stay in this browser. Refresh the same tab within 90 seconds (15 in Quick Play) to reclaim your seat while the room is still alive.

### Controls

| Action | Desktop | Landscape touch |
| --- | --- | --- |
| Move / thrust | A/D or arrows, tap W to jump or hold to fly (Space also works) | Left stick, push up or hold Jet |
| Fire | Aim and hold mouse | Drag right stick |
| Swap primary / pickup | E or wheel | Swap |
| Power | Q | Power |
| Gadget | R | Gear |
| Melee | X | Melee |
| Dash or dive | Shift or S | Dash or drag left stick down |
| Take gear | F | Tap Equip |
| Scores and map | Hold Tab | Tap timer |
| Settings and solo pause | Escape | Gear |

On touch screens, hold and drag anywhere on the left to move, rise or dive. Hold the right side to shoot and drag to aim. Each thumb owns its gesture until release, even across the center line. Secondary actions sit at the bottom center. Tap the map for a waypoint.

### Combat

A loaded secondary stays equipped until you accept another drop. Matching gear refills automatically. After 5.25 seconds without damage, health recovers up to 65.

Blink follows aim. Reversal reflects projectiles up to twice and blocks sniper beams. Overdrive grants boosted flight. Shoot to end spawn protection. KOs from falls or self-damage go to the most recent attacker within four seconds. Otherwise no credit. The previous attacker can earn an assist.

Use Q or Power for the selected ability. Cloak conceals you from rival pilots and radar until you attack, take damage or time runs out. Gravity flip lifts you until you dive or the buff ends. Decoy sends out a moving double that can lure bots. Time field slows enemy movement inside its circle. Cloaking affects presentation and targeting. Network snapshots still carry positions.

Aim gadgets with the mouse or right stick and press R or tap Gear. Press X or tap Melee for a close punch on the ground or a harder flying kick in the air.

| Gadget | Use |
| --- | --- |
| Grappling hook | Pull yourself toward terrain or reel in an opponent within 540 units. |
| Flamethrower | Sweep the short flame cone across exposed enemies and fuel drums. |
| Sticky bomb | Attach a timed blast to a pilot or plant it on terrain. |
| Ricochet rifle | Bank a shot off up to three surfaces. |
| Lightning cannon | Chain an arc between up to three visible opponents. |
| Orbital strike | Mark a point 420 units along your aim. Get clear before impact. |

Direct projectiles and beams landing at least ten world units above the target's center deal 25% extra damage before rounding. A red reticle marks a head hit. Explosions, coils, titan attacks and falls never receive that multiplier.

**Volatile crystals** flash when hit. Get clear before the chain reaches you. Credit follows the pilot who started the reaction.

The radar and the tactical map always show living connected opponents. The red arrow points to the nearest rival when they are off screen. A gold arrow tracks the crown holder.

## Modes

Solo and private rooms have ten modes on five maps. Island Hunt runs only in its public queue. Ties on points favor fewer deaths and then higher damage.

**Classic Riot** and **Total Mayhem** last 210 seconds or 15 KOs. Total Mayhem has faster legendary drops and half power cooldowns.

**Crown Chase** marks one pilot for everyone. Take the crown for two points, or hold it for 20 seconds to earn one. First to 15 points wins.

**Rift Rush** moves the scoring zone every 21 seconds. Hold it alone with a clear line to the center for four seconds to earn a point. Rivals can interrupt a hold by stepping inside. Three KOs earn one extra point. The first pilot to 15 wins, or the highest score at 3:30. On the tactical map, gold marks the current zone and white marks the next one.

**Core Heist** is available in solo and private rooms on every map. Fly into the pink core after your spawn shield expires. Carry it through the green extraction gate for five points. Each KO adds one point. The first pilot to 15 wins, or the leader at the end of the round. A KO or disconnect drops the core. The route changes on delivery or after 45 seconds. Hold Tab or tap the minimap to check the route.

**Core Siege** pits the cyan Wardens against the red Ravagers. Choose it in solo or as private room host. Players are assigned to balanced sides automatically. Private rooms start with no bots. For solo play, choose at least one bot for opposition. Each faction spawns by its own 1,000 HP core. Both sites change on every rematch. The tactical map shows both cores and the HUD warns when home takes damage. Friendly fire is off, though self-damage and environmental hazards still apply. Destroy the opposing core to win. At 3:30 the healthier core wins. A tie starts 30 seconds of sudden death. The first lead wins, or the round ends in a draw if the tie holds. Individual KO totals do not end the round.

**Squad calls and support.** Tap the expanded map to set an eight-second rally point for your Siege faction. Bots follow calls, except a guard defending a core under attack. Other modes use a private 30-second waypoint. On the team map, click to rally or hold Shift for danger, Alt to defend or Ctrl to attack. After three seconds without damage, spend one gem near home with F or the repair prompt to restore up to 150 HP. Sudden death disables repairs. The CORE column shows damage dealt to enemy cores. Every 25 combined core damage and repair points earns 1 XP at the end of a multiplayer or bot match.

- **Gun Game** upgrades your gun on each credited KO. Six win the round.
- **Infection** converts downed survivors. Stay alive until time expires.
- **Capture the Flag** requires your own flag at home to score. Return a dropped flag by touching it. Three captures win.
- **Last Pilot Standing** has a shrinking ring, one life and automatic spectating.

### Island Hunt

Hunt 4v4 joins a single public room. Watch opens its live map without joining the queue. A shareable spectator entry is /?mu=watch. Quick play, solo and private rooms remain separate.

- Eight slots split evenly between Wardens and Ravagers. Human arrivals replace mixed-skill bots, preferring the side with fewer humans and breaking ties randomly.
- Death puts the pilot at the end of the queue and blocks the team's slot for 100 simulation ticks (five seconds). A disconnected pilot gets eight seconds to reclaim their seat before removal. The idle cutoff is 45 seconds.
- Rival KO +1, friendly KO −3, Infected kill +5, mana absorption +8. Hold the moving rift uncontested between hunts to score every four seconds. Friendly weapon damage is 35%. Pets and bots still choose enemy targets.
- Six-minute chapters rotate arenas without disconnecting spectators or clearing the queue. The Worker pauses when everyone leaves and releases the room after the reconnect window. No persistent server runs while empty.
- Cap of 24 simultaneous connections, with up to 16 non-playing places. The combat stream targets 20 Hz and the spectator stream targets 10 Hz. Stream changes reset delta baselines.

## Maps

Choose the map next to the mode in solo play or in the host controls before launching a room.

**Frontier** spans 11,520 × 4,608 units. Fly through the split hull of Sky Wreck, fight under Highwire, duck into the Sun Temple or cut through the broken ring of the Orrery. Follow the underground galleries between the Root Crypt and the Glass Sea. Blue lines on the tactical map mark updrafts. Dive to descend against the current. Ice carries momentum. Ride Gale Pass above Highwire or dive to resist the wind.

Each round places nine ordinary weapons, four fuel gems, two puzzle vaults and one buried legendary. Spend a gem to cross a purple gate. Save your single starting rocket for a gold seam. Only one of three chambers holds the prize, and taking it gives you three seconds to escape the collapse. Standard caches take 38 seconds to refill, gems take 60, and the legendary takes 50 in Mayhem or 110 otherwise.

Stand near a gold vault and press F or tap Crack vault. Match the five symbols with keys 1–3 or tap each rune. You have 7.75 seconds. While decoding you cannot move or shoot. Escape or × cancels. Success grants full health, one gem and a legendary weapon.

**Eclipse Station.** Fly through the breached reactor, dive against the four lifts or take the lower freight route. Gravity is lighter here. Nine coils flash red for 1.8 seconds before a pulse deals 38 damage and knocks exposed pilots back. Leave the warning circle or put intact terrain between yourself and the coil. Enter the Null Chamber above the hangar for weightless drift. Thrust and dive steer you through the split hatches.

**Inferno Depths** has rising lava and staged eruptions. **Neon District** has a train below the rooftops. **Frozen Wasteland** has ice, gusts and falling rocks. Use the map to plan a route between lifts, tunnels and gates.

On Frontier, fire at the red drums over Highwire. On Eclipse Station, try the elevated tramway. Blasts near the middle drums collapse part of the span and send damaging chunks down into the fight.

## Titans and storms

Choose Standard, Boss only, Storms only or Boss + storms before solo play or as the room host. Watch the orange marker for Bloom Maw or Eclipse Engine. Leave the marked area before impact. At half health the boss can mark three pilots at once. Each surviving connected contributor earns a gem (up to three), 35 health and a ready power.

Bloom Maw leaves toxic spores. Eclipse Engine warns you about vertical attack lanes. Both enrage at half health. Titan kills have a 35% chance to leave a gold Starfall relic for 24 seconds. Pick it up to replace the next gadget use with three staggered orbital strikes.

Storms affect all pilots for 12 seconds. Jet surge refills fuel, Power rush accelerates cooldowns and Second wind restores health. Consecutive storms always differ.

## Companions and Corruption

- Pets evolve at 18, 55 and 120 match XP. Damage, kills, survival, contracts and creature specialties contribute. Hard hits can stun a pet. G revives it with a gem. Allied Apex pets fuse within 100 units, with a 12-second duration and 37.5-second cooldown. Separation breaks fusion.
- Core Siege, Capture the Flag and Infection have a neutral Corrupted pilot. Its crystal lasts 28 seconds. Stay inside without taking damage for four seconds to ascend. You are rooted during absorption. Ascension grants 175 HP, accelerated fire, boosted damage, unlimited fuel and an Apex pet. The power boost ends after 30 seconds or on death.
- At a gate, G channels a three-gem wyrm summon. F still travels normally. Use G near an enemy ritual to steal a gem. Touch users have context buttons for both actions.
- Solve a rune vault for an 18-second form and a one-use prototype that replaces Gear until fired. Select a mutation in settings before joining. The first weapon to score five direct credited KOs gets the mutation for the round.
- A player who kills you three times becomes a nemesis. Revenge grants bonus score, pet growth and up to two gems. Completing the personal objective under the pet meter earns Starfall.

## Progression

**Pilot career** in the lobby tracks local matches, four medals, levels and your ten highest scores. Finish against at least one opponent to earn XP. Unlock jet trails at 100, 350, 800 and 1,600 XP. Cosmetics are local to this browser. Clearing site data resets the career.

Weapon mastery on this device unlocks copper, frost and solar trim at 5, 15 and 30 weapon KOs respectively. Score credit for environmental deaths does not count toward weapon ranks. Check Pilot career for progress. Helmets are cosmetic and persist on this device.

## Impact replays

Score attribution and the fatal mechanism are tracked separately. A previous attacker can earn a KO from a fall while the replay shows the fall itself.

The client retains up to ten pilot poses per participant, plus the last personal KO highlight. It reconstructs the impact from the recorded poses, server collision coordinates and final shot segment or detonation center. Camera movement, shattering sparks and ragdoll motion are cosmetic. Replays use the current terrain and are not a recording of the whole scene. Tap or press Space to skip. Turn off Impact replays or enable Reduced motion to disable them. Use Replay last KO on the results screen to see your latest elimination or death.

## Graphics and updates

The renderer projects procedural scenery in perspective behind the destructible playfield. Cave lamps sample the current collision grid. Low graphics skips the extra meshes, debris and lighting.

Auto quality is enabled by default in settings. Two slow seconds lower the effects budget. A second drop reduces the internal canvas resolution on wide screens. Ten fast seconds restore one step. The tactical map shows FPS and the active automatic reduction. Low effects remains an independent manual override. Hold Tab or tap the radar to view frame rate and multiplayer round-trip time.

The lobby shows the installed release. When another worker finishes installing, choose Update ready to restart from the menu. Updates never reload active matches. Returning to an online tab checks for new releases.

## Run and ship

Use Node 24. Run `npm ci`, `npm test`, then `npm run dev`. Open http://127.0.0.1:8787. Restart after editing the client.

Run `npx wrangler login`, verify the account with `npx wrangler whoami`, then `npm run deploy`. The config deploys Workers Static Assets and a SQLite-backed Room class. Increment the cache key in public/sw.js for client releases. Close old tabs before testing updates.

## Testing

CI runs `npm test` (the simulation tests in `tests/game.mjs`) and `npm run build` (TypeScript check and Vite build) on every pull request and every push to `main`.

The other checks need the local server from `npm run dev` on port 8787. Run each socket test in a separate terminal:

- `node tests/load.mjs` and `node tests/match.mjs` for load, reconnection and a full two-client match with rematch.
- `node tests/rooms.mjs` for room isolation, host authority, invalid input and seat expiry. It waits out the 90-second reconnect window, so it takes about 95 seconds.
- `node tests/bots.mjs` for server bots syncing to two clients.
- `CHAOS=3 MODE=5 FIGHT_MS=31000 node tests/trio.mjs` for a six-pilot Siege sync and reconnect check.
- `node tests/public.mjs` against a fresh local Wrangler instance for the 24-client Hunt test.

For browser QA install Python Playwright and set CHROME to your Chromium executable. Then run `python tests/browser.py` and `python tests/mobile.py`. Other browser checks include `tests/rush.py` for mobile and desktop Rush, `tests/chaos.py` for titans and storms on both maps, `tests/expansion.py` for the newer maps and modes, `tests/thumbs.py` for real outgoing touch commands, crossed fingers, release, pet choice and the first Corrupted spawn in its own temporary private room, and `tests/polish.py` for the UI flow. Use a separate fresh instance for `python tests/hunt.py`. Run `tests/flight.py` to sample frame times in a seven-bot match. Run `bash tests/visual.sh` with Chromium, Python Playwright and Pillow installed to generate the combat preview in a temporary build.

Run `bash tests/release.sh` with Node, Python Playwright, curl and CHROME set to the Chromium executable. It builds the game, checks simulation and projectile fidelity, runs the desktop and touch tests, exercises recovery with three clients and three bots, and holds a 15-socket local Siege for 100 seconds. Run the browser benchmark on the same device before and after graphics changes. It samples a 13-second solo fight, so GPU, scene content and browser scheduling affect results. The socket benchmark measures delivery and continuity from one machine. It does not measure frame rates on separate players' devices.

## Architecture

TypeScript + Vite. Canvas 2D renders layered procedural pilots, terrain and effects over layered landscapes, perspective-projected scenery and destructible terrain with illustrated materials. Web Audio synthesizes the soundtrack and cues. No runtime asset services. The Worker owns one authoritative Durable Object per room, 20 Hz simulation, 20 Hz updates with shared field deltas and ordered crater edits. A 1,600 × 640 occupancy grid uses 1,024 KB per simulation. In-memory reconnect tokens reserve a seat for 90 seconds in private rooms and 15 in Quick Play. A Worker restart can expire the match.

Hit detection, scoring and terrain edits remain authoritative. The tracked projectile format sends positions and lifetimes with stable IDs. It sends complete projectile records on creation, reflection and baseline resets. Older clients retain the previous wire format.

| File | Role |
| --- | --- |
| `worker.ts` | Worker entry and the `Room` Durable Object: joins, input validation, reconnects and the 20 Hz loop. |
| `game.ts` | The simulation. The server runs it for rooms and the client runs it for solo play. |
| `modes.ts` | Match mode numbers, names and team modes. |
| `wire.ts` | Delta encoding for snapshots. |
| `hunt.ts` | The Island Hunt queue and rotation. |
| `bots.ts` | Bot decisions. |
| `rules.ts` | Win conditions and hazards for the newer modes and maps. |
| `world.ts` | Frontier's layout and the terrain builder for every map. |
| `station.ts`, `frontiers.ts` | Eclipse Station, and the three newer maps. |
| `client.ts` | Lobby, input, networking, HUD and rendering. |
| `public/sw.js` | Service worker for installs, offline play and updates. |

[Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) lists 100k requests and 13k GB-s daily on Free. Eight clients at 20 inputs/s for 210 s send 33,600 messages, about 1,680 billable request equivalents plus connections. At 128 MB that match uses about 26.25 GB-s before lobby time. Idle connected rooms also count toward duration. The account shares limits across projects. Keep this a friends-only playtest.
