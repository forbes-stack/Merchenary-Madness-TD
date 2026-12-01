// map.js

//Backgrounds
let bg;
let uiBg;
let longBg;

let path;
let ui;
let info;
let waveManager;

let enemy1;
let enemy2;

//Buttons
let startWaveButton;
let pauseButton;      // pause icon button
let speedButton;      // 1x / 2x / 3x speed button (speedButton.js)
let gameSpeed = 1;    // game steps per frame, set by speedButton
let isPaused = false; // pause flag

// Top-right controls, in canvas coordinates (filled in by mapSetup once width is known):
// Pause sits in the corner, the speed button left of it, Start Wave left of that.
let TOP_CONTROLS = null;
let settingsOpen = false; // Settings panel open from the pause menu
let tutorial;         // guided first round (tutorial.js)
let showStats = false; // FPS / entity overlay, toggled with the F key

//Icons
let gattlingIcon;
let cowboyIcon;
let cannonIcon;
let sniperIcon;
let homeIcon;         // house icon on the Quit to Title buttons

//Towers
let cowboyTower;
let sniperTowerImg;
let gatlingTowerImg;
let cannonTowerImg;

//Enemies
let fastEnemyImg;
let basicEnemyImg;
let tankEnemyImg;
let dynamiteEnemyImg;
let ghostEnemyImg;
let docEnemyImg;
let ironcladEnemyImg;



// Loads every map image, then calls onDone once all of them have finished
// (this runs after setup, so p5's preload() can't wait for us)
function mapPreload(onDone) {
  let pending = 0;
  const finished = () => {
    pending--;
    if (pending === 0 && onDone) onDone();
  };
  const load = (src) => {
    pending++;
    return loadImage(src, finished, () => {
      console.error('failed to load image', src);
      finished();
    });
  };

  //Backgrounds
  bg = load("assets/backgrounds/map.png");
  uiBg = load("assets/backgrounds/wood_panel.png");
  longBg = load("assets/backgrounds/dusty.jpg");

  //Icons
  gattlingIcon = load("assets/icons/gatling.png");
  cowboyIcon = load("assets/icons/cowboy.png");
  cannonIcon = load("assets/icons/cannon.png");
  sniperIcon = load("assets/icons/sniper.png");
  homeIcon = load("assets/icons/home.png");

  //Towers
  cowboyTower = load("assets/towers/cowboy.png");
  sniperTowerImg = load("assets/towers/sniper.png");
  gatlingTowerImg = load("assets/towers/gatling.png")
  cannonTowerImg = load("assets/towers/cannon.png")

  //Enemies
  fastEnemyImg = load("assets/enemies/runner.png");
  basicEnemyImg = load("assets/enemies/bandit.png");
  tankEnemyImg = load("assets/enemies/brute.png")

  //Special enemies (standard grid sheets, see src/enemies/gridEnemy.js)
  dynamiteEnemyImg = load("assets/enemies/dynamite.png");
  ghostEnemyImg = load("assets/enemies/ghost.png");
  docEnemyImg = load("assets/enemies/doc.png");
  ironcladEnemyImg = load("assets/enemies/ironclad.png");
}


