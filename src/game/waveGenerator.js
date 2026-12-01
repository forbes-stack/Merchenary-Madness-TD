// ============================================================================
// BALANCE: every number worth tweaking between playtests, in one place.
// All rounds are the round shown on the HUD (the first wave is Round 1).
// ============================================================================
const BALANCE = {
  // --- Player ---
  startGold: 150,
  startHealth: 100,
  healthLostPerEscape: 10,   // every enemy type that reaches the end of the trail
  waveClearBase: 25,         // round-clear bonus = base + perRound x round ($30, $35, $40...)
  waveClearPerRound: 5,
  firstSlotFee: 10,          // +1 Tower Slot: first one costs this...
  slotFeeGrowth: 1.4,        // ...and each one after costs 40% more ($10, $14, $20, $27, $38...)
  sellRefund: 0.75,          // selling a tower returns this share of everything spent on it

  // --- Wave size ---
  // Bandits and Runners: `start` enemies in `firstRound`, then each later round adds
  // the `growth` of the first [untilRound, perRound] entry that round falls in.
  bandit: { firstRound: 1, start: 5, growth: [[4, 3], [8, 5], [Infinity, 10]] }, // 5, 8, 11, 14 | 19, 24, 29, 34 | 44, 54...
  runner: { firstRound: 4, start: 5, growth: [[8, 5], [Infinity, 15]] },         // 5 | 10, 15, 20, 25 | 40, 55...

  // Brutes and the special outlaws grow on the Tank curve once they show up:
  // 1, 2, 3, 4, 5, 6, 8, 10, 14... (k = rounds since first appearance, see tankCurve)
  brute: { firstRound: 2, multiplier: 1.5 },  // Brutes get 1.5x that curve, rounded up: 2, 3, 5, 6, 8...
  specials: [                                 // [enemy class, first round]
    ['dynamiteEnemy', 8],
    ['ghostEnemy', 11],
    ['ironcladEnemy', 14],
  ],

  // --- Spawn pace ---
  spawn: { firstInterval: 57, fasterPerRound: 3, minInterval: 10 }, // frames between spawns (60 = 1 s)

  // --- Stat boosts ---
  // From `firstRound`, and again every `every` rounds after it, enemies gain another
  // +health / +speed (fractions of their base stats). Speed never goes past maxSpeed x base.
  boost: { firstRound: 7, every: 5, health: 0.5, speed: 0.3, maxSpeed: 3 }, // rounds 7, 12, 17...
};

class WaveManager {
  // Enemy type string (used in spawn queues) -> class.
  // A function so it reads the classes when called, after every enemy script has loaded.
  static ENEMY_CLASSES() {
    return {
      basicEnemy, tankEnemy, fastEnemy,
      dynamiteEnemy, ghostEnemy, ironcladEnemy,
    };
  }

  /**
   * @param {Path} path - The path object enemies will follow.
   */
  constructor(path) {
    // We store the raw points from the path object,
    // as the new Enemy classes expect the path array.
    this.pathPoints = path.points;

    this.activeEnemies = [];
    this.spawnQueue = []; // Enemies waiting to spawn this wave
    this.spawning = false;
    this.spawnTimer = 0; // Frames between spawns
    this.spawnInterval = BALANCE.spawn.firstInterval; // frames between spawns, set per wave
  }

  /**
   * The Tank's growth curve, by how many rounds an enemy type has been around
   * (k = 1 in its first round): 1, 2, 3, then 3 + 1.5^(k-3) → 4, 5, 6, 8, 10, 14...
   */
  tankCurve(k) {
    if (k <= 0) return 0;
    if (k <= 3) return k;
    return 3 + Math.floor(Math.pow(1.5, k - 3));
  }

  /** Count for a BALANCE.bandit / BALANCE.runner style entry in `round`. */
  growthCount(spec, round) {
    if (round < spec.firstRound) return 0;
    let count = spec.start;
    for (let r = spec.firstRound + 1; r <= round; r++) {
      count += spec.growth.find(([untilRound]) => r <= untilRound)[1];
    }
    return count;
  }

  /** How many stat boosts enemies get in `round` (0 before BALANCE.boost.firstRound). */
  boostTier(round) {
    const b = BALANCE.boost;
    return round < b.firstRound ? 0 : 1 + Math.floor((round - b.firstRound) / b.every);
  }

  /** Frames between spawns in `round`. */
  spawnIntervalFor(round) {
    const s = BALANCE.spawn;
    return Math.max(s.minInterval, s.firstInterval - s.fasterPerRound * (round - 1));
  }

  /** How many of each enemy type a round's wave has: { basicEnemy: 5, ... } */
  waveCounts(round) {
    const counts = {
      basicEnemy: this.growthCount(BALANCE.bandit, round),
      tankEnemy: Math.ceil(this.tankCurve(round - BALANCE.brute.firstRound + 1) * BALANCE.brute.multiplier),
      fastEnemy: this.growthCount(BALANCE.runner, round),
    };
    for (const [type, firstRound] of BALANCE.specials) {
      counts[type] = this.tankCurve(round - firstRound + 1);
    }
    return counts;
  }

