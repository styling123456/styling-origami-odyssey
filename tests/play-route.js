import { step } from '../dist/game.js';

const dt = 1 / 120;

// Reads the visible terrain and sends ordinary controller inputs. No position or world state is changed.
export function playRoute(run, stop = () => false, onInput = () => {}) {
  let jumpHeld = false;
  const seen = new Set();
  for (let frame = 0; frame < 120 * 135 && run.status === 'playing' && !stop(run); frame++) {
    const p = run.player;
    const edge = p.support?.type === 'box' ? p.support.x + 20 : p.support?.x + p.support?.w;
    const enemy = run.enemies.find(e => e.alive && e.x > p.x - 8 && e.x < p.x + 88 && Math.abs(e.y - p.y) < 42);
    let jump = false, glide = false, dash = false;
    if (p.balloon) jump = p.balloonTime < 1.08;
    else if (p.grounded) jump = edge - p.x < 24 || !!enemy;
    else if (p.vy > -70 && !p.dashing) {
      const willLand = run.platforms.some(s => {
        if (!s.active || s.type === 'spring') return false;
        const disc = p.vy ** 2 + 2 * 1420 * (s.y - p.y);
        if (disc < 0) return false;
        const time = (Math.sqrt(disc) - p.vy) / 1420;
        const x = p.x + 285 * time;
        return time > 0 && x > s.x - 5 && x < s.x + s.w - 7;
      });
      if (!willLand) {
        jump = p.airJump;
        glide = !p.airJump;
        dash = glide && !run.dashCooldown;
      }
    }
    const pressed = jump && !jumpHeld;
    const held = pressed || (!jump && jumpHeld && !p.grounded && p.vy < -75);
    const danger = run.bombs.some(b => Math.abs(b.x - p.x) < 110 && b.phase !== 'warning');
    const input = {move: 1, jumpPressed: pressed, jump: held, glide, dashPressed: dash,
      firePressed: !run.fireCooldown && run.ammo > 0 && (danger ||
        run.enemies.some(e => e.alive && Math.abs(e.x - p.x) < 43 && Math.abs(e.y - p.y) < 39))};
    onInput(input);
    step(run, input, dt);
    jumpHeld = held;
    for (const event of run.events.splice(0)) seen.add(event.type);
  }
  return seen;
}