function mapSetup() {
  createCanvas(1400, 750);
  canvasLayout.fit(); // scale the bigger map canvas to the window

  // Path (polyline points)
  path = new Path([
    { x: 220, y: 440 },
    { x: 220, y: 360 },
    { x: 135, y: 360 },
    { x: 135, y: 325 },
    { x: 100, y: 325 },
    { x: 100, y: 155 },
    { x: 410, y: 160 },
    { x: 517, y: 203 },
    { x: 649, y: 157 },
    { x: 866, y: 159 },
    { x: 864, y: 273 },
    { x: 984, y: 276 },
    { x: 986, y: 296 },
    { x: 1051, y: 299 },
    { x: 1054, y: 353 },
    { x: 1258, y: 351 },
  ]);

  // UI (drag & drop towers)
  ui = new UI(path, { bg, uiBg, 
                      gattlingIcon, 
                      cowboyIcon, 
                      cannonIcon, 
                      sniperIcon, 
                      cowboyTower,
                      sniperTowerImg,
                      gatlingTowerImg,
                      cannonTowerImg,
                      homeIcon,
                    }
                  );

  // Guided tutorial (offered until finished or skipped) and visual effects
  tutorial = new Tutorial();
  effects.clear();

  // HUD / currency / lives tracker
  // Round 0 = no wave started yet (the HUD shows it as Round 1)
  info = new InfoTracker(BALANCE.startHealth, 0);

  // Create Pause + Start Wave buttons
  const margin = 15;
  const pause = { x: width - margin - 80, y: margin, w: 80, h: 80 };
  const speed = { x: pause.x - 10 - 100, y: margin, w: 100, h: 80 };
  const startWave = { x: speed.x - 12 - 130, y: margin + 20, w: 130, h: 40 };
  TOP_CONTROLS = { pause, speed, startWave };

  createTopButtons();

  // 1x / 2x / 3x speed button, drawn on the canvas just left of the Pause button
  speedButton = new SpeedButton(speed.x, speed.y, speed.w, speed.h);

  // the strip behind the speed / Pause / Start Wave controls: no towers there,
  // and tower menus don't open underneath it
  ui.reservedRects.push({ x: startWave.x - 5, y: 0, w: width - startWave.x + 5, h: pause.y + pause.h + 10 });

  // Wave manager, but DO NOT auto-start the first wave
  waveManager = new WaveManager(path);

  // Start in "waiting for player" state so Wave 1 starts only after button press
  waveManager.waitingForPlayer = true;

  // Western music loop (stops on Game Over, starts again on Restart)
  sfx.startMusic();
}

function mapDraw() {
  background('white');

  // Show or hide Start Wave button based on WaveManager + state
  if (waveManager && waveManager.waitingForPlayer && !isPaused && !info.isGameOver &&
      !tutorial.blocksWaveStart()) {
    startWaveButton.show();
  } else {
    startWaveButton.hide();
  }

  // Pause icon should only be visible when not game over (and not over the Settings panel)
  if (pauseButton) {
    if (!info.isGameOver && !settingsOpen) pauseButton.show();
    else pauseButton.hide();
  }

  // --- Game Over state ---
  if (info && info.isGameOver) {
    // Hide buttons while game over
    startWaveButton.hide();
    if (pauseButton) pauseButton.hide();

    // Draw background like a frozen game state
    drawMapBackground();

    // Draw HUD so player still sees final stats
    info.draw(ui.placedTowers.length);

    // Draw Game Over overlay + Restart button
    ui.displayGameOver();

    // Stop updating game logic
    return;
  }

  // --- Paused, with Settings open ---
  // Only the frozen map, towers, and enemies behind the Settings panel: the game's own
  // controls (palette, tower-slot button, speed button, HUD) are left out so they can't be
  // confused with, or sit under, the Settings controls.
  if (isPaused && settingsOpen) {
    drawMapBackground();
    for (const t of ui.placedTowers) ui.drawTowerWithAura(t);
    if (waveManager) waveManager.draw();
    projectiles.draw();

    push();
    fill(0, 0, 0, 160);
    noStroke();
    rect(0, 0, width, height);
    pop();
    settingsDraw(false); // just the panels, no wood wall
    return;
  }

  // --- Paused state ---
  if (isPaused) {
    // Draw current game state without updating logic
    drawMapBackground();

    // Draw towers without updating them: pass null so t.update(...) is skipped
    ui.display(info, null, false);

    // Draw enemies at their last positions (no update)
    if (waveManager) {
      waveManager.draw();
    }
    projectiles.draw();
    effects.draw();

    // HUD
    info.draw(ui.placedTowers.length);
    speedButton.draw();

    // Pause overlay with Resume / Restart / Settings / Quit to Title
    ui.displayPauseMenu();

    return;
  }

  // --- Normal game loop ---

  // Background
  drawMapBackground();

  // Extra game steps when sped up (2x runs the game logic twice per frame)
  for (let step = 1; step < gameSpeed; step++) {
    ui.updateTowers(waveManager.activeEnemies, info);
    waveManager.update(info);
    effects.update();
  }

  // UI draws palette, placed towers, and updates towers against enemies
  ui.display(info, waveManager.activeEnemies);

  // Update and draw enemies / waves
  waveManager.update(info);
  waveManager.draw();
  projectiles.draw(); // shots in flight, above the enemies

  // Dust, floating costs, sparkles
  effects.update();
  effects.draw();

  // Tutorial prompts (after ui.display so upgrade button positions are known)
  tutorial.update(ui, info);
  tutorial.draw(ui, info);

  // HUD
  info.draw(ui.placedTowers.length);
  speedButton.draw();
  if (showStats) drawStats();
}

