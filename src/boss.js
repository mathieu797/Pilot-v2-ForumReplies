import { TAU } from './entities.js';

export class Boss {
  constructor(w, index) {
    this.kind = 'boss';
    this.index = index;
    this.r = 54;
    this.x = w / 2;
    this.y = -90;
    this.targetY = 136;
    this.maxHp = 60 + (index - 1) * 45;
    this.hp = this.maxHp;
    this.color = '#ff5a7a';
    this.hurt = 0;
    this.dead = false;
    this.t = 0;
    this.dir = 1;
    this.cd = 1.8;
    this.phase = 0;
  }

  update(dt, player, game) {
    this.t += dt;

    if (this.y < this.targetY) {
      this.y = Math.min(this.targetY, this.y + 95 * dt);
      return;
    }

    const speed = 70 + this.index * 9;
    this.x += this.dir * speed * dt;
    const pad = this.r + 8;
    if (this.x < pad) {
      this.x = pad;
      this.dir = 1;
    }
    if (this.x > game.w - pad) {
      this.x = game.w - pad;
      this.dir = -1;
    }

    if (this.hurt > 0) this.hurt -= dt;

    this.cd -= dt;
    if (this.cd <= 0) {
      this.cd = Math.max(0.7, 1.7 - this.index * 0.15);
      this.phase += 1;
      game.bossFire(this, player);
    }
  }

  draw(ctx) {
    const hurt = this.hurt > 0;
    const pulse = 0.85 + Math.sin(this.t * 4) * 0.15;

    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.r * 1.45 * pulse, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.shadowColor = this.color;
    ctx.shadowBlur = hurt ? 42 : 26;
    ctx.fillStyle = hurt ? '#ffffff' : '#2a0d18';
    ctx.strokeStyle = hurt ? '#ffffff' : this.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU - Math.PI / 2;
      const rr = i % 2 === 0 ? this.r : this.r * 0.76;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 12;
    ctx.fillStyle = hurt ? '#ffffff' : this.color;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * this.r * 0.72, this.r * 0.28, 9, 0, TAU);
      ctx.fill();
    }

    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffd7e2';
    ctx.beginPath();
    ctx.ellipse(0, -6, 13 * pulse, 9 * pulse, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3a0d18';
    ctx.beginPath();
    ctx.ellipse(0, -6, 4, 7, 0, 0, TAU);
    ctx.fill();

    ctx.restore();
  }
}
