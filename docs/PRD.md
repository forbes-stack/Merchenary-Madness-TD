# Mercenary Madness TD: Requirements Document

## 0. General Information

**Developed by:** Hollan Moore, Cameron Petry, Sebastian James, Landon Hogge, Carter Tovar

**Purpose:** Define the concrete functionality, features, and system requirements of Mercenary Madness TD, and record how far each requirement is implemented.

**Scope:** A western-themed tower defense game. The player buys mercenary towers and places them on open ground around a fixed path. Waves of outlaws walk the path, and towers attack them automatically. The player starts each wave manually, can pause at any time, and can upgrade or sell placed towers. The game ends when the player's health reaches 0.

### Status legend

| Status | Meaning |
|---|---|
| **Done** | Implemented and working as described |
| **Partial** | Some of it is implemented, or it works differently from the requirement (details in the row) |
| **Missing** | Not implemented |
| **Dropped** | Removed by design (reason in the row) |

---

## 1. Functional Requirements

### 1.1 Screens and Game Flow

| ID | Requirement | Status | Notes |
|---|---|---|---|
| F-1.1.1 | A start screen shows the game title and a **Start** button. | Done | `src/screens/startPage.js` with `assets/backgrounds/title.png` On any window shape the title drawing fills the whole screen without stretching: `assets/backgrounds/title_wide.png` (made by `tools/extend_title.js`) continues the sky, dunes, clouds, and cacti past the canvas edges. Animated ambience (`src/screens/titleAmbience.js`): faint wind streaks and drifting dust blow across the whole window, and a tumbleweed rolls and bounces along the dunes every 8–17 seconds. It runs only on the title screen (not Settings, How to Play, or in game), never blocks clicks, and is off when the system asks for reduced motion. On page load a pulsing **"Click anywhere to ride into town"** splash shows over the animated title scene; the first click, tap, or key press (which browsers require before any sound) starts the menu music and wind and brings in the menu buttons. Skipped automatically in a desktop (Electron) build, where sound can start immediately. |
| F-1.1.2 | Pressing Start loads the game map without reloading the page. | Done | Game scripts are injected in order, then images load, then `mapSetup()` runs. Meanwhile a loading screen shows the title drawing (with its extended desert around it) and a pulsing "Loading..." banner; a load failure is shown in the same banner. The in-game backdrop switches in once the map is ready. |
| F-1.1.3 | Waves only start when the player presses **Start Wave**. | Done | The button is hidden while a wave is still spawning, while paused, and on game over. It reappears once the current wave has finished spawning, so the player may intentionally send the next wave early (no bonus for doing so). |
| F-1.1.4 | The player can pause and resume with a pause button or the **P** key. | Done | The pause overlay has **Resume**, **Restart**, **Settings**, and **Quit to Title** |
| F-1.1.5 | When health reaches 0 a **Game Over** overlay appears with a **Restart** button. | Done | Restart resets health, gold, and round and removes all towers and enemies |
| F-1.1.6 | A settings screen with volume controls. | Done | **Settings** button on the start screen and in the pause menu (the same panel; in game it has no wood wall and sits over the dimmed, frozen map, with the game's own controls (palette, tower-slot button, speed button, HUD) hidden so nothing overlaps the Settings controls; Back returns to where it was opened). Master / Sound Effects / Music sliders, color-blind mode selector, and tutorial replay. Changes apply immediately, also mid-game. Settings are saved in the browser (`localStorage`) and fall back to defaults if storage is blocked. |
| F-1.1.7 | A return-to-home screen. | Done | **Quit to Title** (with the `home.png` house icon) in the pause menu and on the Game Over screen. It reloads the page, which resets the game cleanly; settings are kept. |
| F-1.1.8 | A How to Play screen. | Done | **How to Play** button on the title screen: goal, controls, all 4 towers, and all 6 outlaws with their abilities (`src/screens/howToPlay.js`) Settings and How to Play fill the whole window with the wood-plank wall, extended without stretching (`assets/backgrounds/wall_wide.png`, made by `tools/extend_wall.js`: planks repeat at the seams between planks, floorboards continue mirrored). |

### 1.2 Map and HUD

| ID | Requirement | Status | Notes |
|---|---|---|---|
| F-1.2.1 | Enemies follow a fixed path from an entry point to an exit point. | Done | 16 waypoints in `src/game/map.js`. The path is drawn into the background art, not rendered by code. |
| F-1.2.2 | A visible indicator marks where enemies enter. | Dropped | Removed by design after playtesting (the wooden "Outlaws →" signpost). The entry gate in the map art marks the start of the trail. |
| F-1.2.3 | Towers can be placed only on valid ground. | Done | Valid means inside the map area (x 0–1400, y 0–500), at least 25 px from the path, and not overlapping another tower (see footprints in 1.4.1), and not under the Pause / Start Wave / speed controls in the top-right |
| F-1.2.4 | The placement preview shows whether the spot is valid. | Done | The ghost turns red if the spot is unaffordable or breaks any placement rule (F-1.2.3). The preview and the drop use the same check. |
| F-1.2.5 | A tower selection menu that can be toggled open and closed. | Dropped | Removed by design after playtesting: collapsing only hid the icons while the bar stayed, so the palette is now always visible. |
| F-1.2.6 | Health display | Done | Green/red bar with "current / 100" |
| F-1.2.7 | Currency display | Done | "Gold: N" in the bottom-right panel |
| F-1.2.8 | Round number display | Done | Shows Round 1 before and during the first wave, and increases each time a wave is started |
| F-1.2.9 | Palette prices are colored by affordability. | Done | Yellow if affordable, red if not |
| F-1.2.10 | Hovering a palette tower shows a popup with its name and damage. | Done | Values are read from the tower classes. Only during play, not behind the pause or Game Over overlay. |

### 1.3 Economy

| ID | Requirement | Status | Notes |
|---|---|---|---|
| F-1.3.1 | The player starts with 150 gold and 100 health. | Done | Raised from 125 after playtesting (round 5 was too hard). Set in `BALANCE` (see 1.5.2). |
| F-1.3.2 | Killing an enemy awards gold. | Done | See the Gold reward column in 1.5.1 |
| F-1.3.3 | Clearing a wave awards a payout. | Done | **$25 + $5 × round** (round 1 = $30, round 5 = $50, round 10 = $75) once every enemy in that wave has been killed or has escaped, shown as a gold "Round n cleared! +$N" popup over the map with a jingle. Set by `waveClearBase` / `waveClearPerRound` in `BALANCE`. Overlapping waves are tracked separately. No payout after game over. |
| F-1.3.4 | An enemy reaching the end of the path costs the player health. | Done | −10 health per enemy, for every enemy type |
| F-1.3.5 | Purchases fail if the player can't afford them. | Done | Tower placement, upgrades, and tower slots are all rejected without charging |
| F-1.3.6 | Tower slots limit how many towers can be on the map. | Done | The player starts with **5 slots**. The **+1 Tower Slot** button (palette strip, right of the towers) buys one more: $10 for the first, then 40% more each time ($14, $20, $27, $38, $54, $75, ...; set by `firstSlotFee` / `slotFeeGrowth` in `BALANCE`). Any tower type can use any slot; selling a tower frees its slot; Restart resets to 5 slots and a $10 fee. The HUD shows **Towers: n / max** (red at the cap); at the cap the palette grays out and dragging shows "Tower limit reached!". |

### 1.4 Towers

#### 1.4.1 Tower stats (as implemented)

Rate is the time between shots (the game runs at 60 frames per second). Footprint is the tower's radius, used for placement spacing (two towers must be at least the sum of their footprints apart) and as the click area for selecting it. Every tower starts on **First** targeting (see F-1.4.10).

| Tower | Cost | Range | Damage | Rate | Footprint | Special |
|---|---|---|---|---|---|---|
| Cowboy (basic) | $25 | 120 px | 15 | 0.5 s | 14 px | None |
| Gatling | $45 | 100 px | 7 | 0.1 s | 20 px | Rapid fire |
| Cannon | $70 | 120 px | 30 | 1.5 s | 24 px | Splash: enemies within 90 px of the target take half damage minus 5 (10 at base; 17 / 51 / 164 at damage-upgrade levels 1 / 2 / 3). Camo (Ghost) is never hit by splash. |
| Sniper | $85 | Unlimited (min 60 px) | 75 | 3 s | 16 px | Cannot hit enemies closer than 60 px |

#### 1.4.2 Requirements

| ID | Requirement | Status | Notes |
|---|---|---|---|
| F-1.4.1 | Each tower has a purchase cost. | Done | See table |
| F-1.4.2 | Each tower has its own starting range, rate of fire, and damage. | Done | See table. The tower classes are the single source of these stats; the palette in `src/ui/ui.js` creates towers from them. |
| F-1.4.3 | Towers are placed by dragging from the palette to the map. | Done | |
| F-1.4.4 | Clicking a placed tower selects it, shows its range, and opens its upgrade menu. | Done | The menu is a ring of four round icon buttons around the tower: ⚔ upgrade damage (top), ⏱ upgrade rate (right), ◎ targeting mode (left), $ sell (bottom). Each shows its price or state underneath (🔒 Locked / ★ MAX on the button itself), and hovering shows a short label. Near edges and corners the buttons fan out toward the middle of the map instead (half circle, quarter circle, or a straight line), so they always stay on screen, never overlap, and never sit under the top-right controls (checked at every placeable spot for all 4 towers). Clicking empty ground deselects. |
| F-1.4.5 | Each tower has two upgrade paths: **Damage** and **Rate**. | Done | Both paths have 3 levels |
| F-1.4.6 | Upgrade costs | Done | Damage: $96 / $288 / $380 (×1.5 / ×2.5 / ×3.0 damage, compounding). Rate: $80 / $160 / $300 (×0.80 / ×0.60 / ×0.50 time between shots, compounding). All towers share the same upgrade tables. |
| F-1.4.7 | Buying the first upgrade on one path locks the opposite path. | Done | A tower follows a single path for all 3 levels |
| F-1.4.8 | Towers can be sold. | Done | Refund is 75% of the total spent (purchase plus upgrades), rounded down; raised from 50% after playtesting. The sell button shows the amount. Set by `sellRefund` in `BALANCE`. |
| F-1.4.9 | Towers differ in size. | Done | Each tower has its own footprint (see table) for placement spacing and click area |
| F-1.4.10 | The player can choose tower targeting. | Done | The tower menu has a **Target** button that cycles **First** (furthest along the path, the default), **Near** / **Far** (closest / farthest from the tower), **Strong** / **Weak** (most / least current health). Only enemies the tower can reach are considered. |
| F-1.4.11 | Towers show visual feedback when firing. | Done | Every shot is a visible projectile (see X-2) with an impact flash where it lands. A cannonball explodes into a fireball with smoke and a ring showing its splash reach. |
| F-1.4.12 | Towers face the enemy they're shooting. | Done | Four-direction sprites |

### 1.5 Enemies

#### 1.5.1 Enemy stats (as implemented)

Speed is in pixels per frame.

| Enemy | Health | Speed | Gold reward | First appears |
|---|---|---|---|---|
| Basic | 100 | 1 | 3 | Round 1 |
| Tank | 500 | 0.5 | 10 | Round 2 |
| Fast | 30 | 3 | 2 | Round 4 |
| Dynamite (explosive) | 150 | 1.2 | 6 | Round 8 |
| Ghost (camo) | 80 | 1.5 | 6 | Round 11 |
| Ironclad (armored) | 300 | 0.7 | 12 | Round 14 |

**Economy (rebalanced after playtesting):** start with $150; towers $25–$85; upgrades: damage $96 / $288 / $380, rate $80 / $160 / $300 (lowered after playtesting); bounties above; round clear $25 + $5 × round. If every enemy is killed, income per wave is about $45 (round 1), $79 (2), $103 (3), $147 (4), $199 (5), and $647 (10).

Special abilities:

- **Dynamite:** when killed by a tower, bursts into 3 Fast enemies at the spot where it died, and the blast stuns nearby towers (see X-1). They belong to the same wave (the wave payout waits for them) and get the same stat boosts. No split if it escapes.
- **Ghost:** camo. Only Snipers, and any tower within 150 px of a Sniper (spotter range), can target it. Cannon splash does **not** hit it; only direct hits from towers that can see it. Drawn semi-transparent.
- **Ironclad:** only **Cannons** can hurt it, with direct hits or splash. Its armor still takes 5 off every Cannon hit, minimum 1 (direct 30 → 25, splash 10 → 5). Cowboys, Gatlings, and Snipers still target and shoot it, but their shots do nothing: a metal "clink" plays and an occasional "IMMUNE" popup shows, so Ironclads also waste other towers' fire.

The three special enemies use the standard sprite grid (`src/enemies/gridEnemy.js`: 2 walk frames × 4 directions, 120×200 cells). They are drawn at 29×48 px so the figures are ~41 px tall, the same height as the original three enemies (in their natural, slimmer proportions). Their sheets were generated with `tools/gen_sprites.js`.

#### 1.5.2 Wave generation (as implemented)

Every tunable number lives in the **`BALANCE` block at the top of `src/game/waveGenerator.js`**: starting gold and health, health lost per escape, the wave-clear payout, enemy counts and growth, unlock rounds, spawn pace, and stat boosts. Change a number there and reload to playtest it. All rounds are HUD rounds (the first wave is Round 1).

- **Bandit (Basic) count:** 5 in round 1, then +3 per round through round 4, +5 per round through round 8, and +10 per round after that (5, 8, 11, 14, 19, 24, 29, 34, 44, 54...).
- **Runner (Fast) count:** from round 4: 5, then +5 per round through round 8, and +15 per round after that (5, 10, 15, 20, 25, 40, 55...).
- **Brute (Tank) count:** from round 2, 1.5× the Tank curve, rounded up: R2 2, R3 3, R4 5, R5 6, R6 8, R7 9, R8 12, R9 15, R10 21.
- **Special enemy counts:** Dynamite from round 8, Ghost 11, Ironclad 14 (one new type every 3 rounds; moved later after playtesting). Each follows the Tank curve from its first round: 1, 2, 3, 4, 5, 6, 8, 10, 14...
- **Order:** the wave is shuffled so enemy types are mixed.
- **Spawn interval:** 57 frames in round 1, 3 fewer each round, never below 10 frames.
- **Scaling:** at round 7 and every 5 rounds after it (7, 12, 17...), enemies gain another +50% health and +30% speed (speed capped at 3×). Dynamite's split-off Runners get the same boost.

**Early-game rebalance (after playtesting):** round 5 used to stack four jumps at once: Bandits 14 → 27 (the old formula changed branch there), Runners 5 → 20, the first stat boost, and Dynamite, so wave HP went from 4,050 to 9,810. Now the counts grow smoothly and the first boost waits until round 7, so the waves for rounds 4–8 have 4,050 / 5,440 / 7,330 / 13,080 / 16,785 total HP. Rounds 1–4 are unchanged.

#### 1.5.3 Requirements

| ID | Requirement | Status | Notes |
|---|---|---|---|
| F-1.5.1 | Each enemy type has fixed health. | Done | See table |
| F-1.5.2 | Each enemy type has a fixed speed. | Done | See table |
| F-1.5.3 | There are multiple enemy types. | Done | 6 types |
| F-1.5.4 | Enemies show a health bar. | Done | |
| F-1.5.5 | Enemies are animated and face their direction of travel. | Done | Two-frame walk cycle, 4 directions. Every frame is aligned so the feet sit just below the enemy's position on the trail (the Bandit's down frame and the Runner's and Brute's up/down frames used to float 30–40 px above it). |
| F-1.5.6 | Special enemy: **Fast** | Done | Fast enemy type |
| F-1.5.7 | Special enemy: **Explosive** | Done | Dynamite: splits into 3 Fast enemies when killed, and its blast stuns towers (X-1) |
| F-1.5.8 | Special enemy: **Camo** (only some towers can see it) | Done | Ghost: Snipers and towers within 150 px of a Sniper |
| F-1.5.9 | Special enemy: **Regen** (heals over time) | Dropped | The Doc (healed 10 health per second) was removed by design. |
| F-1.5.10 | Enemies with armor that reduces incoming damage (like metal balloons) | Done | Ironclad: immune to everything but Cannons (direct + splash), and −5 armor per Cannon hit, minimum 1 |
| F-1.5.11 | Waves get harder as rounds increase. | Done | See wave generation |

