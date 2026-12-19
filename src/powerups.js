import { TAU, rand } from './entities.js';

export const POWERUPS = {
  shield: { label: 'INVINCIBLE', color: '#7ff3ff', letter: 'I', duration: 6 },
  multi: { label: 'TRIPLE TIR', color: '#ffd166', letter: 'M', duration: 10 },
  bomb: { label: 'ONDE DE CHOC', color: '#ff7a9c', letter: 'B', duration: 0 },
};

export class PowerUp {
  constructor(x, y, type) {
    this.type = type;
    this.def = POWERUPS[type];
    this.x = x;
    this.y = y;
    this.r = 15;
    this.vy = 74;
    this.phase = rand(0, TAU);
    this.rot = 0;
    this.life = 9;
    this.dead = false;
  }

  update(dt) {
    this.phase += dt * 2;
    this.y += this.vy * dt;
    this.x += Math.cos(this.phase) * 26 * dt;
    this.rot += dt * 1.8;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }

  draw(ctx) {
    if (this.life < 2.5 && Math.floor(this.life * 8) % 2 === 0) return;

    const color = this.def.color;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(8,16,28,0.88)';
    ctx.beginPath();
    ctx.moveTo(0, -this.r);
    ctx.lineTo(this.r, 0);
    ctx.lineTo(0, this.r);
    ctx.lineTo(-this.r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = color;
    ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillText(this.def.letter, 0, 1);
    ctx.restore();
  }
}
