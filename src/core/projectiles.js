// projectiles.js
// Shots in flight. A tower fires a projectile at its target; it homes in on the
// target and deals the tower's damage when it arrives (Tower.applyDamage). If the
// target dies first, the shot flies on to where it last was and fizzles there,
// except a cannonball, which still explodes and splashes.
// Call projectiles.update() once per game step and projectiles.draw() once per frame.

class Projectiles {
  // Per tower type: speed in px per game step, and how the shot looks
  static STYLES = {
    basic:   { speed: 12, kind: "bullet", size: 3,   trail: 9,  color: [255, 214, 120] }, // revolver round
    gatling: { speed: 14, kind: "bullet", size: 2.8, trail: 7,  color: [255, 240, 170] }, // small, fast stream
    sniper:  { speed: 30, kind: "bullet", size: 2,   trail: 28, color: [235, 245, 255] }, // long streak
    cannon:  { speed: 7,  kind: "ball",   size: 11,  trail: 0,  color: [35, 30, 28] },    // lobbed cannonball
  };
  static MUZZLE_RISE = 10; // shots leave from about gun height, not the tower's feet
  static MAX_LIFE = 180;   // safety: a shot that somehow never arrives is dropped

  constructor() {
    this.items = [];
  }

  fire(tower, target) {
    const style = Projectiles.STYLES[tower.towerType] || Projectiles.STYLES.basic;
    const x = tower.x;
    const y = tower.y - Projectiles.MUZZLE_RISE;
    this.items.push({
      tower, target, style,
      x, y, prevX: x, prevY: y,
      aimX: target.x, aimY: target.y, // last known target position
      startDist: Math.max(1, Math.hypot(target.x - x, target.y - y)),
      traveled: 0,
      life: Projectiles.MAX_LIFE,
    });
  }

  update(allEnemies, info) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      if (p.target && p.target.alive) {
        p.aimX = p.target.x;
        p.aimY = p.target.y;
      }
      const dx = p.aimX - p.x;
      const dy = p.aimY - p.y;
      const d = Math.hypot(dx, dy);
      p.prevX = p.x;
      p.prevY = p.y;

      if (d <= p.style.speed || --p.life <= 0) {
        this._impact(p, allEnemies, info);
        this.items.splice(i, 1);
        continue;
      }
      p.x += (dx / d) * p.style.speed;
      p.y += (dy / d) * p.style.speed;
      p.traveled += p.style.speed;
    }
  }

  _impact(p, allEnemies, info) {
    const hitTarget = p.target && p.target.alive ? p.target : null;
    const isBall = p.style.kind === "ball";
    // a bullet whose target is already gone just fizzles
    if (!hitTarget && !isBall) return;

    p.tower.applyDamage(hitTarget, allEnemies, info, p.aimX, p.aimY);
    if (isBall) effects.explosion(p.aimX, p.aimY, p.tower.splashRadius || 0);
    else effects.hit(p.aimX, p.aimY, p.style.color);
  }

  draw() {
    if (this.items.length === 0) return;
    const ctx = drawingContext;
    ctx.save();
    ctx.lineCap = "round";
    for (const p of this.items) {
      const s = p.style;
      if (s.kind === "ball") {
        // the ball arcs up and comes down on its target; its shadow stays on the ground
        const progress = p.traveled / (p.traveled + Math.hypot(p.aimX - p.x, p.aimY - p.y));
        const lift = Math.sin(Math.PI * progress) * Math.min(45, p.startDist * 0.3);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 10, s.size * 0.6, s.size * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgb(${s.color.join(",")})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y - lift, s.size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)"; // glint
        ctx.beginPath();
        ctx.arc(p.x - s.size * 0.15, p.y - lift - s.size * 0.15, s.size * 0.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // a bright head with a fading streak behind it, pointing along its flight
        const vx = p.x - p.prevX;
        const vy = p.y - p.prevY;
        const v = Math.hypot(vx, vy) || 1;
        const tail = Math.min(s.trail, p.traveled);
        const tx = p.x - (vx / v) * tail;
        const ty = p.y - (vy / v) * tail;
        const [r, g, b] = s.color;
        const grad = ctx.createLinearGradient(tx, ty, p.x, p.y);
        grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0.85)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, s.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  clear() {
    this.items = [];
  }
}

const projectiles = new Projectiles();
