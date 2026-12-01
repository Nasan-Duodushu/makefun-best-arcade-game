// GALE RIDER — the wind itself: a global breeze plus travelling gust bands
// the kite can ride, and drifting leaves/petals that make the air visible.
import { CFG } from './config.js';
import { clamp } from './rng.js';

export class Wind {
  constructor(rng) {
    this.rng = rng;
    this.baseSpeed = CFG.wind.base; // leftward drift of the world, px/s
    this.gusts = []; // {x, y, w, h, dir, speed, strength, hue}
    this.leaves = []; // ambient particles: {x, y, vx, vy, size, spin, rot, kind}
    this.time = 0;
    for (let i = 0; i < 46; i++) {
      this.leaves.push(this.newLeaf(true));
    }
  }

  newLeaf(anywhere) {
    const r = this.rng;
    return {
      x: anywhere ? r.range(0, CFG.width) : CFG.width + r.range(0, 80),
      y: r.range(20, CFG.groundY - 10),
      vx: r.range(30, 90),
      vy: r.range(-12, 26),
      size: r.range(3, 8),
      spin: r.range(-2.4, 2.4),
      rot: r.range(0, Math.PI * 2),
      kind: r.pick(['leaf', 'leaf', 'petal', 'seed']),
    };
  }

  // A gust band sweeps in from the right; inside it the wind is strong and
  // the kite rides faster — and stars collected inside a gust pay double.
  spawnGust(gustNo) {
    const r = this.rng;
    const dir = r.pick([-1, 1]); // gusts push left or right
    this.gusts.push({
      x: dir === -1 ? CFG.width + 60 : -420,
      y: r.range(120, 480),
      w: r.range(300, 460),
      h: r.range(120, 190),
      dir,
      speed: CFG.wind.gustZoneSpeed + gustNo * 8,
      strength: 260 + gustNo * 22,
      hue: r.pick(['#bfe8ff', '#d8f3c0', '#ffe9a8']),
    });
  }

  // Wind force at a point: the base breeze plus any gust band covering it.
  forceAt(x, y) {
    let fx = -this.baseSpeed;
    let fy = 0;
    let inGust = false;
    for (const g of this.gusts) {
      if (x > g.x && x < g.x + g.w && y > g.y && y < g.y + g.h) {
        fx += g.dir * g.strength;
        fy += Math.sin((x - g.x) / g.w * Math.PI) * -40;
        inGust = true;
      }
    }
    return { fx, fy, inGust };
  }

  update(dt, gustNo) {
    this.time += dt;
    this.baseSpeed = CFG.wind.base + (gustNo - 1) * CFG.wind.perGust;
    for (const g of this.gusts) {
      g.x += g.dir * g.speed * dt;
    }
    this.gusts = this.gusts.filter((g) => g.x > -500 && g.x < CFG.width + 500);
    for (const leaf of this.leaves) {
      const f = this.forceAt(leaf.x, leaf.y);
      leaf.x += (leaf.vx * 0.4 + f.fx * 0.55) * dt;
      leaf.y += (leaf.vy + f.fy * 0.4 + Math.sin(this.time * 2 + leaf.rot) * 14) * dt;
      leaf.rot += leaf.spin * dt;
      if (leaf.x < -20 || leaf.x > CFG.width + 20 || leaf.y < -10 || leaf.y > CFG.groundY + 10) {
        Object.assign(leaf, this.newLeaf(false));
      }
    }
  }

  draw(ctx) {
    // Gust bands first (behind the kite, above the sky): translucent with
    // chevrons so the player reads "wind here, ride it".
    for (const g of this.gusts) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = g.hue;
      ctx.beginPath();
      ctx.roundRect(g.x, g.y, g.w, g.h, 60);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const cx = g.x + 40 + i * ((g.w - 80) / 3);
        const cy = g.y + g.h / 2;
        ctx.beginPath();
        ctx.moveTo(cx - 14 * g.dir, cy - 14);
        ctx.lineTo(cx + 14 * g.dir, cy);
        ctx.lineTo(cx - 14 * g.dir, cy + 14);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Drifting leaves and petals.
    for (const leaf of this.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.rot);
      if (leaf.kind === 'leaf') {
        ctx.fillStyle = '#5fae4e';
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (leaf.kind === 'petal') {
        ctx.fillStyle = '#ffb3c7';
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size * 0.7, leaf.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(0, 0, leaf.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