---

## 2. Non-Functional Requirements

### 2.1 Performance

| ID | Requirement | Status | Notes |
|---|---|---|---|
| NF-2.1.1 | Runs at 60 FPS or better on target devices. | Done | Measured on the development machine (see 2.1.1): 60 FPS even with a full round-14 wave (365 enemies) on screen, at 1× and 2×. Movement, cooldowns, and spawning are counted per frame, so on a slower device the game slows down rather than skipping. Press **F** in game for the FPS overlay. |
| NF-2.1.2 | Levels load in under 3 seconds. | Done | Title page 0.29 s; Start → playable map 0.62 s (21 scripts, 19 images), on a local server. Expect somewhat more over the internet (e.g. GitHub Pages). |
| NF-2.1.3 | Player actions respond within 100 ms. | Done | Placing a tower takes ~1 ms to handle and shows on the next frame (≤ 17 ms at 60 FPS, including the 365-enemy stress test). |
| NF-2.1.4 | Memory use stays under **100 MB**. | Done | Measured: 27–30 MB JavaScript heap in Chrome, including the round-14 stress test. |
| NF-2.1.5 | Handles 100+ entities on screen without lag. | Done | 365 enemies + 12 towers in 13 ms per frame. Enemy drawing was optimized: health bars draw straight on the canvas, sprites skip `push()`/`pop()`, and the see-through Ghost uses a pre-faded copy of its sheet instead of `tint()` every frame. |