// Rolling average of frame times for the stats overlay
let frameTimes = [];

/**
 * Performance overlay (F key): FPS, frame time, and what's on screen.
 */
function drawStats() {
  frameTimes.push(deltaTime);
  if (frameTimes.length > 60) frameTimes.shift();
  const avgMs = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;

  const lines = [
    `FPS: ${Math.round(1000 / avgMs)}`,
    `Frame: ${avgMs.toFixed(1)} ms`,
    `Enemies: ${waveManager.activeEnemies.length}`,
    `Towers: ${ui.placedTowers.length}`,
    `Effects: ${effects.items.length}`,
    `Speed: ${gameSpeed}x`,
  ];

  push();
  rectMode(CORNER);
  fill(0, 0, 0, 170);
  noStroke();
  rect(8, 8, 150, 18 * lines.length + 12, 6);
  fill(255);
  textAlign(LEFT, TOP);
  textSize(14);
  textFont('monospace');
  lines.forEach((l, i) => text(l, 16, 14 + i * 18));
  pop();
}

/**
 * Back to the start screen. Reloading the page is the cleanest reset, since the
 * game's scripts replace the start screen's input handlers when they load.
 * Settings are saved in the browser, so they survive the reload.
 */
function quitToTitle() {
  sfx.stopMusic();
  location.reload();
}

/**
 * Map art and the bottom strip behind the palette.
 */
function drawMapBackground() {
  image(bg, 0, 0, width, height - 250);
  image(longBg, 0, height - 250, width, 250);
}

// Forward mouse events to UI so TowerDragger can do its thing
function mousePressed() {
  // If game is over, check only the restart button
  if (info && info.isGameOver) {
    ui.handleGameOverClick(restartGame, quitToTitle);
    return;
  }

  // Settings panel: its sliders/buttons are HTML controls that handle their own clicks
  if (settingsOpen) return;

  // If paused, click goes to pause menu (Resume / Restart / Settings / Quit to Title)
  if (isPaused) {
    ui.handlePauseClick(
      () => { isPaused = false; }, // resume callback
      restartGame,                 // restart callback (same as Game Over)
      quitToTitle,
      openPauseSettings
    );
    return;
  }

  // Tutorial panel buttons (Show me / Skip / Got it)
  if (tutorial.handleClick()) return;

  // 1x / 2x toggle
  if (speedButton.handleClick(mouseX, mouseY)) return;

  ui.mousePressed(info);
}

function mouseDragged() {
  if (ui.mouseDragged) ui.mouseDragged();
}

function mouseMoved() {
  if (ui.mouseMoved) ui.mouseMoved();
}

function mouseReleased() {
  ui.mouseReleased(info); // pass InfoTracker so the dragger can charge
}

// Touch: a finger works like the mouse (tap = click, drag = drag a tower).
// For touches on the canvas, returning false stops the browser from also sending
// emulated mouse events (which would click twice, e.g. buy an upgrade twice) and
// from scrolling the page. Touches on HTML buttons keep their normal behavior.
function touchOnCanvas(e) {
  return e && e.target && e.target.tagName === 'CANVAS';
}

