// GALE RIDER — staged screenshot states. Each shot is a real render of the
// game's own code with a fixed seed and a scripted world state: the kite,
// stars, clouds and HUD are all placed by the same objects the live game
// uses, then the frame is rendered. Nothing is drawn by hand for a shot.
import { CFG } from './config.js';

// Place a star at an exact spot (used by the staged shots).
function placeStar(game, x, y, golden) {
  game.pickups.items.push({
    kind: golden ? 'gold' : 'star',
    x, y,
    vx: -60, vy: 0,
    phase: 0.8,
    value: golden ? CFG.stars.goldenValue : CFG.stars.value,
    spin: 2,
  });
}

function placeCloud(game, x, y, r) {
  const puffs = [];
  for (let i = 0; i < 5; i++) {
    puffs.push({
      dx: (i - 2) * r * 0.45,
      dy: (i % 2 === 0 ? -1 : 1) * r * 0.18,
      r: r * (0.55 + (i % 3) * 0.1),
    });
  }
  game.hazards.clouds.push({ x, y, r, vx: -40, phase: 0.4, puffs });
}

function placeCrow(game, x, y) {
  game.hazards.crows.push({
    x, y, vx: -160, phase: 1.2, amp: 34, baseY: y, flap: 0.6,
  });
}

export function applyShot(game, name) {
  const g = game;
  // A staged shot is frozen: the world renders and bobs, but nothing spawns,
  // collides or scores, so the same URL always shows the same frame.
  g.staged = true;
  g.state = 'playing';
  g.kite.reset();
  g.pickups.items = [];
  g.pickups.floaters = [];
  g.hazards.clouds = [];
  g.hazards.crows = [];
  g.hazards.sparks = [];
  g.hazards.shards = [];
  g.wind.gusts = [];
  g.time = 12.4; // fixed clock so the kite's bob and tail are identical

  if (name === 'cover') {
    // Mid-action, gust 2: full HUD, kite centre-left riding a gust band,
    // stars ahead, one storm cloud, a crow at the edge.
    g.score = 1240;
    g.gust = 2;
    g.lives = 3;
    g.combo = 3;
    g.comboTimer = 2.1;
    g.starsLeft = 7;
    g.kite.x = 430;
    g.kite.y = 360;
    g.kite.vx = 180;
    g.kite.vy = -40;
    g.wind.gusts.push({ x: 180, y: 280, w: 420, h: 150, dir: 1, speed: 0, strength: 280, hue: '#bfe8ff' });
    placeStar(g, 700, 300, false);
    placeStar(g, 780, 380, false);
    placeStar(g, 860, 290, true);
    placeStar(g, 950, 420, false);
    placeStar(g, 620, 470, false);
    placeCloud(g, 1010, 220, 56);
    placeCrow(g, 1150, 540);
    g.pickups.addFloater(700, 268, '+30', '#ffd94d');
  } else if (name === 'late') {
    // Gust 5, dense: two clouds, two crows, a golden kite, combo x6.
    g.score = 4860;
    g.gust = 5;
    g.lives = 2;
    g.combo = 6;
    g.comboTimer = 2.6;
    g.starsLeft = 3;
    g.kite.x = 380;
    g.kite.y = 430;
    g.kite.vx = 220;
    g.kite.vy = 60;
    g.wind.gusts.push({ x: 120, y: 380, w: 460, h: 170, dir: -1, speed: 0, strength: 360, hue: '#d8f3c0' });
    placeStar(g, 640, 350, false);
    placeStar(g, 720, 440, false);
    placeStar(g, 800, 300, true);
    placeStar(g, 900, 480, false);
    placeStar(g, 990, 360, false);
    placeCloud(g, 560, 200, 62);
    placeCloud(g, 1080, 560, 58);
    placeCrow(g, 830, 150);
    placeCrow(g, 1180, 420);
    g.pickups.addFloater(800, 268, '+300', '#ffd94d');
    g.pickups.addFloater(640, 318, 'EDGE BONUS +20', '#7ef0ff');
  } else if (name === 'power') {
    // Tailwind shield on, sunburst clearing a cloud: shards flying, ring up.
    g.score = 3120;
    g.gust = 4;
    g.lives = 3;
    g.combo = 4;
    g.comboTimer = 2.4;
    g.starsLeft = 5;
    g.kite.x = 520;
    g.kite.y = 380;
    g.kite.vx = 260;
    g.kite.vy = -30;
    g.kite.shield = 6;
    placeStar(g, 760, 320, false);
    placeStar(g, 840, 420, true);
    placeStar(g, 920, 300, false);
    placeCloud(g, 1080, 300, 58);
    placeCrow(g, 1140, 560);
    const cloud = g.hazards.clouds[0];
    g.hazards.shatterCloud(cloud);
    g.pickups.addFloater(1080, 240, 'SUNBURST!', '#ffb703');
    g.pickups.addFloater(760, 288, '+50', '#ffd94d');
  } else if (name === 'over') {
    // Game over: final score big, stats line, restart prompt.
    g.state = 'over';
    g.score = 4860;
    g.gust = 5;
    g.lives = 0;
    g.combo = 0;
    g.starsCollected = 47;
    g.bestCombo = 6;
    g.best = 4860;
    g.kite.x = 520;
    g.kite.y = 430;
    g.kite.alive = false;
    placeStar(g, 700, 300, false);
    placeStar(g, 820, 420, true);
    placeCloud(g, 1040, 240, 58);
  }
  // Let the tail settle into a natural curve before the first frame, then
  // put the kite back where the shot placed it (the settle loop drifts it
  // on the wind). The tail keeps its settled curve.
  const kx = g.kite.x;
  const ky = g.kite.y;
  for (let i = 0; i < 30; i++) g.kite.update(1 / 60, { steerVector: () => ({ x: 0, y: 0 }), mouse: { inside: false } }, g.wind, g.time);
  g.kite.x = kx;
  g.kite.y = ky;
  g.kite.vx = name === 'cover' ? 180 : name === 'late' ? 220 : name === 'power' ? 260 : 0;
  g.kite.vy = name === 'cover' ? -40 : name === 'late' ? 60 : name === 'power' ? -30 : 0;
}
