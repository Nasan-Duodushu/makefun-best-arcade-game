// GALE RIDER — paper stars, golden kites and power-ups: what the kite
// collects, how they drift in on the wind, and what each one pays.
import { CFG } from './config.js';
import { dist2 } from './rng.js';

export class Pickups {
  constructor(rng) {
    this.rng = rng;
    this.items = []; // {kind: 'star'|'gold'|'tailwind'|'sunburst', x, y, vx, vy, phase, value}
    this.floaters = []; // pop-up score text: {x, y, text, life, color}
  }

  spawnStar(gustNo, inGustBand) {
    const r = this.rng;
    const golden = r.chance(CFG.stars.goldenChance + gustNo * 0.004);
    this.items.push({
      kind: golden ? 'gold' : 'star',
      x: CFG.width + 40,
      y: r.range(110, CFG.groundY - 90),
      vx: -(90 + gustNo * 8 + r.range(0, 60)),
      vy: 0,
      phase: r.range(0, Math.PI * 2),
      value: golden ? CFG.stars.goldenValue : CFG.stars.value,
      spin: r.range(1.5, 3),
    });
  }

  spawnPowerup() {
    const r = this.rng;
    const kind = r.chance(0.55) ? 'tailwind' : 'sunburst';
    this.items.push({
      kind,
      x: CFG.width + 40,
      y: r.range(140, CFG.groundY - 120),
      vx: -110,
      vy: 0,
      phase: r.range(0, Math.PI * 2),
      value: 0,
      spin: 1.2,
    });
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.1, color: color || '#ffffff' });
  }

  update(dt, wind, gustNo) {
    const r = this.rng;
    for (const it of this.items) {
      it.phase += dt * it.spin;
      const f = wind.forceAt(it.x, it.y);
      it.x += (it.vx + f.fx * 0.5) * dt;
      it.y += (Math.sin(it.phase) * 26 + f.fy * 0.3) * dt;
    }
    this.items = this.items.filter((it) => it.x > -60 && it.y > 40 && it.y < CFG.groundY + 20);
    for (const fl of this.floaters) {
      fl.y -= 42 * dt;
      fl.life -= dt;
    }
    this.floaters = this.floaters.filter((fl) => fl.life > 0);
  }

  // Returns the collected item (or null). The caller scores it.
  collect(kite) {
    const reach = CFG.kite.radius + 26;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const rad = it.kind === 'gold' ? reach + 8 : reach;
      if (dist2(it.x, it.y, kite.x, kite.y) < rad * rad) {
        this.items.splice(i, 1);
        return it;
      }
    }
    return null;
  }

  drawStar(ctx, x, y, size, rot, fill, ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(0, 0, size + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.lineTo(Math.cos(a2) * size * 0.45, Math.sin(a2) * size * 0.45);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  draw(ctx, time) {
    for (const it of this.items) {
      if (it.kind === 'star' || it.kind === 'gold') {
        const pulse = 1 + Math.sin(it.phase * 2) * 0.12;
        const size = (it.kind === 'gold' ? 22 : 15) * pulse;
        this.drawStar(
          ctx, it.x, it.y, size, it.phase * 0.4,
          it.kind === 'gold' ? CFG.palette.gold : CFG.palette.star,
          CFG.palette.starRing,
        );
      } else if (it.kind === 'tailwind') {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(Math.sin(it.phase) * 0.2);
        ctx.fillStyle = '#7ef0ff';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('W', 0, 1);
        ctx.restore();
      } else if (it.kind === 'sunburst') {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.phase * 0.3);
        ctx.fillStyle = '#ffb703';
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(0, -22);
          ctx.lineTo(5, -8);
          ctx.lineTo(-5, -8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const fl of this.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fl.life / 1.1);
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(22, 50, 74, 0.7)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }
}
