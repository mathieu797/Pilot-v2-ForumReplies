import {
  Player, Bullet, Rock, Hunter, EnemyBullet, Particle, Star, FloatingText, rand, clamp,
} from './entities.js';
import { Input } from './input.js';
import { Audio } from './audio.js';

const BEST_KEY = 'neondrift.best';
const WAVE_TIME = 18;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.audio = new Audio();

    this.ui = {
      hud: document.getElementById('hud'),
      score: document.getElementById('score'),
      best: document.getElementById('best'),
      wave: document.getElementById('wave'),
      combo: document.getElementById('combo'),
      lives: document.getElementById('lives'),
      menu: document.getElementById('menu'),
      menuBest: document.getElementById('menuBest'),
      gameover: document.getElementById('gameover'),
      finalScore: document.getElementById('finalScore'),
      finalSub: document.getElementById('finalSub'),
      record: document.getElementById('record'),
      paused: document.getElementById('paused'),
    };

    this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    this.state = 'menu';
    this.dpr = 1;
    this.w = 900;
    this.h = 600;
    this.stars = [];
    this.banner = { text: '', life: 0 };
    this.shake = 0;
    this.flash = 0;

    this.resize();
    this.reset();

    this.input.onPause = () => this.togglePause();
    document.getElementById('playBtn').addEventListener('click', () => this.start());
    document.getElementById('retryBtn').addEventListener('click', () => this.start());
    document.getElementById('resumeBtn').addEventListener('click', () => this.togglePause());
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.togglePause();
    });

    this.updateMenu();
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  /* ---------------- dimensionnement ---------------- */

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, Math.round(rect.width) || 900);
    this.h = Math.max(240, Math.round(rect.height) || 600);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.initStars();
    if (this.player) {
      this.player.x = clamp(this.player.x, 24, this.w - 24);
      this.player.y = clamp(this.player.y, 36, this.h - 24);
    }
  }

  initStars() {
    const count = clamp(Math.round((this.w * this.h) / 13000), 60, 220);
    this.stars = [];
    for (let i = 0; i < count; i += 1) this.stars.push(new Star(this.w, this.h, true));
  }

  /* ---------------- cycle de partie ---------------- */

  reset() {
    this.player = new Player(this.w / 2, this.h - 90);
    this.bullets = [];
    this.ebullets = [];
    this.enemies = [];
    this.particles = [];
    this.texts = [];
    this.score = 0;
    this.lives = 3;
    this.lastLives = -1;
    this.wave = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.spawnTimer = 0.8;
    this.waveTimer = 0;
    this.elapsed = 0;
    this.kills = 0;
    this.shake = 0;
    this.flash = 0;
    this.banner = { text: '', life: 0 };
  }

  start() {
    this.audio.init();
    this.reset();
    this.state = 'playing';
    this.ui.menu.hidden = true;
    this.ui.gameover.hidden = true;
    this.ui.paused.hidden = true;
    this.ui.hud.hidden = false;
    this.ui.record.hidden = true;
    this.syncHud();
    this.showBanner('VAGUE 1');
    this.last = performance.now();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.ui.paused.hidden = false;
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.ui.paused.hidden = true;
      this.last = performance.now();
    }
  }

  gameOver() {
    this.state = 'over';
    this.ui.hud.hidden = true;
    this.ui.finalScore.textContent = this.score;
    this.ui.finalSub.textContent = `Vague ${this.wave} · ${this.kills} détruit${this.kills > 1 ? 's' : ''}`;
    this.ui.gameover.hidden = false;

    if (this.score > this.best) {
      this.best = this.score;
      localStorage.setItem(BEST_KEY, String(this.best));
      this.ui.record.hidden = false;
    }
    this.updateMenu();
    this.audio.gameOver();
  }

  updateMenu() {
    this.ui.menuBest.textContent = this.best;
    if (this.ui.best) this.ui.best.textContent = this.best;
  }

  syncHud() {
    this.ui.score.textContent = this.score;
    this.ui.best.textContent = Math.max(this.best, this.score);
    this.ui.wave.textContent = `VAGUE ${this.wave}`;

    if (this.lives !== this.lastLives) {
      this.ui.lives.innerHTML = '<span class="life"></span>'.repeat(Math.max(0, this.lives));
      this.lastLives = this.lives;
    }

    if (this.combo > 1) {
      this.ui.combo.hidden = false;
      this.ui.combo.textContent = `x${this.combo}`;
    } else {
      this.ui.combo.hidden = true;
    }
  }

  showBanner(text) {
    this.banner = { text, life: 1.7 };
  }

  /* ---------------- boucle ---------------- */

  loop(t) {
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000));
    this.last = t;
    this.update(dt);
    this.render(t);
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  }

  update(dt) {
    for (const s of this.stars) s.update(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3.2);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    if (this.banner.life > 0) this.banner.life -= dt;

    for (const p of this.particles) p.update(dt);
    if (this.particles.length) this.particles = this.particles.filter((p) => p.life > 0);

    for (const ft of this.texts) ft.update(dt);
    if (this.texts.length) this.texts = this.texts.filter((ft) => ft.life > 0);

    if (this.state !== 'playing') return;

    this.elapsed += dt;

    this.waveTimer += dt;
    if (this.waveTimer >= WAVE_TIME) {
      this.waveTimer = 0;
      this.wave += 1;
      this.showBanner(`VAGUE ${this.wave}`);
      this.audio.wave();
      this.syncHud();
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.syncHud();
      }
    }

    this.player.update(dt, this.input, this.w, this.h);
    if (this.input.firing && this.player.fireCd <= 0) this.shoot();

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnEnemy();
      const base = Math.max(0.3, 0.95 - this.wave * 0.07);
      this.spawnTimer = base * rand(0.75, 1.25);
    }

    for (const b of this.bullets) b.update(dt);
    this.bullets = this.bullets.filter((b) => b.y > -30 && b.life > 0);

    for (const b of this.ebullets) b.update(dt);
    this.ebullets = this.ebullets.filter((b) => (
      b.life > 0 && b.y > -40 && b.y < this.h + 40 && b.x > -40 && b.x < this.w + 40
    ));

    for (const e of this.enemies) e.update(dt, this.player, this);
    this.enemies = this.enemies.filter((e) => !e.dead && e.y < this.h + 140);

    this.collide();
  }

  shoot() {
    const p = this.player;
    if (this.wave >= 4) {
      this.bullets.push(new Bullet(p.x - 7, p.y - 16));
      this.bullets.push(new Bullet(p.x + 7, p.y - 16));
    } else {
      this.bullets.push(new Bullet(p.x, p.y - 18));
    }
    p.fireCd = 0.13;
    this.audio.shoot();
    this.particles.push(new Particle(p.x, p.y - 18, {
      angle: -Math.PI / 2 + rand(-0.5, 0.5),
      speed: rand(60, 140),
      life: 0.16,
      size: 2.4,
      color: '#8ef7ff',
    }));
  }

  spawnEnemy() {
    const hunterChance = this.wave >= 3 ? Math.min(0.45, 0.1 + this.wave * 0.04) : 0;
    if (Math.random() < hunterChance) this.enemies.push(new Hunter(this.w, this.wave));
    else this.enemies.push(new Rock(this.w, this.wave));
  }

  enemyShoot(enemy, player) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = 250;
    this.ebullets.push(new EnemyBullet(enemy.x, enemy.y, (dx / d) * speed, (dy / d) * speed));
    this.audio.enemyShoot();
  }

  /* ---------------- collisions ---------------- */

  collide() {
    const p = this.player;

    for (const b of this.bullets) {
      if (b.life <= 0) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const rr = e.r + b.r;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx * dx + dy * dy <= rr * rr) {
          b.life = 0;
          e.hp -= b.dmg;
          e.hurt = 0.09;
          this.burst(b.x, b.y, e.color, 5, 0.6);
          if (e.hp <= 0) {
            e.dead = true;
            this.onKill(e);
          } else {
            this.audio.hit();
          }
          break;
        }
      }
    }

    for (const b of this.ebullets) {
      if (b.life <= 0) continue;
      const rr = p.r + b.r;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (dx * dx + dy * dy <= rr * rr) {
        b.life = 0;
        this.hitPlayer();
        break;
      }
    }

    for (const e of this.enemies) {
      if (e.dead) continue;
      const rr = e.r + p.r * 0.85;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy <= rr * rr) {
        e.hp -= 2;
        if (e.hp <= 0) {
          e.dead = true;
          this.onKill(e);
        }
        this.hitPlayer();
        break;
      }
    }
  }

  onKill(e) {
    this.kills += 1;
    if (this.comboTimer > 0) this.combo = Math.min(5, this.combo + 1);
    else this.combo = 1;
    this.comboTimer = 2.2;

    const gained = Math.round(e.value * this.combo);
    this.score += gained;

    const color = e.kind === 'hunter' ? '#ffb3c6' : '#c9b8ff';
    this.explode(e.x, e.y, e.color, e.kind === 'hunter' ? 26 : 18, e.kind === 'hunter' ? 1.3 : 1);
    this.texts.push(new FloatingText(e.x, e.y - e.r, `+${gained}`, color, 15));
    this.shake = Math.min(1, this.shake + (e.kind === 'hunter' ? 0.5 : 0.32));
    this.audio.explode();
    this.syncHud();
  }

  hitPlayer() {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'playing') return;

    this.lives -= 1;
    p.invuln = 1.8;
    this.shake = 1;
    this.flash = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.explode(p.x, p.y, '#7ff3ff', 30, 1.5);
    this.audio.hurt();
    this.syncHud();

    if (this.lives <= 0) {
      this.explode(p.x, p.y, '#ff7a9c', 40, 2);
      this.gameOver();
    }
  }

  burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push(new Particle(x, y, {
        speed: rand(30, 150) * power,
        life: rand(0.15, 0.4),
        size: rand(1.2, 2.6),
        color,
      }));
    }
  }

  explode(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push(new Particle(x, y, {
        speed: rand(40, 260) * power,
        life: rand(0.3, 0.85),
        size: rand(1.6, 3.8),
        color: i % 3 === 0 ? '#ffffff' : color,
      }));
    }
    this.particles.push(new Particle(x, y, {
      speed: 0,
      life: 0.28,
      size: 34 * power,
      color,
      drag: 0,
    }));
  }

  /* ---------------- rendu ---------------- */

  render(t) {
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.w, this.h);

    const bg = ctx.createRadialGradient(
      this.w / 2, this.h * 0.78, 30,
      this.w / 2, this.h * 0.5, Math.max(this.w, this.h) * 0.85,
    );
    bg.addColorStop(0, '#111d3a');
    bg.addColorStop(0.5, '#080d1c');
    bg.addColorStop(1, '#03050c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake * 14, (Math.random() - 0.5) * this.shake * 14);
    }

    // grille en défilement
    const gs = 84;
    ctx.strokeStyle = 'rgba(120,190,255,0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= this.w; x += gs) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, this.h);
      ctx.stroke();
    }
    const off = (this.elapsed * 55) % gs;
    for (let y = off - gs; y <= this.h; y += gs) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(this.w, y + 0.5);
      ctx.stroke();
    }

    for (const s of this.stars) s.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    for (const b of this.ebullets) b.draw(ctx);
    if (this.state !== 'over') this.player.draw(ctx, t);
    for (const p of this.particles) p.draw(ctx);
    for (const ft of this.texts) ft.draw(ctx);

    ctx.restore();

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,60,90,${(this.flash * 0.32).toFixed(3)})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    if (this.banner.life > 0) {
      const a = Math.min(1, this.banner.life / 0.45);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = '700 34px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = '#dffcff';
      ctx.shadowColor = '#7ff3ff';
      ctx.shadowBlur = 26;
      ctx.fillText(this.banner.text, this.w / 2, this.h * 0.26);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }
}