function touchStarted(e) {
  mousePressed();
  if (touchOnCanvas(e)) return false;
}

function touchMoved(e) {
  mouseDragged();
  if (touchOnCanvas(e)) return false;
}

function touchEnded(e) {
  mouseReleased();
  if (touchOnCanvas(e)) return false;
}

/**
 * Create Pause icon + Start Wave button at the top-right area,
 * with some breathing room from the corner.
 */
function createTopButtons() {

  // --- Pause icon button (left of Start Wave) ---
  pauseButton = createButton("⏸"); // Unicode pause icon
  pauseButton.style("background-color", "#444");
  pauseButton.style("color", "white");
  pauseButton.style("border", "3px solid #222");
  pauseButton.style("border-radius", "16px");
  pauseButton.style("cursor", "pointer");
  pauseButton.mousePressed(() => {
    if (!info.isGameOver) {
      isPaused = !isPaused;
    }
  });

  // --- Start Wave button (shifted left, to the right of the icon) ---
  startWaveButton = createButton("Start Wave");

  // Styling
  startWaveButton.style("background-color", "#c97a2b");
  startWaveButton.style("color", "white");
  startWaveButton.style("border", "2px solid #603814");
  startWaveButton.style("border-radius", "8px");
  startWaveButton.style("cursor", "pointer");

  // Hook it up to WaveManager
  startWaveButton.mousePressed(() => {
    waveManager.startNextWave(info); // this will start Wave 1 the first time
  });

  // Placed in canvas coordinates; canvasLayout scales them with the canvas
  const { pause, startWave } = TOP_CONTROLS;
  canvasLayout.place(pauseButton, pause.x, pause.y, pause.w, pause.h, 40);
  canvasLayout.place(startWaveButton, startWave.x, startWave.y, startWave.w, startWave.h, 16);
}

/**
 * Restart the game back to the original starting round
 * and clear towers/enemies.
 */
function restartGame() {
  // Reset tracked info (health, gold, round, isGameOver)
  info.reset();

  // Clear towers
  ui.placedTowers = [];
  ui.selectedTower = null;

  effects.clear();
  projectiles.clear();
  tutorial.onRestart();

  // Clear pause state and go back to normal speed
  isPaused = false;
  speedButton.reset();

  // Reset WaveManager and start fresh, waiting for player again
  waveManager = new WaveManager(path);
  waveManager.waitingForPlayer = true;

  sfx.startMusic();
}

/**
 * Open the Settings panel (same one as the start screen) from the pause menu,
 * centered over the map; Back returns to the pause menu.
 */
function openPauseSettings() {
  settingsOpen = true;
  openSettings(() => { settingsOpen = false; },
    (width - SETTINGS_W) / 2, (height - SETTINGS_H) / 2);
}

// Toggle pause with the P key (still supported)
function keyPressed() {
  // stay paused while the Settings panel is open (use its Back button)
  if (settingsOpen) return;

  if (key === 'p' || key === 'P') {
    // Don’t allow pausing if game over
    if (!info.isGameOver) {
      isPaused = !isPaused;
    }
  }

  // Toggle the FPS / entity overlay with the F key
  if (key === 'f' || key === 'F') {
    showStats = !showStats;
  }
}

/**
 * A Dynamite enemy was killed and exploded at (enemy.x, enemy.y): every tower whose
 * footprint is within its stun radius is frozen for enemy.stunFrames game steps.
 * Called by WaveManager when the Dynamite splits.
 */
function stunTowersInBlast(enemy) {
  const radius = enemy.stunRadius || 0;
  if (radius <= 0 || !ui) return;
  effects.stunBlast(enemy.x, enemy.y, radius);
  let hit = false;
  for (const t of ui.placedTowers) {
    if (!t) continue;
    if (dist(enemy.x, enemy.y, t.x, t.y) <= radius + (t.radius || 0)) {
      t.stun(enemy.stunFrames);
      hit = true;
    }
  }
  if (hit) sfx.play('stun');
}
