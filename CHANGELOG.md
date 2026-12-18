# Changelog

Each client release bumps the service worker cache key (`rift-vN` in `public/sw.js`). A protocol change means every player in a room needs the new build. The protocol has been 6 since v10.

## 18 December 2026

- **v34** Predict muzzle fire, follow live fights, explain KOs and shorten Hunt vacancies from 300 to 100 ticks. Spectators get updates twice as often.

## 17 December 2026

- **v33** Preserve Hunt upgrades across deaths and forecast queue handoffs.
- **v32** Avoid showing a restart prompt when first installing from a public link.
- **v31** Mauritius Island Hunt, a live 4v4 queue and a spectator camera.
- **v30** Show running and live app versions, check manually and restart safely.
- **v29** Corruption: floating split-screen touch controls, evolving companions, mana and vault rewards.
- **v28** Reduce multiplayer traffic and protect rounds during brief disconnects.
- **v27** World Expansion: three arenas, four match modes and private room rules.
- **v26** Absolute Chaos: a redesigned responsive lobby, gadget loadouts, melee, new powers, bridge collapses and titan rewards. Existing v25 tabs must be closed once to pick up the new menu.
- **v25** Cause-specific impact replays, helmet hits, weapon mastery, public Quick Play and sky districts.
- **v24** Scale private rooms to 15, compress projectile traffic, adapt graphics and refine motion, lighting and audio.
- **v23** Animate pilot breathing, articulated grips, weapon cycling and terrain-aware knockout physics.
- **v22** Optional titan encounters, randomized storms, synchronized pilot styles and living scenery.
- **v21** Private squad rallies, gem repairs, sudden death, core scoring and network diagnostics.
- **v20** Core Siege team play with randomized bases, faction respawns, assault and defense bots.

## 16 December 2026

- **v19** Core Heist with shifting extraction routes, carrier interception, map guidance and bot support.
- **v18** Repeatable career contracts, rapid KO and payback cues, landing and impact feedback.
- **v17** Ease bot aggression, remove human targeting bias and reset private lobbies to zero bots.
- **v16** Separate WebSocket handshake and initial sync deadlines from active match stall detection.
- **v15** Reduce multiplayer payloads, tolerate delayed input bursts and recover stalled seats.
- **v14** Show live opponents on the radar and tactical map, and smooth 20 Hz multiplayer updates.
- **v13** Cache orbital artwork, fog and combat lighting, skip empty tiles and benchmark both arenas.
- **v12** Animate pilot expressions and reactive weather while batching terrain and caching skies.
- **v11** Redraw blasters, animate pilot and powers, add material-specific destruction and blast effects.
- **v10** Eclipse Station with low gravity, reactor coils and synchronized arena selection. Protocol 6.
- **v9** Rift Rush, crystal chains, pilot progression and spatial combat feedback. Protocol 5.
- **v8** Project 3D scenery, cast cave lights and simulate crater debris.
- **v7** Expand Frontier with destructible projected terrain, buried relics, updrafts and new bot routes. Protocol 4.

## 15 December 2026

- **v6** Crown Chase with responsive movement, tactical map, new pilot art and refreshed combat. Protocol 3.
- **v5** Expand Paradise Lost into Frontier with layered biomes, deep caves, vaults, rift travel and bot navigation. Protocol 2.
- **v4** Bind W to jump and jetpack, preserve Space and buffer short taps.
- **v3** Offline and authoritative room bots with three difficulty levels.
- **v2** First release: the destructible Paradise Lost arena, private Durable Object rooms and an installable mobile app.

Playtest evidence for v2 to v10 is in [STATUS.md](STATUS.md).