#### 2.1.1 Performance measurements

Measured in Chrome on the development machine, 12 towers placed, by timing `redraw()` (a frame must take ≤ 16.7 ms for 60 FPS):

| Enemies on screen | Before optimizing (1×) | After (1×) | After (2×) |
|---|---|---|---|
| 20 | 8.8 ms | 7.1 ms | |
| 100 | 12.3 ms | 6.7 ms | 6.2 ms |
| 200 | 21.5 ms (~47 FPS) | 9.3 ms | |
| 365 (full round 14) | 54.4 ms (~18 FPS) | 13.0 ms | 13.6 ms |

Before optimizing, a 365-enemy frame spent 51.6 ms drawing enemies: ~46 µs per health bar (p5 `push`/`fill`/`rect`/`pop`), ~28 µs per sprite, and ~165 µs per Ghost (`tint()`). Game logic (tower targeting, movement) stays under 1 ms.

### 2.2 Usability

| ID | Requirement | Status | Notes |
|---|---|---|---|
| NF-2.2.1 | Buttons and menus are clearly labeled and sized for mouse and touch. | Done | The game scales to fit any window (up to 2×) with its buttons, sliders, and menus scaled to match (`src/core/layout.js`), so there is no scrolling on laptops. The game keeps its shape, so any leftover space around it is filled with the darkened desert texture (`dusty2.jpg`) and a soft shadow frames the game. Touch: tap = click, drag = place a tower; touches on the canvas don't scroll the page or double-click. Tested with simulated touch events; still worth checking on a real tablet. |
| NF-2.2.2 | A tutorial new players can complete without outside help. | Done | Guided tutorial during round 1 (`src/game/tutorial.js`): offered on the first game; steps wait for the player (place a Cowboy → Start Wave → select the tower → buy an upgrade), then a tower-slots step points at the **+1 Tower Slot** button and explains the slot limit, the Towers: n / max counter, the rising slot price, and that selling frees a slot (the tutorial ends when the player buys a slot during this step). Step 2 nudges the player to spend their starting gold on more towers before starting the wave with a bouncing arrow and a suggested spot. Start Wave stays hidden until a tower is placed. Skippable at any step; **Settings → Tutorial → Replay** offers it again. Plus the How to Play screen (F-1.1.8). |
| NF-2.2.3 | Visual feedback when towers are placed or upgrades bought. | Done | Dust puff when a tower lands, floating cost text ("-$25" on place, "-$80" on upgrade, "+$12" on sell), gold sparkle on upgrade, 3 level pips under every tower (`src/core/effects.js`), and an upgrade glow that traces each upgraded tower's own outline: red-orange on the damage path, electric blue on the rate path, brighter at each level, gently pulsing, with rising sparks at level 3. Each sprite frame's glow is pre-blurred once and cached (`Tower._sprite`, `UI.drawTowerWithAura`); live canvas blur made frames 4× slower. |
| NF-2.2.4 | Audio feedback for placing towers and buying upgrades. | Done | Place, upgrade, and sell sounds (see X-4) |

