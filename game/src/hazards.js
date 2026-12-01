// GALE RIDER — storm clouds and crows: the hazards. Clouds drift and crackle
// with lightning on later gusts; crows fly sine paths. Both cost a life on
// touch — unless the kite is dashing, which shatters a cloud instead.
import { CFG } from './config.js';
import { dist2 } from './rng.js';

export class Hazards {
  constructor(rng) {
    this.rng = rng;
    this.clouds = []; // {x, y, r, vx, phase, puffs:[{dx,dy,r}]}
    this.crows = []; // {x, y, vx, phase, amp, speed}
    this.sparks = []; // lightning flickers: {x, y, life}
    this.shards = []; // cloud-shatter particles: {x, y, vx, vy, life, size}
  }

  spawnCloud(gustNo) {
    const r = this.rng;
    const cx = CFG.width + r.range(60, 200);
    const cy = r.range(130, CFG.groundY - 160);
    const base = r.range(44, 62) + gustNo * 1.5;
    const puffs = [];
    const n = r.int(4, 6);
    for (let i = 0; i < n; i++) {
      puffs.push({
        dx: r.range(-base * 0.8, base * 0.8),
        dy: r.range(-base * 0.35, base * 0.35),
        r: r.range(base * 0.45, base * 0.75),
      });
    }
    this.clouds.push({
      x: cx, y: cy, r: base,
      vx: -(55 + gustNo * 7 + r.range(0, 40)),
      phase: r.range(0, Math.PI * 2),
      puffs,
    });
  }

  spawnCrow(gustNo) {
    const r = this.rng;
    this.crows.push({
      x: CFG.width + 50,
      y: r.range(120, CFG.groundY - 140),
      vx: -(150 + gustNo * 12 + r.range(0, 70)),
      phase: r.range(0, Math.PI * 2),
      amp: r.range(26, 60),
      baseY: 0,
      flap: r.range(0, Math.PI * 2),
    });
    const crow = this.crows[this.crows.length - 1];
    crow.baseY = crow.y;
  }

  // Lightning flickers inside a random cloud on gust 3+.
  maybeSpark(gustNo, time) {
    if (gustNo < 3 || this.clouds.length === 0) return;
    if (this.rng.chance(0.02)) {
      const c = this.rng.pick(this.clouds);
      this.sparks.push({
        x: c.x + this.rng.range(-c.r, c.r),
        y: c.y + c.r * 0.6,
        life: 0.16,
      });
    }
  }

  update(dt, gustNo) {
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      c.phase += dt * 1.4;
    }
    this.clouds = this.clouds.filter((c) => c.x > -140);
    for (const crow of this.crows) {
      crow.x += crow.vx * dt;
      crow.phase += dt * 2.2;
      crow.flap += dt * 14;
      crow.y = crow.baseY + Math.sin(crow.phase) * crow.amp;
    }
    this.crows = this.crows.filter((c) => c.x > -80);
    for (const s of this.sparks) s.life -= dt;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const s of this.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 300 * dt;
      s.life -= dt;
    }
    this.shards = this.shards.filter((s) => s.life > 0);
  }

  // A cloud the kite is touching. Dash-shatter is checked by the caller.
  touchingCloud(kite) {
    for (const c of this.clouds) {
      if (dist2(c.x, c.y, kite.x, kite.y) < (c.r * 0.8 + CFG.kite.radius) ** 2) return c;
    }
    return null;
  }

  touchingCrow(kite) {
    for (const crow of this.crows) {
      if (dist2(crow.x, crow.y, kite.x, kite.y) < (24 + CFG.kite.radius) ** 2) return crow;
    }
    return null;
  }

  shatterCloud(cloud) {
    const idx = this.clouds.indexOf(cloud);
    if (idx >= 0) this.clouds.splice(idx, 1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.shards.push({
        x: cloud.x, y: cloud.y,
        vx: Math.cos(a) * this.rng.range(60, 220),
        vy: Math.sin(a) * this.rng.range(60, 220) - 40,
        life: this.rng.range(0.4, 0.8),
        size: this.rng.range(4, 10),
      });
    }
  }

  clearAllClouds() {
    for (const c of [...this.clouds]) this.shatterCloud(c);
  }

  // Is any cloud close to a point? Used for the "edge bonus" on risky grabs.
  nearCloud(x, y, radius) {
    for (const c of this.clouds) {
      if (dist2(c.x, c.y, x, y) < (c.r + radius) ** 2) return true;
    }
    return false;
  }

  drawCloud(ctx, c, time) {
    ctx.save();
    ctx.translate(c.x, c.y + Math.sin(c.phase) * 4);
    for (const p of c.puffs) {
      ctx.fillStyle = CFG.palette.storm;
      ctx.beginPath();
      ctx.arc(p.dx, p.dy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Darker belly so the cloud reads as a storm, not a white cloud.
    ctx.fillStyle = CFG.palette.stormDark;
    ctx.globalAlpha = 0.55;
    for (const p of c.puffs) {
      ctx.beginPath();
      ctx.arc(p.dx, p.dy + p.r * 0.45, p.r * 0.8, 0, Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Angry eyes: the cloud is the villain of the sky.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(-c.r * 0.3, -c.r * 0.1, 4, 0, Math.PI * 2);
    ctx.arc(c.r * 0.3, -c.r * 0.1, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCrow(ctx, crow, time) {
    ctx.save();
    ctx.translate(crow.x, crow.y);
    const flap = Math.sin(crow.flap) * 0.9;
    ctx.fillStyle = CFG.palette.crow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wings flap.
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-14, -18 - flap * 14, -26, -6 - flap * 10);
    ctx.quadraticCurveTo(-12, 2, -4, 2);
    ctx.fill();
    // Beak + tail.
    ctx.beginPath();
    ctx.moveTo(18, -2);
    ctx.lineTo(28, 2);
    ctx.lineTo(18, 5);
    ctx.closePath();
    ctx.fillStyle = '#ff9f1c';
    ctx.fill();
    ctx.fillStyle = CFG.palette.crow;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-30, -6);
    ctx.lineTo(-28, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  draw(ctx, time) {
    for (const c of this.clouds) this.drawCloud(ctx, c, time);
    for (const crow of this.crows) this.drawCrow(ctx, crow, time);
    // Lightning flickers.
    for (const s of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / 0.16);
      ctx.strokeStyle = '#ffe66d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 26);
      ctx.lineTo(s.x - 6, s.y - 8);
      ctx.lineTo(s.x + 4, s.y + 4);
      ctx.lineTo(s.x - 3, s.y + 22);
      ctx.stroke();
      ctx.restore();
    }
    for (const s of this.shards) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / 0.8);
      ctx.fillStyle = '#8d97a5';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