  /**
   * Generates a new wave (a shuffled spawn queue) for a HUD round.
   */
  generateWave(round) {
    this.spawnInterval = this.spawnIntervalFor(round);

    let waveEnemies = [];
    for (const [type, count] of Object.entries(this.waveCounts(round))) {
      for (let i = 0; i < count; i++) waveEnemies.push(type);
    }

    // Fisher-Yates shuffle so enemy types are mixed instead of arriving in blocks
    for (let i = waveEnemies.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [waveEnemies[i], waveEnemies[j]] = [waveEnemies[j], waveEnemies[i]];
    }

    console.log(`Round ${round}: ${waveEnemies.length} enemies, one every ${this.spawnInterval} frames.`);

    // reverse the array so we can efficiently .pop() from the end
    return waveEnemies.reverse();
  }

  /**
   * Kicks off the wave spawning process.
   * @param {InfoTracker} infoTracker - Used to get the current round number.
   */
  startWave(infoTracker) {
    if (this.spawning || this.spawnQueue.length > 0) return;

    this.spawnQueue = this.generateWave(infoTracker.round);

    // Waves can overlap (Start Wave is allowed early), so each wave counts its own
    // enemies not yet killed or escaped; every enemy keeps a reference to its wave.
    // Tier = how many stat boosts this wave's enemies get (see BALANCE.boost)
    this.currentWave = {
      remaining: this.spawnQueue.length,
      tier: this.boostTier(infoTracker.round),
      round: infoTracker.round, // HUD round, for the wave-clear bonus
    };

    this.spawning = true;
    this.spawnTimer = 0; // Spawn first enemy immediately
  }

  /**
   * Main update loop. Called every frame by sketch.js.
   * @param {InfoTracker} infoTracker - Used to give money, take lives, and advance rounds.
   */
  update(infoTracker) {
    if (infoTracker.isGameOver) {
      this.activeEnemies = [];
      this.spawnQueue = [];
      return;
    }

    // 1. Update all active enemies
    for (let i = this.activeEnemies.length - 1; i >= 0; i--) {
      let enemy = this.activeEnemies[i];
      enemy.update(infoTracker);

      if (!enemy.alive) {
        this.activeEnemies.splice(i, 1);

        // Explosive enemies burst into smaller ones when killed (not when they escape).
        // The children join the same wave, so its payout waits for them too.
        if (enemy.killed && typeof enemy.splitOnDeath === "function") {
          sfx.play('explode');
          if (typeof stunTowersInBlast === "function") stunTowersInBlast(enemy);
          for (let child of enemy.splitOnDeath()) {
            this.applyTierBoost(child, enemy.wave ? enemy.wave.tier : 0);
            child.wave = enemy.wave;
            if (enemy.wave) enemy.wave.remaining++;
            this.activeEnemies.push(child);
          }
        }

        this.enemyGone(enemy.wave, infoTracker);
      }
    }

    // 2. Spawning logic
    if (this.spawning) {
      this.spawnTimer--;

      if (this.spawnTimer <= 0 && this.spawnQueue.length > 0) {
        let enemyType = this.spawnQueue.pop(); // Get next enemy type (string)

        // Create the new Enemy instance based on its type
        const EnemyClass = WaveManager.ENEMY_CLASSES()[enemyType];
        let newEnemy = EnemyClass ? new EnemyClass(this.pathPoints) : null;

        if (newEnemy) {
            this.applyTierBoost(newEnemy, this.currentWave.tier);
            newEnemy.wave = this.currentWave;
            this.activeEnemies.push(newEnemy);
        } else {
            // Unknown type: don't leave the wave waiting on an enemy that never spawned
            this.enemyGone(this.currentWave, infoTracker);
        }

        // Reset timer for next spawn
        this.spawnTimer = this.spawnInterval;
      }

      // If spawn queue is empty, we are done spawning this wave
      if (this.spawnQueue.length === 0) {
        this.spawning = false;
        this.waitingForPlayer = true;
      }
    }
  }

  /**
   * Stat boosts (BALANCE.boost): each tier adds +health and +speed, speed capped at
   * maxSpeed x base so enemies don't fly off the map.
   */
  applyTierBoost(enemy, tier) {
    if (!tier || tier <= 0) return;

    const b = BALANCE.boost;
    const hpMultiplier = 1 + tier * b.health;
    const spdMultiplier = Math.min(1 + tier * b.speed, b.maxSpeed);

    enemy.maxHealth = Math.floor(enemy.maxHealth * hpMultiplier);
    enemy.health = enemy.maxHealth; // Reset current health to new max
    enemy.speed = enemy.speed * spdMultiplier;
  }

  /**
   * An enemy from `wave` was killed or escaped. Pays the round bonus
   * once the whole wave is gone.
   */
  enemyGone(wave, infoTracker) {
    if (!wave) return;
    wave.remaining--;
    if (wave.remaining === 0) {
      infoTracker.waveCleared(wave.round);
    }
  }

  startNextWave(infoTracker) {
    if (this.waitingForPlayer) {
      this.waitingForPlayer = false;
      infoTracker.nextRound();
      sfx.play('waveStart');
      this.startWave(infoTracker);
    }
  }

  /**
   * Main draw loop. Called every frame by sketch.js.
   */
  draw() {
    for (let enemy of this.activeEnemies) {
      enemy.draw();
    }
  }
}
