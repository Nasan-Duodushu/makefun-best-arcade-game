// GALE RIDER — the world behind the game: bright sky, sun, drifting white
// clouds and two parallax hill bands. Nothing here moves the gameplay; it
// just makes every screenshot look like a summer afternoon.
import { CFG } from './config.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.clouds = []; // soft white clouds: {x, y, scale, speed}
    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: rng.range(0, CFG.width),
        y: rng.range(60, 300),
        scale: rng.range(0.6, 1.5),
        speed: rng.range(8, 22),
      });
    }
    // Precomputed hill silhouettes so the ridges are stable, not random
    // every frame.
    this.hillsFar = [];
    this.hillsNear = [];
    for (let x = 0; x <= CFG.width; x += 64) {
      this.hillsFar.push({ x, y: 660 + Math.sin(x * 0.006) * 26 + rng.range(-8, 8) });
      this.hillsNear.push({ x, y: 700 + Math.sin(x * 0.009 + 2) * 20 + rng.range(-6, 6) });
    }
  }

  update(dt) {
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > CFG.width + 160) {
        c.x = -160;
        c.y = this.rng.range(60, 300);
      }
    }
  }

  draw(ctx, time) {
    const P = CFG.palette;
    // Sky gradient: deep blue up top, warm gold at the horizon.
    const sky = ctx.createLinearGradient(0, 0, 0, CFG.groundY);
    sky.addColorStop(0, P.skyTop);
    sky.addColorStop(0.62, P.skyMid);
    sky.addColorStop(1, P.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CFG.width, CFG.groundY);

    // Sun with a soft glow, top-right.
    const sunX = 1090;
    const sunY = 108;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
    glow.addColorStop(0, P.sunGlow);
    glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
    ctx.fillStyle = P.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Soft white clouds.
    ctx.fillStyle = P.cloud;
    for (const c of this.clouds) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.arc(30, -8, 30, 0, Math.PI * 2);
      ctx.arc(62, 2, 24, 0, Math.PI * 2);
      ctx.arc(30, 10, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Far hills, then near hills, then the grass band the kite must not hit.
    const ridge = (pts, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, CFG.height);
      for (const p of pts) ctx.lineTo(p.x, p.y);
      ctx.lineTo(CFG.width, CFG.height);
      ctx.closePath();
      ctx.fill();
    };
    ridge(this.hillsFar, P.hillFar);
    ridge(this.hillsNear, P.hillNear);
    ctx.fillStyle = P.grass;
    ctx.fillRect(0, CFG.groundY, CFG.width, CFG.height - CFG.groundY);
    // A few flowers on the grass so the bottom of the frame is not flat.
    ctx.fillStyle = '#ff8fb3';
    for (let i = 0; i < 14; i++) {
      const x = ((i * 173) % CFG.width) + 20;
      const y = CFG.groundY + 18 + ((i * 37) % 52);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
