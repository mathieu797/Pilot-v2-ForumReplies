import { SHIP_SHAPES } from './ships.js';

export const TAU = Math.PI * 2;
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ---------------- décor ---------------- */

export class Star {
  constructor(w, h, spread) {
    this.w = w;
    this.h = h;
    this.reset(spread);
  }

  reset(spread) {
    this.x = Math.random() * this.w;
    this.y = spread ? Math.random() * this.h : -6;
    this.z = rand(0.2, 1);
    this.size = 0.6 + this.z * 1.6;
    this.speed = 18 + this.z * 150;
    this.warm = Math.random() < 0.22;
  }

  update(dt) {
    this.y += this.speed * dt;
    if (this.y > this.h + 8) this.reset(false);
  }

  draw(ctx) {
    ctx.globalAlpha = 0.22 + this.z * 0.6;
    ctx.fillStyle = this.warm ? '#ffd9e6' : this.z > 0.7 ? '#c9b8ff' : '#8fdcff';
    ctx.fillRect(this.x, this.y, this.size, this.size + this.z * 2.5);
    ctx.globalAlpha = 1;
  }
}

/* ---------------- vaisseau ---------------- */

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = 13;
    this.speed = 560;
    this.fireCd = 0;
    this.invuln = 0;
    this.tilt = 0;
    this.thrust = 0;
    this.invincible = 0;
    this.multi = 0;
    this.skinId = 'spectre';
    this.hull = '#0b2a33';
    this.glow = '#7ff3ff';
    this.cockpit = '#bff8ff';
    this.trail = '140,245,255';
  }

  setSkin(skin) {
    this.skinId = skin.id;
    this.hull = skin.hull;
    this.glow = skin.glow;
    this.cockpit = skin.cockpit;
    this.trail = skin.trail;
  }

  update(dt, input, w, h) {
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.multi > 0) this.multi -= dt;

    const pad = 24;

    if (input.pointerActive) {
      const k = Math.min(1, dt * 16);
      const nx = this.x + (input.pointer.x - this.x) * k;
      const ny = this.y + (input.pointer.y - this.y) * k;
      this.tilt += ((nx - this.x) * 0.06 - this.tilt) * Math.min(1, dt * 14);
      this.x = nx;
      this.y = ny;
      this.thrust = 0.6;
    } else {
      let dx = 0;
      let dy = 0;
      if (input.has('left')) dx -= 1;
      if (input.has('right')) dx += 1;
      if (input.has('up')) dy -= 1;
      if (input.has('down')) dy += 1;
      if (dx || dy) {
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
      }
      this.x += dx * this.speed * dt;
      this.y += dy * this.speed * dt;
      this.tilt += (dx * 0.5 - this.tilt) * Math.min(1, dt * 12);
      this.thrust = Math.min(1, Math.abs(dy) + Math.abs(dx) * 0.4);
    }

    this.x = clamp(this.x, pad, w - pad);
    this.y = clamp(this.y, pad + 12, h - pad);
  }

  draw(ctx, t) {
    if (this.invincible > 0) {
      const pulse = 0.75 + Math.sin(t * 0.012) * 0.25;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.globalAlpha = 0.3 + pulse * 0.4;
      ctx.strokeStyle = this.glow;
      ctx.lineWidth = 2;
      ctx.shadowColor = this.glow;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + pulse * 4, 0, TAU);
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    const blink = this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt * 0.5);
    ctx.globalAlpha = blink ? 0.3 : 1;

    const flame = 9 + Math.sin(t * 0.02) * 3 + this.thrust * 9;
    const grad = ctx.createLinearGradient(0, 9, 0, 9 + flame);
    grad.addColorStop(0, `rgba(${this.trail},0.95)`);
    grad.addColorStop(1, `rgba(${this.trail},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.lineTo(5, 9);
    ctx.lineTo(0, 9 + flame);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = this.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = this.hull;
    ctx.strokeStyle = this.glow;
    ctx.lineWidth = 2;
    (SHIP_SHAPES[this.skinId] || SHIP_SHAPES.spectre)(ctx, this, t);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

/* ---------------- projectiles ---------------- */

export class Bullet {
  constructor(x, y, vx = 0, vy = -960, opts = {}) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.r = opts.r !== undefined ? opts.r : 3.5;
    this.dmg = opts.dmg !== undefined ? opts.dmg : 1;
    this.life = opts.life !== undefined ? opts.life : 2;
    this.color = opts.color || '#8ef7ff';
    this.len = opts.len !== undefined ? opts.len : 8;
    this.wid = opts.wid !== undefined ? opts.wid : 2.6;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  draw(ctx) {
    const angle = Math.atan2(this.vy, this.vx) + Math.PI / 2;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.wid, this.len, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

export class EnemyBullet {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.r = 6;
    this.life = 6;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  draw(ctx) {
    ctx.save();
    ctx.shadowColor = '#ff5a7a';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffd0d9';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/* ---------------- ennemis ---------------- */

export class Rock {
  constructor(w, wave) {
    this.kind = 'rock';
    this.r = rand(13, 30) * (1 + Math.min(0.45, wave * 0.035));
    this.x = rand(this.r + 12, Math.max(this.r + 13, w - this.r - 12));
    this.y = -this.r - 12;
    this.vy = rand(70, 125) + wave * 6;
    this.vx = rand(-45, 45);
    this.rot = rand(0, TAU);
    this.vr = rand(-1.7, 1.7);
    this.maxHp = Math.max(1, Math.ceil(this.r / 13));
    this.hp = this.maxHp;
    this.value = 10 + Math.round(this.r * 0.6);
    this.color = '#a98bff';
    this.hurt = 0;
    this.dead = false;
    this.pts = [];
    const n = Math.floor(rand(7, 10));
    for (let i = 0; i < n; i += 1) this.pts.push(rand(0.74, 1.16));
  }

  update(dt, player, game) {
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    this.rot += this.vr * dt;
    if (this.x < this.r && this.vx < 0) this.vx *= -1;
    if (this.x > game.w - this.r && this.vx > 0) this.vx *= -1;
    if (this.hurt > 0) this.hurt -= dt;
  }

  draw(ctx) {
    const hurt = this.hurt > 0;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);

    ctx.beginPath();
    const n = this.pts.length;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const r = this.r * this.pts[i];
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = hurt ? 'rgba(255,255,255,0.92)' : 'rgba(52,34,96,0.9)';
    ctx.strokeStyle = hurt ? '#ffffff' : this.color;
    ctx.lineWidth = 2;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = hurt ? 28 : 14;
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(169,139,255,0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-this.r * 0.3, -this.r * 0.2);
    ctx.lineTo(this.r * 0.25, this.r * 0.1);
    ctx.lineTo(-this.r * 0.1, this.r * 0.45);
    ctx.stroke();
    ctx.restore();
  }
}

export class Hunter {
  constructor(w, wave) {
    this.kind = 'hunter';
    this.r = 15;
    this.x = rand(60, Math.max(61, w - 60));
    this.y = -32;
    this.maxHp = 3;
    this.hp = this.maxHp;
    this.value = 25;
    this.color = '#ff7a9c';
    this.hurt = 0;
    this.dead = false;
    this.rot = 0;
    this.spin = 0;
    this.wobble = rand(0, TAU);
    this.speed = 92 + wave * 7;
    this.cd = rand(1.1, 2.1);
  }

  update(dt, player, game) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const d = Math.hypot(dx, dy) || 1;

    this.wobble += dt * 3;
    this.x += (dx / d) * this.speed * dt + Math.cos(this.wobble) * 34 * dt;
    this.y += Math.max(0, dy / d) * this.speed * dt;
    this.spin += dt * 1.4;
    if (this.hurt > 0) this.hurt -= dt;

    this.cd -= dt;
    if (this.cd <= 0 && this.y > 40 && this.y < game.h - 140) {
      this.cd = rand(1.5, 2.6);
      game.enemyShoot(this, player);
    }
  }

  draw(ctx) {
    const hurt = this.hurt > 0;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.spin) * 0.4);

    ctx.shadowColor = this.color;
    ctx.shadowBlur = hurt ? 28 : 16;
    ctx.fillStyle = hurt ? '#ffffff' : 'rgba(72,20,42,0.92)';
    ctx.strokeStyle = hurt ? '#ffffff' : this.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU - Math.PI / 2;
      const r = i % 2 === 0 ? this.r : this.r * 0.62;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = hurt ? '#ffffff' : '#ffd7e2';
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/* ---------------- effets ---------------- */

export class Particle {
  constructor(x, y, opts = {}) {
    const angle = opts.angle !== undefined ? opts.angle : rand(0, TAU);
    const speed = opts.speed !== undefined ? opts.speed : rand(40, 260);
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = opts.life !== undefined ? opts.life : rand(0.35, 0.9);
    this.max = this.life;
    this.size = opts.size !== undefined ? opts.size : rand(1.5, 3.6);
    this.color = opts.color || '#9ef';
    this.drag = opts.drag !== undefined ? opts.drag : 2.2;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const f = Math.max(0, 1 - this.drag * dt);
    this.vx *= f;
    this.vy *= f;
  }

  draw(ctx) {
    const a = Math.max(0, this.life / this.max);
    const s = this.size * (0.35 + a * 0.65);
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.fillRect(this.x - s / 2, this.y - s / 2, s, s);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

export class FloatingText {
  constructor(x, y, text, color, size) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color || '#dffcff';
    this.size = size || 15;
    this.life = 0.9;
    this.max = 0.9;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 36 * dt;
  }

  draw(ctx) {
    const a = Math.max(0, this.life / this.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.font = `700 ${this.size}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 12;
    ctx.fillText(this.text, this.x, this.y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}