### 2.3 Accessibility

| ID | Requirement | Status | Notes |
|---|---|---|---|
| NF-2.3.1 | Color-blind mode | Done | Off / Protanopia / Deuteranopia / Tritanopia. Each swaps the red/green pairs (placement ghost, palette prices, upgrade buttons, health bar) for a pair that color vision type can tell apart (`src/core/gameSettings.js`). Palette prices have a dark outline so they read on every icon. |
| NF-2.3.2 | Adjustable sound levels | Done | Master, Sound Effects, and Music volume (0–100%) |

---

## 3. Future Additions (Extensibility)

| ID | Feature | Status | Notes |
|---|---|---|---|
| X-1 | When a Dynamite enemy splits, its blast stuns every tower within its radius, freezing them so they stop firing for a short time. Dynamite is the only enemy that stuns. Stunned towers are clearly shown: they turn into a blue, see-through, flickering hologram with scanlines (like a holographic projection) until the stun ends. | Done | Only when Dynamite is killed by a tower and splits (F-1.5.7), not when it escapes. A tower is stunned if its footprint is within **80 px** of the blast, for **3 s** (180 game steps, so shorter in real time at 2× / 3×). Set by `stunRadius` / `stunFrames` in `src/enemies/dynamiteEnemy.js`. A stunned tower can't fire, turn, or cool down, but it can still be selected, upgraded, and sold; a new stun restarts the timer (it doesn't add up). The blast shows a blue shock ring out to the stun radius, a "STUNNED" popup over each tower hit, and an electric zap sound. Hologram (`Tower._hologram`): a blue recolored copy of the sprite with scanlines (made once per sprite sheet and cached), shimmering transparency with random drop-outs and sideways glitches, a bright band sweeping up through the figure, and a glowing projector pad with a cone of light underneath. The How to Play card says "Splits + stuns". |
| X-2 | Each tower fires a visible projectile (bullet, cannonball, etc.) instead of a colored tracer beam | Done | `src/core/projectiles.js`. Shots home in on their target and deal damage **when they land**, not when fired. Cowboy: brass revolver round (12 px/step). Gatling: small, quick rounds (14). Sniper: fast round with a long streak (30). Cannon: a cannonball (7) that arcs through the air with a shadow on the ground. If the target dies first, a bullet fizzles, but a cannonball still lands and splashes (splash is now centered where the ball lands). Drawn above enemies; cleared on Restart. |
| X-3 | Western background music | Done | Original desert-western ambience, synthesized live: twangy plucked guitar (Karplus-Strong strings) with tremolo, a canyon reverb and long echo, a low drone under each chord, and a lonesome lead line with string bends, in E minor (Em–C–Am–B7–Em–D–C–B7). In game it is the faster version (84 bpm) with rolling arpeggios, a heartbeat drum and a shaker; the lead plays every other time through. Starts with the game, stops on Game Over, restarts on Restart. Keeps playing while paused. **Menu music** on the title / Settings / How to Play screens: the same band slow and spacious (60 bpm): a strum opening each chord, a few lazy picked notes and the lead; it hands off to the gameplay music when Start is pressed. |
| X-4 | More sound effects | Done | All synthesized in `src/core/soundFX.js` (Web Audio, no sound files): a shot per tower (revolver, Gatling, cannon, sniper), place / upgrade / sell, enemy killed, Dynamite explosion, enemy escaped, wave start bugle, wave cleared jingle, Game Over. Repeated sounds are rate-limited so rapid fire and big waves stay listenable. Audio starts on the first click (browser autoplay rules). Title screen: a continuous **wind** loop (a low rumble and a thin whistle that swell in random gusts every ~2 s) and a rising **gust** whoosh each time a tumbleweed rolls in. Because browsers block sound until the player interacts, the menu music and wind start with the first click or key press, which the title splash asks for. |
| X-5 | Game speed control | Done | A speed button left of the Pause button cycles **1x → 2x → 3x** (`src/game/speedButton.js`). Faster speeds run the game logic 2 or 3 times per frame, so movement, spawns, and tower fire all speed up evenly. Restart returns to 1×. 5× was dropped by design. Measured: a full round-14 wave (365 enemies) with 12 towers runs at 20 ms per frame at 3× (about 50 FPS). |

---

## 4. Technical Requirements

| ID | Requirement | Status | Notes |
|---|---|---|---|
| T-1 | Built with p5.js and JavaScript | Done | p5.js 1.11.10 from the jsDelivr CDN, plain JavaScript (no build step) |
| T-2 | Developed in VS Code | Done | `.vscode/settings.json` opens `index.html` in Live Preview |
| T-3 | Runs from a web server | Done | Must be served over HTTP (Live Preview, `python -m http.server`, or GitHub Pages). Opening the file directly blocks the images. |
| T-4 | Entry point | Done | `index.html` → `src/screens/startPage.js` → `src/game/map.js` |

---

## 5. Known Issues

1. **Unused assets:** `assets/screens/gameover.png`.
