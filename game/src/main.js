// GALE RIDER — the game itself: state machine, spawning, scoring, collisions
// and the main loop. Everything the player sees flows through here.
import { CFG } from './config.js';
import { makeRng, clamp } from './rng.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Wind } from './wind.js';
import { World } from './world.js';
import { Kite } from './kite.js';
import { Pickups } from './pickups.js';
import { Hazards } from './hazards.js';
import { Hud } from './hud.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = CFG.width;
    canvas.height = CFG.height;
    const params = new URLSearchParams(window.location.search);
    const seed = Number(params.get('seed') || 1);
    this.rng = makeRng(seed);
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.world = new World(this.rng);
    this.wind = new Wind(this.rng);
    this.kite = new Kite();
    this.pickups = new Pickups(this.rng);
    this.hazards = new Hazards(this.rng);
    this.hud = new Hud();
    this.state = 'title'; // title | playing | paused | over
    this.score = 0;
    this.best = 0;
    this.lives = CFG.lives;
    this.gust = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.starsCollected = 0;
    this.starsLeft = CFG.stars.perGust;
    this.spawnTimer = 0;
    this.cloudTimer = 4;
    this.crowTimer = 9;
    this.gustTimer = 0;
    this.shake = 0;
    this.time = 0;
    this.staged = false;
    this.shotName = params.get('shot');
    this.last = performance.now();
    this.raf = null;
  }

  start() {
    if (this.shotName) {
      applyShot(this, this.shotName);
    }
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
      this.render();
      this.input.endFrame();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    // The shots tool waits for this flag before screenshotting.
    if (this.shotName) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__shotReady = true;
        });
      });
    }
  }

  resetRun() {
    this.score = 0;
    this.lives = CFG.lives;
    this.gust = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.starsCollected = 0;
    this.starsLeft = CFG.stars.perGust;
    this.spawnTimer = 0.4;
    this.cloudTimer = 5;
    this.crowTimer = 10;
    this.gustTimer = 8;
    this.shake = 0;
    this.pickups.items = [];
    this.pickups.floaters = [];
    this.hazards.clouds = [];
    this.hazards.crows = [];
    this.hazards.sparks = [];
    this.hazards.shards = [];
    this.wind.gusts = [];
    this.kite.reset();
    this.state = 'playing';
  }

  beginPlay() {
    this.sound.unlock();
    this.sound.start();
    this.resetRun();
  }

  gameOver() {
    this.state = 'over';
    this.kite.alive = false;
    if (this.score > this.best) this.best = this.score;
    this.sound.gameOver();
  }

  loseLife() {
    if (this.kite.shield > 0 || this.kite.invuln > 0) return;
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = 14;
    this.sound.hit();
    this.kite.invuln = CFG.kite.invulnTime;
    if (this.lives <= 0) this.gameOver();
  }

  collect(item) {
    const nearStorm = this.hazards.nearCloud(item.x, item.y, CFG.edgeBonusRadius);
    let value = item.value;
    if (item.kind === 'star' || item.kind === 'gold') {
      this.combo += 1;
      this.comboTimer = CFG.combo.window;
      if (this.combo > this.bestCombo) this.bestCombo = this.combo;
      const mult = Math.min(this.combo, CFG.combo.max);
      value = item.value * mult;
      if (nearStorm) value *= 2;
      this.score += value;
      this.starsCollected += 1;
      this.starsLeft -= 1;
      this.pickups.addFloater(
        item.x, item.y - 30,
        '+' + value + (nearStorm ? ' EDGE' : ''),
        item.kind === 'gold' ? '#ffb703' : '#ffd94d',
      );
      if (item.kind === 'gold') this.sound.golden();
      else this.sound.collect(mult);
      if (this.starsLeft <= 0) this.nextGust();
    } else if (item.kind === 'tailwind') {
      this.kite.shield = 8;
      this.pickups.addFloater(item.x, item.y - 30, 'TAILWIND!', '#7ef0ff');
      this.sound.powerup();
    } else if (item.kind === 'sunburst') {
      this.hazards.clearAllClouds();
      this.score += 100;
      this.pickups.addFloater(item.x, item.y - 30, 'SUNBURST +100', '#ffb703');
      this.sound.powerup();
      this.sound.shatter();
    }
  }

  nextGust() {
    this.gust += 1;
    this.starsLeft = CFG.stars.perGust + (this.gust - 1) * 2;
    const bonus = 100 + this.gust * 25;
    this.score += bonus;
    this.pickups.addFloater(CFG.width / 2, 220, 'GUST ' + this.gust + '  +' + bonus, '#ffd94d');
    this.sound.gustClear();
    this.wind.spawnGust(this.gust);
  }

  spawnTick(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.pickups.spawnStar(this.gust, false);
      this.spawnTimer = this.rng.range(0.7, 1.4) - Math.min(0.5, this.gust * 0.04);
      if (this.rng.chance(0.06)) this.pickups.spawnPowerup();
    }
    this.cloudTimer -= dt;
    if (this.cloudTimer <= 0) {
      this.hazards.spawnCloud(this.gust);
      this.cloudTimer = this.rng.range(4.5, 7) - Math.min(2.5, this.gust * 0.3);
    }
    this.crowTimer -= dt;
    if (this.crowTimer <= 0 && this.gust >= 2) {
      this.hazards.spawnCrow(this.gust);
      this.crowTimer = this.rng.range(7, 11) - Math.min(3, this.gust * 0.4);
    }
    this.gustTimer -= dt;
    if (this.gustTimer <= 0) {
      this.wind.spawnGust(this.gust);
      this.gustTimer = this.rng.range(11, 16);
    }
  }

  update(dt) {
    this.time += dt;
    this.world.update(dt);
    // The world always animates; gameplay only advances while playing.
    if (this.state === 'title') {
      this.wind.update(dt, 1);
      if (this.input.wasPressed('Enter') || this.input.wasPressed('MouseDown')) {
        this.beginPlay();
      }
      return;
    }
    if (this.state === 'over') {
      this.wind.update(dt, this.gust);
      this.pickups.update(dt, this.wind, this.gust);
      this.hazards.update(dt, this.gust);
      if (this.input.wasPressed('Enter') || this.input.wasPressed('MouseDown')) {
        this.beginPlay();
      }
      return;
    }
    if (this.input.wasPressed('KeyP')) {
      this.state = this.state === 'paused' ? 'playing' : 'paused';
    }
    if (this.state === 'paused') return;
    if (this.input.wasPressed('KeyM')) {
      const muted = this.sound.toggleMute();
      this.pickups.addFloater(this.kite.x, this.kite.y - 60, muted ? 'MUTED' : 'SOUND ON', '#ffffff');
    }
    if (this.staged) {
      // A staged shot: freeze the frame. Only the ambient wind keeps moving
      // (drifting leaves); the kite, stars, clouds and floaters stay exactly
      // where the shot placed them, so the same URL shows the same frame and
      // pop-up text and shatter shards never fade before the screenshot.
      this.wind.update(dt, this.gust);
      return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);

    this.kite.tryDash(this.input, this.sound);
    this.kite.update(dt, this.input, this.wind, this.time);
    this.wind.update(dt, this.gust);
    this.pickups.update(dt, this.wind, this.gust);
    this.hazards.update(dt, this.gust);
    this.hazards.maybeSpark(this.gust, this.time);
    this.spawnTick(dt);

    const item = this.pickups.collect(this.kite);
    if (item) this.collect(item);

    const cloud = this.hazards.touchingCloud(this.kite);
    if (cloud) {
      if (this.kite.dashTimer > 0) {
        // Dashing through a cloud shatters it — the aggressive play.
        this.hazards.shatterCloud(cloud);
        this.score += 25;
        this.pickups.addFloater(cloud.x, cloud.y - 30, 'SHATTER +25', '#ffffff');
        this.sound.shatter();
      } else {
        this.loseLife();
      }
    }
    const crow = this.hazards.touchingCrow(this.kite);
    if (crow && this.kite.dashTimer <= 0) this.loseLife();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.world.draw(ctx, this.time);
    this.wind.draw(ctx);
    this.pickups.draw(ctx, this.time);
    this.hazards.draw(ctx, this.time);
    this.kite.draw(ctx, this.time);
    if (this.state !== 'title') this.hud.draw(ctx, this, this.time);
    if (this.state === 'title') this.hud.drawTitle(ctx, this, this.time);
    if (this.state === 'paused') this.hud.drawPaused(ctx, this);
    if (this.state === 'over') this.hud.drawGameOver(ctx, this);
    ctx.restore();
  }
}

// The playtest and the shots tool read the live game through this handle.
export function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  window.__game = game;
  game.start();
  return game;
}
