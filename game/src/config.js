// GALE RIDER — tuning constants and palette.
// One place for every number the game balances on, so a wave or a feel tweak
// never means hunting through the physics files.
export const CFG = {
  width: 1280,
  height: 800,
  groundY: 716, // top of the hill band; below it is grass, not sky
  gravity: 0, // the kite flies; wind and steering move it, not gravity
  kite: {
    accel: 1500, // px/s^2 from keys
    mouseSpring: 6.5, // pull toward the pointer
    maxSpeed: 560,
    drag: 0.92, // per-frame velocity retention at 60fps (applied per second below)
    radius: 26,
    dashSpeed: 980,
    dashTime: 0.22,
    dashCooldown: 1.2,
    invulnTime: 1.6,
  },
  wind: {
    base: 60, // px/s leftward drift of the world at gust 1
    perGust: 14,
    gustZoneSpeed: 120, // a gust band sweeps across the screen
  },
  stars: {
    perGust: 12, // stars to collect before the next gust arrives
    value: 10,
    goldenValue: 50,
    goldenChance: 0.08,
  },
  combo: {
    window: 3.0, // seconds between collects to keep the streak alive
    max: 8,
  },
  lives: 3,
  edgeBonusRadius: 110, // collecting this close to a cloud pays double
  // Bright daytime palette — the anti-neon look is the whole point: the
  // contact sheet is full of black space, so a blue sky stands out.
  palette: {
    skyTop: '#7ec8f2',
    skyMid: '#a8dcf5',
    skyLow: '#ffe9b8',
    sun: '#ffd94d',
    sunGlow: 'rgba(255, 217, 77, 0.35)',
    hillFar: '#8fce7e',
    hillNear: '#5fb457',
    grass: '#79c95f',
    cloud: '#ffffff',
    storm: '#5b6470',
    stormDark: '#3d434e',
    kiteBody: '#ff5d5d',
    kiteWing: '#2ec4b6',
    kiteTail: '#ff9f1c',
    star: '#ffd94d',
    starRing: '#fff3c4',
    gold: '#ffb703',
    crow: '#23272e',
    text: '#16324a',
    textLight: '#ffffff',
    hudBg: 'rgba(22, 50, 74, 0.55)',
  },
};
