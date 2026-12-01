class GatlingGunTower extends Tower {
  constructor(x, y) {
    // Pass 'gatling' as the towerType
    super(x, y, 100, 7, 0.1, 'gatling'); // <--- Updated super call
    this.maxLevel = 3; // Max level for Gatling is 3
    this.shotSound = 'gatling';
    this.radius = 20; // footprint: placement spacing + click area
  }


  draw() {

    push();
    imageMode(CENTER);

    if (!this.target) {
      this._sprite(gatlingTowerImg, this.x, this.y, 50, 80, 0, 0, 100, 0);
    } else {
      let dx = this.target.x - this.x;
      let dy = this.target.y - this.y;

      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0)
          this._sprite(gatlingTowerImg, this.x, this.y, 80, 70, 200, 0, 200, 0); // right
        else
          this._sprite(gatlingTowerImg, this.x, this.y, 80, 70, 400, 0, 225, 0); // left
      } else {
        if (dy < 0)
          this._sprite(gatlingTowerImg, this.x, this.y, 80, 70, 100, 0, 100, 0); // back
        else
          this._sprite(gatlingTowerImg, this.x, this.y, 50, 80, 0, 0, 100, 0); // front
          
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
}
