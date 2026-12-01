class CannonTower extends Tower {
  constructor(x, y) {
    // Pass 'cannon' as the towerType
    super(x, y, 120, 30, 1.5, 'cannon'); // range, damage, rate, type
    this.maxLevel = 4;         // Max level for Cannon is 4
    this.shotSound = 'cannon';
    this.radius = 24;          // biggest footprint

    this.splashRadius = 90;    // splash damage radius around where the ball lands
  }

  /**
   * The cannonball has landed at (impactX, impactY): full damage to mainTarget (if it
   * is still alive), and splash (half damage minus 5) to other enemies near the landing
   * spot. The ball still explodes and splashes if its target died on the way.
   */
  applyDamage(mainTarget, allEnemies, infoTracker, impactX, impactY) {
    const hasTarget = mainTarget && mainTarget.alive;
    if (impactX === undefined) {
      if (!hasTarget) return;
      impactX = mainTarget.x;
      impactY = mainTarget.y;
    }

    // --- Full damage to main target ---
    if (hasTarget) mainTarget.takeDamage(this.damage, infoTracker, this);
    if (!allEnemies || !Array.isArray(allEnemies)) return;

    // --- Splash to nearby enemies (half damage minus 5) ---
    const splashDamage = Math.max(0, Math.floor(this.damage / 2) - 5);

    for (let enemy of allEnemies) {
      if (!enemy || !enemy.alive) continue;
      if (enemy === mainTarget) continue;
      if (enemy.camo) continue; // camo (Ghost) slips through the blast; only a direct hit can touch it

      if (dist(impactX, impactY, enemy.x, enemy.y) <= this.splashRadius) {
        enemy.takeDamage(splashDamage, infoTracker, this);
      }
    }
  }

draw() {

  push();
  imageMode(CENTER);

  if (!this.target) {
    this._sprite(cannonTowerImg, this.x, this.y, 50, 70, 0, 0, 100, 0);
  } else {
    let dx = this.target.x - this.x;
    let dy = this.target.y - this.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0)
        this._sprite(cannonTowerImg, this.x, this.y, 80, 80, 200, 0, 200, 0); // right
      else
        this._sprite(cannonTowerImg, this.x, this.y, 80, 80, 410, 0, 225, 0); // left
    } else {
      if (dy < 0)
        this._sprite(cannonTowerImg, this.x, this.y, 50, 60, 100, 0, 110, 0);  // back
      else
        this._sprite(cannonTowerImg, this.x, this.y, 50, 70, 0, 0, 100, 0); // front
    }
  }
    pop();
  }

  drawSelection() {
    push();
    noFill();
    stroke(255);
    strokeWeight(1);
    circle(this.x, this.y, this.range * 2);
    pop();
  }

  drawGhost() {
    push();
    noFill();
    stroke(0, 0, 200, 60);
    strokeWeight(1);
    circle(this.x, this.y, this.range * 2);
    pop();
  }
}
