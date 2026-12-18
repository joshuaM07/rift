# Playtest status

> This log covers v2 to v10, ending with Eclipse Station on 16 December 2026. Later releases kept protocol 6 and are listed in [CHANGELOG.md](CHANGELOG.md), but their playtest checks are not recorded here.

Live at https://rift-riot.joshapps.workers.dev/ on 16 December 2026. The deployed Worker embeds the Vite files because the connector supports module upload. Wrangler config uses separate Static Assets for subsequent CLI deploys. No plan changes.

## Eclipse Station · protocol 6

- Per-room arena selection, low gravity, discharge coils and separate layouts for terrain, crystals, rifts, caches and Rush. All players in a room need the new build.
- 21 tests cover map isolation, replay, cover, gravity, crystal indexes and cache entrances. Browser checks include offline mobile play, room reload and solo map selection.

## Rift Rush · protocol 5

- Solo and private room objective play with ten stops, server-owned captures, chain reactions, bot pursuit and directional sound. Local career, medals and selectable jet trails.
- Run `npm test` for 18 simulation and storage checks. Use `python tests/rush.py` with the local server for mobile and desktop checks in disposable browser contexts.

## Frontier expansion · protocol 4

- 11,520 × 4,608 terrain, projected side faces, revised radar and navigation, lift shafts and a timed collapse when a buried legendary is taken. Static sky and cliff textures remain.
- 15 simulation tests cover the new cache entrances, collapse, lift clearance and loot counts alongside the existing combat and room checks.

## Crown Chase · protocol 3

- Added Crown Chase, dash, fast descent, limited health recovery, deliberate equipment swaps, improved hit feedback, motion smoothing, tactical scores and map, local stats, solo pause and per-tab room recovery. Hero artwork and procedural pilot share a new silhouette. New and previous builds require different network versions.
- 12 simulation tests passed. Full 4,200-tick two-client match and rematch passed. Local browser checks covered pause/resume, crown scores, respawning into a room on refresh with terrain preserved, and offline landscape touch input. Run tests/polish.py against local Wrangler for the UI flow.
- Local eight-socket load test received 321 messages, about 1.81 MB total with 24 edits, host migration and reconnection. Two clients with six bots matched across 119 snapshots.
- 1280 × 720 headless Chromium, seven bots, 240 frame sample. Before 19.1 ms median / 29.1 ms p95. After 19.3 / 32.9 ms warm, 22 / 44.2 ms under concurrent load. Visual interpolation reduces position stepping. Rendering cost still needs work. No claim of sustained 60 FPS or physical device validation.
- Deployment verified by comparing served HTML, JS and mascot to the build and matching crater revisions over two live WebSocket connections. Check on real devices and separate networks before wider rollout. No community testing data yet.

## Frontier · protocol 2

- The playfield grew from 1,600 × 880 to 6,400 × 2,560. New art, parallax, 512-unit terrain chunks, radar, vaults, rift gates, geodes, ice and navigation through edited terrain. All generated landscape and material atlases are in public/.
- Nine simulation tests passed. Two local clients saw identical pilot state over 119 snapshots with six bots. Eight-socket reconnect test reached revision 24. Landscape multitouch and cached offline practice passed in Chromium. Region screenshots used temporary positioning in a separate test build.
- Production smoke check showed matching revision 1 for two browser sessions and two WebSocket sessions. All four added art assets matched local files after rollout. Public service worker installation remains unverified due to the test proxy SSL error.
- Existing clients need a fresh tab after the service worker updates. The previous protocol is incompatible with the new map.

## Earlier alpha

- One arena, eight palettes, six weapons, three powers, two modes, private rooms and local solo practice. Solo defaults to three Normal bots with configurable difficulty and count. Private hosts can fill open seats with server-controlled bots. Canvas 2D keeps the download small. Suspended islands and two permanent lower spawn pads are intentional.
- Build, TypeScript and seven simulation tests passed. Two Chromium contexts joined the deployed room and observed revision 1 after a rocket. Two additional WebSocket sessions independently reproduced it.
- Two local WebSocket clients completed all 4,200 ticks at terrain revision 4. One-click rematch reset both to revision 0.
- Local eight-socket test with reconnect and migration ended at matching revision 16. 320 messages received, about 0.91 MB total across all eight sockets including setup. Room isolation, 30-second seat expiry, host-only starts and invalid movement/terrain claims passed.
- Local Chromium reported no manifest or installability errors. Offline practice worked after reload. Browser emulation exercised simultaneous movement, thrust and fire at 844 × 390. Median frame interval was 16.6 ms over 45 frames in the test environment. [Touch screenshot](docs/mobile.webp).
- [Solo nuke sequence](docs/divorce.webp) captured in Chromium. Flying to the upper supply point, firing down and waiting through the warning removed the platform and advanced the terrain revision.
- Follow up on physical Android/iOS and mixed-network latency. The public browser proxy rejected the service worker certificate during QA. Verify live install and refresh outside the proxy. Test jitter, high ping and battery impact before wider release.
- Remaining polish includes richer animation on landings, KOs and wins, smoother reconciliation, offscreen warnings and mixing. Current recovery is socket reconnect only. Reloading loses the token, and DO eviction or deployment may end the room. Connected idle sockets do not hibernate. Limit playtests accordingly.
- Bot QA covered a complete simulated fight, damage, pickups, legendary attacks and terrain destruction, plus offline mobile play.
- Two local WebSocket clients received 37 identical snapshots with six server bots. Run node tests/bots.mjs against the dev server.
