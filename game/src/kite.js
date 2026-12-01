// GALE RIDER — the kite: a diamond sail with a ribbon tail, steered by keys
// or by the mouse, pushed by the wind, with a dash that can shatter clouds.
import { CFG } from './config.js';
import { clamp, dist2 } from './rng.js';

export class Kite {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 300;
    this.y = 380;
    this.vx = 0;
    this.vy = 0;
    this.angle = -0.15; // sail tilt, eases toward velocity
    this.tail = []; // ribbon points trailing behind, {x, y}
    for (let i = 0; i < 14; i++) this.tail.push({ x: this.x, y: this.y + i * 8 });
    this.dashTimer = 0; // >0 while dashing
    this.dashCooldown = 0;
    this.invuln = 0; // >0 while flashing after a hit
    this.shield = 0; // Tailwind power-up seconds left
    this.alive = true;
    this.bobPhase = 0;
  }

  // Where the nose points: toward velocity, so the kite leans into the wind.
  update(dt, input, wind, time) {
    if (!this.alive) return;
    const c = CFG.kite;
    this.bobPhase += dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shield > 0) this.shield -= dt;

    const steer = input.steerVector();
    if (steer.x !== 0 || steer.y !== 0) {
      this.vx += steer.x * c.accel * dt;
      this.vy += steer.y * c.accel * dt;
    } else if (input.mouse.inside) {
      // Mouse steering: a spring toward the pointer, so the kite chases the
      // cursor with a lag that feels like a real kite on a string.
      this.vx += (input.mouse.x - this.x) * c.mouseSpring * dt * 10;
      this.vy += (input.mouse.y - this.y) * c.mouseSpring * dt * 10;
    }

    // The wind pushes the kite: base breeze plus any gust band it is in.
    const f = wind.forceAt(this.x, this.y);
    this.vx += f.fx * dt * 1.6;
    this.vy += f.fy * dt * 1.6;
    this.inGust = f.inGust;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
    } else {
      // Drag, applied per second so the feel is frame-rate independent.
      const drag = Math.pow(0.12, dt);
      this.vx *= drag;
      this.vy *= drag;
    }

    const speed = Math.hypot(this.vx, this.vy);
    const cap = this.dashTimer > 0 ? c.dashSpeed * 1.15 : c.maxSpeed;
    if (speed > cap) {
      this.vx = (this.vx / speed) * cap;
      this.vy = (this.vy / speed) * cap;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Soft walls: the kite bumps the edges instead of leaving the sky.
    if (this.x < 40) { this.x = 40; this.vx = Math.abs(this.vx) * 0.4; }
    if (this.x > CFG.width - 40) { this.x = CFG.width - 40; this.vx = -Math.abs(this.vx) * 0.4; }
    if (this.y < 70) { this.y = 70; this.vy = Math.abs(this.vy) * 0.4; }
    if (this.y > CFG.groundY - 30) { this.y = CFG.groundY - 30; this.vy = -Math.abs(this.vy) * 0.4; }

    const targetAngle = clamp(Math.atan2(this.vy, this.vx + 200) * 0.5, -0.5, 0.5);
    this.angle += (targetAngle - this.angle) * Math.min(1, dt * 8);

    // The ribbon tail chases the kite's path with a lag.
    const bob = Math.sin(this.bobPhase * 3.2) * 3;
    let px = this.x;
    let py = this.y + 22 + bob;
    for (const seg of this.tail) {
      seg.x += (px - seg.x) * Math.min(1, dt * 14);
      seg.y += (py - seg.y) * Math.min(1, dt * 14);
      px = seg.x;
      py = seg.y + 9;
    }
  }

  tryDash(input, sound) {
    const c = CFG.kite;
    if (!this.alive || this.dashCooldown > 0) return false;
    const pressed = input.wasPressed('Space') || input.wasPressed('MouseDown');
    if (!pressed) return false;
    // Dash along current motion (or straight up if hovering still).
    let dx = this.vx;
    let dy = this.vy - 60;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * c.dashSpeed;
    this.vy = (dy / len) * c.dashSpeed;
    this.dashTimer = c.dashTime;
    this.dashCooldown = c.dashCooldown;
    sound.dash();
    return true;
  }

  get dashFrac() {
    return this.dashCooldown > 0 ? 1 - this.dashCooldown / CFG.kite.dashCooldown : 1;
  }

  draw(ctx, time) {
    if (!this.alive) return;
    // Blink while invulnerable so the player reads "you cannot be hurt now".
    if (this.invuln > 0 && Math.floor(time * 14) % 2 === 0) return;

    // Ribbon tail.
    ctx.save();
    ctx.strokeStyle = CFG.palette.kiteTail;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + 20);
    for (const seg of this.tail) ctx.lineTo(seg.x, seg.y);
    ctx.stroke();
    ctx.fillStyle = '#ff5d8f';
    for (let i = 3; i < this.tail.length; i += 4) {
      ctx.beginPath();
      ctx.arc(this.tail[i].x, this.tail[i].y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shield ring from the Tailwind power-up.
    if (this.shield > 0) {
      ctx.globalAlpha = 0.55 + Math.sin(time * 6) * 0.15;
      ctx.strokeStyle = '#7ef0ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // The kite: a diamond sail, split into two wings, with a cross spar.
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(24, 0);
    ctx.lineTo(0, 30);
    ctx.lineTo(-24, 0);
    ctx.closePath();
    ctx.fillStyle = CFG.palette.kiteBody;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(24, 0);
    ctx.lineTo(0, 30);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = CFG.palette.kiteWing;
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(0, 30);
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.restore();
  }
}
