import {
  Player, Bullet, Rock, Hunter, EnemyBullet, Particle, Star, FloatingText, rand, clamp,
} from './entities.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { SKINS, getSkin } from './skins.js';
import { loadProfile, saveProfile } from './store.js';
import { PowerUp, POWERUPS } from './powerups.js';
import { Boss } from './boss.js';
import { getWeapon } from './weapons.js';

const BEST_KEY = 'neondrift.best';
const WAVE_TIME = 18;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.audio = new Audio();
    this.profile = loadProfile();

    this.ui = {
      hud: document.getElementById('hud'),
      score: document.getElementById('score'),
      best: document.getElementById('best'),
      coins: document.getElementById('coins'),
      wave: document.getElementById('wave'),
      combo: document.getElementById('combo'),
      lives: document.getElementById('lives'),
      effects: document.getElementById('effects'),
      menu: document.getElementById('menu'),
      menuBest: document.getElementById('menuBest'),
      gameover: document.getElementById('gameover'),
      finalScore: document.getElementById('finalScore'),
      finalSub: document.getElementById('finalSub'),
      record: document.getElementById('record'),
      paused: document.getElementById('paused'),
      shop: document.getElementById('shop'),
      shopCoins: document.getElementById('shopCoins'),
      shopMsg: document.getElementById('shopMsg'),
      skins: document.getElementById('skins'),
    };

    this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    this.state = 'menu';
    this.shopReturn = 'menu';
    this.dpr = 1;
    this.w = 900;
    this.h = 600;
    this.stars = [];
    this.banner = { text: '', life: 0 };
    this.shake = 0;
    this.flash = 0;
    this.effectsHtml = '';

    this.resize();
    this.reset();

    this.input.onPause = () => this.togglePause();
    document.getElementById('playBtn').addEventListener('click', () => this.start());
    document.getElementById('retryBtn').addEventListener('click', () => this.start());
    document.getElementById('resumeBtn').addEventListener('click', () => this.togglePause());
    document.getElementById('shopBtn').addEventListener('click', () => this.openShop());
    document.getElementById('shopBtn2').addEventListener('click', () => this.openShop());
    document.getElementById('shopClose').addEventListener('click', () => this.closeShop());
    this.ui.skins.addEventListener('click', (e) => {
      const card = e.target.closest('[data-skin]');
      if (card) this.chooseSkin(card.dataset.skin);
    });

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
    this.player.setSkin(getSkin(this.profile.skin));
    this.bullets = [];
    this.ebullets = [];
    this.enemies = [];
    this.boss = null;
    this.bossCount = 0;
    this.powerups = [];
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
    this.effectsHtml = '';
    if (this.ui.effects) this.ui.effects.innerHTML = '';
  }

  start() {
    this.audio.init();
    this.reset();
    this.state = 'playing';
    this.ui.menu.hidden = true;
    this.ui.gameover.hidden = true;
    this.ui.paused.hidden = true;
    this.ui.shop.hidden = true;
    this.ui.hud.hidden = false;
    this.ui.record.hidden = true;
    this.syncHud();
    this.showBanner('VAGUE 1');
    this.last = performance.now();
  }

  togglePause() {
    if (this.state === 'shop') {
      this.closeShop();
      return;
    }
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
    this.ui.effects.innerHTML = '';
    this.effectsHtml = '';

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
    this.ui.coins.textContent = this.profile.coins;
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

  syncEffects() {
    const p = this.player;
    const list = [];
    if (p.invincible > 0) list.push(`<span class="effect">INVINCIBLE ${Math.ceil(p.invincible)}s</span>`);
    if (p.multi > 0) list.push(`<span class="effect multi">TRIPLE TIR ${Math.ceil(p.multi)}s</span>`);
    const html = list.join('');
    if (html !== this.effectsHtml) {
      this.effectsHtml = html;
      this.ui.effects.innerHTML = html;
    }
  }

  showBanner(text) {
    this.banner = { text, life: 1.7 };
  }

  /* ---------------- boutique ---------------- */

  openShop() {
    this.shopReturn = this.state === 'over' ? 'over' : 'menu';
    this.state = 'shop';
    this.ui.menu.hidden = true;
    this.ui.gameover.hidden = true;
    this.ui.shop.hidden = false;
    this.ui.shopMsg.textContent = '';
    this.buildShop();
  }

  closeShop() {
    this.ui.shop.hidden = true;
    if (this.shopReturn === 'over') {
      this.ui.gameover.hidden = false;
      this.state = 'over';
    } else {
      this.ui.menu.hidden = false;
      this.state = 'menu';
    }
    this.updateMenu();
  }

  buildShop() {
    const coins = this.profile.coins;
    this.ui.shopCoins.textContent = coins;
    this.ui.skins.innerHTML = SKINS.map((skin) => {
      const owned = this.profile.owned.includes(skin.id);
      const equipped = this.profile.skin === skin.id;
      let state = `${skin.price} pièces`;
      let cls = coins >= skin.price ? '' : ' is-locked';
      if (equipped) {
        state = 'Équipé';
        cls = ' is-equipped';
      } else if (owned) {
        state = 'Équiper';
        cls = ' is-owned';
      }
      return `<button class="skin-card${cls}" data-skin="${skin.id}" style="--glow:${skin.glow}">
        <span class="swatch"></span>
        <span class="skin-name">${skin.name}</span>
        <span class="skin-wa">${getWeapon(skin.id).label}</span>
        <span class="skin-state">${state}</span>
      </button>`;
    }).join('');
  }

  chooseSkin(id) {
    const skin = getSkin(id);
    if (!this.profile.owned.includes(id)) {
      if (this.profile.coins < skin.price) {
        const missing = skin.price - this.profile.coins;
        this.ui.shopMsg.textContent = `Il manque ${missing} pièce${missing > 1 ? 's' : ''} pour « ${skin.name} ».`;
        this.audio.hit();
        return;
      }
      this.profile.coins -= skin.price;
      this.profile.owned.push(id);
      this.ui.shopMsg.textContent = `« ${skin.name} » débloqué et équipé !`;
      this.audio.wave();
    } else {
      this.ui.shopMsg.textContent = `« ${skin.name} » équipé.`;
    }
    this.equip(id);
  }

  equip(id) {
    this.profile.skin = id;
    saveProfile(this.profile);
    this.player.setSkin(getSkin(id));
    this.buildShop();
    this.syncHud();
  }

  addCoins(n) {
    this.profile.coins += n;
    saveProfile(this.profile);
    const el = this.ui.coins;
    el.textContent = this.profile.coins;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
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

    if (!this.boss) {
      this.waveTimer += dt;
      if (this.waveTimer >= WAVE_TIME) {
        this.waveTimer = 0;
        this.wave += 1;
        this.syncHud();
        if (this.wave % 5 === 0) {
          this.spawnBoss();
        } else {
          this.showBanner(`VAGUE ${this.wave}`);
          this.audio.wave();
        }
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.syncHud();
      }
    }

    this.player.update(dt, this.input, this.w, this.h);
    this.syncEffects();
    if (this.input.firing && this.player.fireCd <= 0) this.shoot();

    if (!this.boss) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy();
        const base = Math.max(0.3, 0.95 - this.wave * 0.07);
        this.spawnTimer = base * rand(0.75, 1.25);
      }
    }

    for (const b of this.bullets) b.update(dt);
    this.bullets = this.bullets.filter((b) => b.y > -30 && b.life > 0);

    for (const b of this.ebullets) b.update(dt);
    this.ebullets = this.ebullets.filter((b) => (
      b.life > 0 && b.y > -40 && b.y < this.h + 40 && b.x > -40 && b.x < this.w + 40
    ));

    for (const e of this.enemies) e.update(dt, this.player, this);
    this.enemies = this.enemies.filter((e) => !e.dead && e.y < this.h + 140);

    for (const pu of this.powerups) pu.update(dt);
    this.powerups = this.powerups.filter((pu) => !pu.dead && pu.y < this.h + 40);

    if (this.boss) this.boss.update(dt, this.player, this);

    this.collide();

    if (this.boss && this.boss.dead) this.boss = null;
  }

  shoot() {
    const p = this.player;
    const w = getWeapon(this.profile.skin);
    const fire = (dx, a) => {
      this.bullets.push(new Bullet(
        p.x + dx,
        p.y - 16,
        Math.sin(a) * w.speed,
        -Math.cos(a) * w.speed,
        { ...w.bullet, color: w.color },
      ));
    };

    for (const s of w.shots(this.wave)) fire(s.dx, s.a);
    if (p.multi > 0) {
      fire(0, -0.36);
      fire(0, 0.36);
    }

    p.fireCd = w.fireCd;
    this.audio.shoot();
    this.particles.push(new Particle(p.x, p.y - 18, {
      angle: -Math.PI / 2 + rand(-0.5, 0.5),
      speed: rand(60, 140),
      life: 0.16,
      size: 2.4,
      color: w.color,
    }));
  }

  spawnEnemy() {
    const hunterChance = this.wave >= 3 ? Math.min(0.45, 0.1 + this.wave * 0.04) : 0;
    if (Math.random() < hunterChance) this.enemies.push(new Hunter(this.w, this.wave));
    else this.enemies.push(new Rock(this.w, this.wave));
  }

  spawnBoss() {
    this.boss = new Boss(this.w, Math.floor(this.wave / 5));
    this.showBanner('BOSS');
    this.audio.wave();
    this.syncHud();
  }

  bossFire(boss, player) {
    const base = Math.atan2(player.y - boss.y, player.x - boss.x);
    if (boss.phase % 2 === 1) {
      for (let i = -1; i <= 1; i += 1) {
        const a = base + i * 0.26;
        this.ebullets.push(new EnemyBullet(boss.x, boss.y + boss.r * 0.4, Math.cos(a) * 230, Math.sin(a) * 230));
      }
    } else {
      const n = 8;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * TAU + boss.t;
        this.ebullets.push(new EnemyBullet(boss.x, boss.y, Math.cos(a) * 175, Math.sin(a) * 175));
      }
    }
    this.audio.enemyShoot();
  }

  onBossKill(boss) {
    this.bossCount += 1;
    const reward = 500 + (boss.index - 1) * 250;
    this.score += reward;
    this.addCoins(15 + (boss.index - 1) * 5);
    this.explode(boss.x, boss.y, boss.color, 70, 2.2);
    this.texts.push(new FloatingText(boss.x, boss.y - 40, `+${reward}`, '#ffb3c6', 22));
    this.shake = 1;
    this.flash = 1;
    this.audio.explode();
    this.showBanner('BOSS VAINCU');
    this.spawnPowerUp(boss.x, boss.y, Math.random() < 0.5 ? 'shield' : 'multi');
    this.waveTimer = 0;
    this.syncHud();
  }

  spawnPowerUp(x, y, type) {
    this.powerups.push(new PowerUp(x, y, type));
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
    const boss = this.boss;

    if (boss && !boss.dead) {
      for (const b of this.bullets) {
        if (b.life <= 0) continue;
        const rr = boss.r * 0.92 + b.r;
        const dx = b.x - boss.x;
        const dy = b.y - boss.y;
        if (dx * dx + dy * dy <= rr * rr) {
          b.life = 0;
          boss.hp -= b.dmg;
          boss.hurt = 0.08;
          this.burst(b.x, b.y, boss.color, 4, 0.5);
          if (boss.hp <= 0) {
            boss.dead = true;
            this.onBossKill(boss);
            break;
          }
          this.audio.hit();
        }
      }

      if (!boss.dead) {
        const rr = boss.r * 0.8 + p.r;
        const dx = boss.x - p.x;
        const dy = boss.y - p.y;
        if (dx * dx + dy * dy <= rr * rr) this.hitPlayer();
      }
    }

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

    for (const pu of this.powerups) {
      if (pu.dead) continue;
      const rr = pu.r + p.r;
      const dx = pu.x - p.x;
      const dy = pu.y - p.y;
      if (dx * dx + dy * dy <= rr * rr) this.collect(pu);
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
        if (p.invincible > 0) {
          e.hp -= 3;
          if (e.hp <= 0) {
            e.dead = true;
            this.onKill(e);
          }
          continue;
        }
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

  collect(pu) {
    pu.dead = true;
    const def = POWERUPS[pu.type];

    if (pu.type === 'shield') this.player.invincible = def.duration;
    else if (pu.type === 'multi') this.player.multi = def.duration;
    else this.detonate();

    this.showBanner(def.label);
    this.audio.wave();
    this.syncHud();
  }

  detonate() {
    const targets = this.enemies.filter((e) => !e.dead);
    for (const e of targets) {
      e.dead = true;
      this.onKill(e);
    }
    this.flash = 1;
    this.shake = 1;
    this.audio.explode();
  }

  onKill(e) {
    this.kills += 1;
    if (this.comboTimer > 0) this.combo = Math.min(5, this.combo + 1);
    else this.combo = 1;
    this.comboTimer = 2.2;

    const gained = Math.round(e.value * this.combo);
    this.score += gained;
    if (e.kind === 'hunter') {
      this.addCoins(1);
      this.texts.push(new FloatingText(e.x, e.y - e.r - 16, '+1', '#ffd166', 12));
    }

    const color = e.kind === 'hunter' ? '#ffb3c6' : '#c9b8ff';
    this.explode(e.x, e.y, e.color, e.kind === 'hunter' ? 26 : 18, e.kind === 'hunter' ? 1.3 : 1);
    this.texts.push(new FloatingText(e.x, e.y - e.r, `+${gained}`, color, 15));
    this.shake = Math.min(1, this.shake + (e.kind === 'hunter' ? 0.5 : 0.32));
    this.audio.explode();

    if (Math.random() < 0.06) {
      const roll = Math.random();
      const type = roll < 0.42 ? 'shield' : roll < 0.8 ? 'multi' : 'bomb';
      this.spawnPowerUp(e.x, e.y, type);
    }

    this.syncHud();
  }

  hitPlayer() {
    const p = this.player;
    if (p.invuln > 0 || p.invincible > 0 || this.state !== 'playing') return;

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
    if (this.boss) this.boss.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    for (const pu of this.powerups) pu.draw(ctx);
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

    if (this.boss) {
      const bw = Math.min(420, this.w * 0.62);
      const bx = (this.w - bw) / 2;
      const by = 62;
      const ratio = Math.max(0, this.boss.hp / this.boss.maxHp);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = '#ff5a7a';
      ctx.shadowColor = '#ff5a7a';
      ctx.shadowBlur = 14;
      ctx.fillRect(bx, by, bw * ratio, 8);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,180,200,0.85)';
      ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOSS', this.w / 2, by - 7);
      ctx.textAlign = 'left';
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
