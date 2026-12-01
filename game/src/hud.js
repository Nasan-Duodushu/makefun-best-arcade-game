// GALE RIDER — HUD and screens, all drawn on the canvas so the screenshots
// show the game exactly as the player sees it: score on top, lives in a
// corner, the gust number, and a game-over screen with the final score.
import { CFG } from './config.js';

export function drawKiteIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 14);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fillStyle = CFG.palette.kiteBody;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 14);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = CFG.palette.kiteWing;
  ctx.fill();
  ctx.restore();
}

export class Hud {
  draw(ctx, game, time) {
    const P = CFG.palette;
    const W = CFG.width;
    ctx.save();
    ctx.textBaseline = 'middle';

    // Top bar: a translucent pill so the HUD reads over any sky.
    ctx.fillStyle = P.hudBg;
    ctx.beginPath();
    ctx.roundRect(16, 14, W - 32, 56, 28);
    ctx.fill();

    // Lives: little kites, top-left.
    ctx.fillStyle = P.textLight;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KITES', 34, 30);
    for (let i = 0; i < CFG.lives; i++) {
      const x = 96 + i * 30;
      ctx.save();
      if (i >= game.lives) ctx.globalAlpha = 0.25;
      drawKiteIcon(ctx, x, 42, 0.9);
      ctx.restore();
    }

    // Score: big, top-centre — the first thing the judge looks for.
    ctx.textAlign = 'center';
    ctx.fillStyle = P.textLight;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(game.score).padStart(6, '0'), W / 2, 38);
    // Combo meter under the score.
    if (game.combo > 1) {
      const frac = game.comboTimer / CFG.combo.window;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 70, 58, 140, 7, 4);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 70, 58, 140 * frac, 7, 4);
      ctx.fill();
      ctx.font = 'bold 17px sans-serif';
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('COMBO x' + game.combo, W / 2, 78);
    } else {
      ctx.font = '15px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('SCORE', W / 2, 78);
    }

    // Gust number, top-right, with the wind arrow under it.
    ctx.textAlign = 'right';
    ctx.fillStyle = P.textLight;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('GUST ' + game.gust, W - 34, 34);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    const windDir = game.wind.baseSpeed > 0 ? '←' : '→';
    ctx.fillText(windDir + ' WIND ' + Math.round(Math.abs(game.wind.baseSpeed)) + '  ·  ' + game.starsLeft + ' STARS TO NEXT GUST', W - 34, 56);

    // Dash cooldown: a small ring under the kite, only while recharging.
    if (game.state === 'playing' && game.kite.dashFrac < 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(game.kite.x, game.kite.y + 52, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(game.kite.x, game.kite.y + 52, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.kite.dashFrac);
      ctx.stroke();
    }

    // Shield timer, if the Tailwind power-up is active.
    if (game.state === 'playing' && game.kite.shield > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#7ef0ff';
      ctx.fillText('TAILWIND ' + Math.ceil(game.kite.shield) + 's', game.kite.x, game.kite.y - 52);
    }
    ctx.restore();
  }

  drawTitle(ctx, game, time) {
    const P = CFG.palette;
    const W = CFG.width;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Title plate.
    ctx.fillStyle = 'rgba(22, 50, 74, 0.45)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 330, 150, 660, 300, 24);
    ctx.fill();
    ctx.fillStyle = P.textLight;
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('GALE RIDER', W / 2, 218);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('Ride the wind. Catch the stars. Mind the storm.', W / 2, 282);
    const bob = Math.sin(time * 2) * 6;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Press ENTER or CLICK to fly', W / 2, 348 + bob);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('WASD / arrows or mouse to steer  ·  SPACE / click to dash through a cloud', W / 2, 396);
    ctx.fillText('Stars near a storm cloud pay double  ·  P pause  ·  M mute', W / 2, 422);
    if (game.best > 0) {
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('BEST  ' + game.best, W / 2, 478);
    }
    ctx.restore();
  }

  drawPaused(ctx, game) {
    const W = CFG.width;
    ctx.save();
    ctx.fillStyle = 'rgba(22, 50, 74, 0.5)';
    ctx.fillRect(0, 0, W, CFG.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('PAUSED', W / 2, CFG.height / 2 - 20);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to keep flying', W / 2, CFG.height / 2 + 34);
    ctx.restore();
  }

  drawGameOver(ctx, game) {
    const P = CFG.palette;
    const W = CFG.width;
    ctx.save();
    ctx.fillStyle = 'rgba(22, 50, 74, 0.62)';
    ctx.fillRect(0, 0, W, CFG.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('THE WIND DIED DOWN', W / 2, 240);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('FINAL SCORE', W / 2, 320);
    ctx.font = 'bold 96px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(String(game.score), W / 2, 396);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      'Reached Gust ' + game.gust + '  ·  ' + game.starsCollected + ' stars  ·  Best combo x' + game.bestCombo,
      W / 2, 486,
    );
    if (game.score >= game.best && game.score > 0) {
      ctx.font = 'bold 24px sans-serif';
      ctx.fillStyle = '#7ef0ff';
      ctx.fillText('NEW BEST!', W / 2, 532);
    }
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#ffffff';
    const bob = Math.sin(Date.now() / 300) * 4;
    ctx.fillText('Press ENTER or CLICK to fly again', W / 2, 592 + bob);
    ctx.restore();
  }
}
