import { makeLevel } from './levels.js';
import { chapters } from './chapters.js';

const HALF_WIDTH = 12, HEIGHT = 40;
const GRAVITY = 1420, SPEED = 285, MAX_AMMO = 5;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const approach = (a, b, amount) => a + clamp(b - a, -amount, amount);
const emit = (run, type, x, y, value) => run.events.push({type, x, y, value});
const note = (run, type, value) => emit(run, type, run.player.x, run.player.y - 20, value);

function playerAt(check, support) {
  return {x: check.x, y: check.y, vx: 0, vy: 0, face: 1, grounded: true, support,
    gliding: false, dashing: false, balloon: null, invuln: 0, coyote: 0.095,
    airJump: true, bridgeReady: true, variableJump: false, jumpBuffer: 0, jumpWasHeld: false,
    dashTime: 0, dashOrigin: 0, bridgeY: 0, makeBridge: false, balloonTime: 0};
}

function freshBank() {
  return {index: 0, score: 0, starIds: [], itemIds: [], boxIds: [], enemyIds: [], balloonIds: [], raidIds: [],
    ammo: 1, shield: false, maxCombo: 0, stomps: 0, dodges: 0};
}

function openedItem(box, popped) {
  return {id: 'box-' + box.id, x: popped ? box.x : box.x + 64, y: popped ? box.y - 17 : box.y + 69,
    type: box.content, boxId: box.id, boxX: box.x, boxY: box.y, taken: false, age: popped ? 0 : 0.9};
}

function bankProgress(run) {
  run.bank = {index: run.checkpointIndex, score: run.score,
    starIds: run.stars.filter(s => s.taken).map(s => s.id),
    itemIds: run.items.filter(i => i.taken).map(i => i.id),
    boxIds: run.boxes.filter(b => b.used).map(b => b.id),
    enemyIds: run.enemies.filter(e => !e.alive).map(e => e.id),
    balloonIds: run.balloons.filter(b => b.used).map(b => b.id),
    raidIds: run.raids.filter(r => r.used).map(r => r.id),
    ammo: run.ammo, shield: run.shield, maxCombo: run.maxCombo, stomps: run.stomps, dodges: run.dodges};
}

// A visited flag banks collectibles and equipment. Clock and mistakes always follow real play.
export function checkpointSave(run) {
  return {version: 1, chapter: run.chapter, bank: structuredClone(run.bank),
    elapsed: run.elapsed, deaths: run.deaths};
}

function placeAtBank(run) {
  const bank = run.bank, check = run.checks[bank.index];
  run.checkpointIndex = bank.index;
  for (const flag of run.checks) flag.active = flag.id <= bank.index;
  run.platforms = run.platforms.filter(p => p.type !== 'echo');
  for (const p of run.platforms) {
    if (p.type === 'fragile') Object.assign(p, {active: true, life: 1, armed: false, repair: 0});
  }
  run.player = playerAt(check, run.platforms.find(p => p.type === 'solid' && p.x <= check.x && p.x + p.w >= check.x));
  for (const s of run.stars) Object.assign(s, {x: s.homeX, y: s.homeY, taken: bank.starIds.includes(s.id)});
  run.items = run.items.filter(i => i.boxId === undefined);
  for (const b of run.boxes) {
    b.used = bank.boxIds.includes(b.id);
    if (b.used) run.items.push(openedItem(b, false));
  }
  for (const i of run.items) i.taken = bank.itemIds.includes(i.id);
  for (const e of run.enemies) {
    e.alive = !bank.enemyIds.includes(e.id);
    e.x = (e.from + e.to) / 2;
  }
  for (const b of run.balloons) b.used = bank.balloonIds.includes(b.id);
  for (const r of run.raids) r.used = bank.raidIds.includes(r.id);
  Object.assign(run, {score: bank.score, starCount: run.stars.filter(s => s.taken).length,
    ammo: bank.ammo, shield: bank.shield, maxCombo: bank.maxCombo, stomps: bank.stomps, dodges: bank.dodges,
    bombs: [], combo: 0, comboTime: 0, magnet: 0, rainbow: 0, dashCooldown: 0, fireCooldown: 0, glideEnergy: 1});
}

export function createRun(chapterIndex, saved = null) {
  const chapter = Number.isInteger(chapterIndex) && chapters[chapterIndex] ? chapterIndex : 0;
  const run = {chapter, ...makeLevel(chapter), status: 'playing', events: [], bank: freshBank(), elapsed: 0, deaths: 0};
  const bank = saved?.bank;
  if (saved?.version === 1 && saved.chapter === chapter && Number.isInteger(bank?.index) && run.checks[bank.index] &&
      ['starIds','itemIds','boxIds','enemyIds','balloonIds','raidIds'].every(k => Array.isArray(bank[k])) &&
      [bank.score,bank.ammo,bank.maxCombo,bank.stomps,bank.dodges,saved.elapsed,saved.deaths].every(v => Number.isFinite(v) && v >= 0)) {
    run.bank = structuredClone(bank);
    run.elapsed = Math.min(run.level.time, saved.elapsed);
    run.deaths = saved.deaths;
  }
  run.totalStars = run.stars.length;
  run.remaining = run.level.time - run.elapsed;
  if (!run.remaining) run.status = 'timeout';
  placeAtBank(run);
  return run;
}

function respawn(run) {
  run.deaths++;
  placeAtBank(run);
  run.player.invuln = 1.35;
  note(run, 'respawn');
}

function hit(run) {
  const p = run.player;
  if (p.invuln > 0 || run.rainbow > 0) return;
  if (run.shield) {
    run.shield = false;
    p.invuln = 1.35;
    note(run, 'shield');
  } else {
    respawn(run);
  }
}

function tickTerrain(run, dt) {
  const rider = run.player;
  for (const p of run.platforms) {
    if (p.type === 'moving') {
      const wave = Math.sin(run.elapsed * p.pace);
      const x = p.homeX + wave * p.travelX, y = p.homeY + wave * p.travelY;
      if (rider.grounded && rider.support === p) {
        rider.x += x - p.x;
        rider.y += y - p.y;
      }
      p.x = x;
      p.y = y;
    } else if (p.type === 'fragile') {
      if (!p.active) {
        p.repair -= dt;
        if (p.repair <= 0) Object.assign(p, {life: 1, active: true, armed: false});
      } else if (p.armed) {
        p.life = Math.max(0, p.life - dt / 0.58);
        if (!p.life) {
          p.active = false;
          p.repair = 3;
          emit(run, 'break', p.x + p.w / 2, p.y);
        }
      }
    } else if (p.type === 'echo') {
      p.life = Math.max(0, p.life - dt / 1.05);
      if (!p.life) p.active = false;
    }
  }
  if (run.platforms.some(p => p.type === 'echo' && !p.active)) {
    run.platforms = run.platforms.filter(p => p.type !== 'echo' || p.active);
  }
  for (const e of run.enemies) {
    if (!e.alive) continue;
    e.x += e.face * e.speed * dt;
    if (e.x <= e.from || e.x >= e.to) {
      e.x = clamp(e.x, e.from, e.to);
      e.face *= -1;
    }
  }
}

function firework(run) {
  if (run.ammo <= 0 || run.fireCooldown > 0) return;
  const p = run.player, y = p.y - HEIGHT / 2, radius = 198;
  run.ammo--;
  run.fireCooldown = 0.46;
  emit(run, 'fire', p.x, y, radius);
  for (const e of run.enemies) {
    if (e.alive && Math.hypot(e.x - p.x, e.y - 15 - y) <= radius) {
      e.alive = false;
      run.score += 80;
    }
  }
  run.bombs = run.bombs.filter(b => {
    const at = b.phase === 'warning' ? b.targetY : b.y;
    if (Math.hypot(b.x - p.x, at - y) > radius) return true;
    run.score += 60;
    return false;
  });
}

function tickRaids(run, dt) {
  const p = run.player;
  for (const r of run.raids) {
    if (r.used || p.x < r.trigger) continue;
    r.used = true;
    const duration = 1.55 - run.chapter * 0.14;
    run.bombs.push({x: r.x, y: r.y - 300, targetY: r.y, phase: 'warning', radius: 44 + run.chapter * 2,
      t: duration, duration, approached: false, hitPlayer: false});
    emit(run, 'warning', r.x, r.y);
  }
  for (const b of run.bombs) {
    b.t -= dt;
    const dx = Math.abs(b.x - p.x);
    if (dx < 106 && Math.abs(p.y - b.targetY) < 120) b.approached = true;
    if (b.phase === 'warning' && b.t <= 0) {
      Object.assign(b, {phase: 'fall', t: 0.56, duration: 0.56});
      emit(run, 'fallbomb', b.x, b.targetY);
    } else if (b.phase === 'fall') {
      const progress = 1 - clamp(b.t / b.duration, 0, 1);
      b.y = b.targetY - 300 + 300 * progress * progress;
      if (b.t <= 0) {
        Object.assign(b, {phase: 'blast', y: b.targetY, t: 0.32, duration: 0.32});
        emit(run, 'blast', b.x, b.targetY, b.radius);
      }
    }
    const touches = b.phase === 'fall' ? dx < 19 && b.y > p.y - HEIGHT - 8 && b.y < p.y + 7 :
      b.phase === 'blast' && Math.hypot(Math.max(0, dx - HALF_WIDTH), Math.max(0, b.targetY - p.y, p.y - HEIGHT - b.targetY)) <= b.radius;
    if (touches && !b.hitPlayer) {
      b.hitPlayer = true;
      hit(run);
      if (run.player !== p) return;
    }
    if (b.phase === 'blast' && b.t <= 0 && b.approached && !b.hitPlayer) {
      run.score += 100;
      run.dodges++;
      emit(run, 'dodge', b.x, b.targetY, 100);
    }
  }
  run.bombs = run.bombs.filter(b => b.phase !== 'blast' || b.t > 0);
}

function dash(run) {
  const p = run.player;
  const endX = p.x + p.face * 118;
  p.makeBridge = !p.grounded && p.bridgeReady && [p.x, (p.x + endX) / 2, endX].some(x =>
    !run.platforms.some(s => s.active && s.type !== 'echo' && x >= s.x && x <= s.x + s.w && s.y >= p.y - 5));
  if (p.makeBridge) p.bridgeReady = false;
  p.balloon = null;
  p.dashTime = 0.155;
  p.dashOrigin = p.x;
  p.bridgeY = p.y + 12;
  p.dashing = true;
  run.dashCooldown = 0.82;
  note(run, 'dash');
}

function tickFlight(run, input, dt) {
  const p = run.player;
  const direction = clamp(input.move || 0, -1, 1);
  if (direction && !p.dashing) p.face = Math.sign(direction);
  if (input.jumpPressed) p.jumpBuffer = 0.125;
  else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  if (input.dashPressed && run.dashCooldown <= 0) dash(run);
  if (input.firePressed) firework(run);
  if (p.jumpBuffer && !p.dashing && (p.balloon || p.grounded || p.coyote > 0 || p.airJump)) {
    const first = p.balloon || p.grounded || p.coyote > 0;
    p.vy = first ? -520 : -475;
    if (!first) p.airJump = false;
    p.grounded = false;
    p.support = null;
    p.balloon = null;
    p.variableJump = true;
    p.jumpBuffer = p.coyote = 0;
    note(run, first ? 'jump' : 'double');
  }
  p.gliding = false;
  if (p.dashing) {
    p.vx = p.face * 760;
    p.vy = 0;
    p.dashTime -= dt;
  } else {
    p.vx = approach(p.vx, direction * SPEED, (direction ? (p.grounded ? 1920 : 1250) : (p.grounded ? 2230 : 960)) * dt);
    if (p.balloon) {
      p.balloonTime -= dt;
      p.vy = -76;
      if (p.balloonTime <= 0) p.balloon = null;
    } else {
      if (!input.jump && p.jumpWasHeld && p.variableJump && p.vy < -185) p.vy = -185;
      p.vy += GRAVITY * (p.variableJump && !input.jump && p.vy < 0 ? 1.35 : 1) * dt;
      if (!p.grounded && input.glide && run.glideEnergy > 0) {
        const rising = run.winds.some(w => p.x >= w.x && p.x <= w.x + w.w && p.y - 12 >= w.y && p.y - 12 <= w.y + w.h);
        if (rising || p.vy > 0) {
          p.gliding = true;
          run.glideEnergy = Math.max(0, run.glideEnergy - dt / 2.35);
          p.vy = rising ? approach(p.vy, -134, 3550 * dt) : Math.min(p.vy, 66);
        }
      }
      p.vy = Math.min(675, p.vy);
    }
  }
  p.jumpWasHeld = !!input.jump;
}

function land(run, support, top, oldGrounded, heldJump) {
  const p = run.player;
  p.y = top;
  if (support.type === 'spring') {
    Object.assign(p, {vy: heldJump ? -777 : -717, grounded: false, support: null, airJump: true,
      coyote: 0, bridgeReady: true, variableJump: false, gliding: false});
    run.glideEnergy = 1;
    emit(run, 'spring', p.x, top);
    return;
  }
  if (!oldGrounded) emit(run, 'land', p.x, top, Math.min(1, p.vy / 550));
  Object.assign(p, {vy: 0, grounded: true, support, coyote: 0.095, airJump: true, variableJump: false, gliding: false});
  if (support.type !== 'echo') {
    p.bridgeReady = true;
    run.glideEnergy = 1;
  }
  if (support.type === 'fragile') support.armed = true;
}

function movePlayer(run, input, dt) {
  const p = run.player, oldY = p.y, oldGrounded = p.grounded;
  p.x = clamp(p.x + p.vx * dt, HALF_WIDTH, run.level.width - HALF_WIDTH);
  p.y += p.vy * dt;
  if (p.dashing && p.dashTime <= 0) {
    p.dashing = false;
    p.vx = p.face * SPEED;
    if (p.makeBridge) {
      const x = Math.min(p.dashOrigin, p.x) - (p.face < 0 ? 45 : 16);
      run.platforms.push({x, y: p.bridgeY, w: Math.abs(p.x - p.dashOrigin) + 61, type: 'echo', active: true, life: 1});
      emit(run, 'bridge', (p.dashOrigin + p.x) / 2, p.bridgeY);
      p.makeBridge = false;
    }
  }
  p.grounded = false;
  p.support = null;
  if (p.vy < 0) {
    for (const b of run.boxes) {
      const bottom = b.y + 20;
      if (Math.abs(p.x - b.x) > HALF_WIDTH + 20 || oldY - HEIGHT < bottom - 0.5 || p.y - HEIGHT > bottom) continue;
      p.y = bottom + HEIGHT;
      p.vy = 30;
      p.balloon = null;
      if (!b.used) {
        b.used = true;
        run.items.push(openedItem(b, true));
        emit(run, 'box', b.x, b.y, b.content);
      }
      break;
    }
  } else if (!p.balloon) {
    let floor = null, top = Infinity;
    function candidate(surface, x, y, w) {
      const tolerance = oldGrounded && surface.type === 'spring' ? 8 : 2.1;
      if (p.x + HALF_WIDTH <= x || p.x - HALF_WIDTH >= x + w || oldY > y + tolerance || p.y < y || y >= top) return;
      floor = surface;
      top = y;
    }
    for (const s of run.platforms) if (s.active) candidate(s, s.x, s.y, s.w);
    for (const b of run.boxes) candidate(b, b.x - 20, b.y - 20, 40);
    if (floor) land(run, floor, top, oldGrounded, input.jump);
  }
  if (!p.grounded) p.coyote = Math.max(0, p.coyote - dt);
  if (p.y > 654) {
    respawn(run);
    return;
  }
  for (const e of run.enemies) {
    if (!e.alive || Math.abs(p.x - e.x) > 26) continue;
    const head = e.y - 25;
    if (!p.balloon && p.vy > 0 && oldY <= head + 3 && p.y >= head) {
      e.alive = false;
      run.stomps++;
      run.score += 120;
      Object.assign(p, {y: head, vy: input.jump ? -625 : -407, airJump: true, grounded: false, support: null,
        variableJump: false, gliding: false, coyote: 0});
      emit(run, 'stomp', e.x, head, 120);
    } else if (p.y > head + 2 && p.y - HEIGHT < e.y - 2) {
      if (run.rainbow > 0) {
        e.alive = false;
        run.score += 80;
        emit(run, 'clear', e.x, head, 80);
      } else hit(run);
      if (run.player !== p) return;
    }
  }
  if (!p.grounded && !p.balloon && !p.dashing) {
    for (const b of run.balloons) {
      if (b.used || Math.abs(b.x - p.x) > 25 || Math.abs(b.y + 38 - (p.y - HEIGHT)) > 25) continue;
      b.used = true;
      Object.assign(p, {balloon: b, balloonTime: 1.78, vy: -76, gliding: false, airJump: true, variableJump: false});
      emit(run, 'balloon', b.x, b.y);
      break;
    }
  }
}

function collect(run, dt) {
  const p = run.player, center = p.y - HEIGHT / 2;
  for (const s of run.stars) {
    if (s.taken) continue;
    const distance = Math.hypot(s.x - p.x, s.y - center);
    if (run.magnet > 0 && distance > 1 && distance < 170) {
      const amount = Math.min(distance, dt * (560 - distance));
      s.x += (p.x - s.x) / distance * amount;
      s.y += (center - s.y) / distance * amount;
    } else {
      s.x = approach(s.x, s.homeX, dt * 65);
      s.y = approach(s.y, s.homeY, dt * 65);
    }
    if (Math.hypot(s.x - p.x, s.y - center) > 29) continue;
    s.taken = true;
    run.starCount++;
    run.combo = Math.min(8, run.combo + 1);
    run.maxCombo = Math.max(run.maxCombo, run.combo);
    run.comboTime = 1.7;
    run.score += 60 + (run.combo - 1) * 16;
    emit(run, 'star', s.x, s.y, run.combo);
  }
  for (const item of run.items) {
    if (item.taken) continue;
    if (item.boxId !== undefined && item.age < 0.9) {
      item.age = Math.min(0.9, item.age + dt);
      const rise = Math.min(1, item.age / 0.36);
      const drop = Math.max(0, (item.age - 0.36) / 0.54);
      item.x = item.boxX + 47 * rise + 17 * drop;
      item.y = item.boxY - 17 - 50 * Math.sin(rise * Math.PI / 2) + 136 * drop * drop;
      if (item.age < 0.27) continue;
    }
    if (Math.hypot(item.x - p.x, item.y - center) > 33) continue;
    item.taken = true;
    switch (item.type) {
      case 'shield': run.shield = true; break;
      case 'magnet': run.magnet = 9; break;
      case 'rainbow': run.rainbow = 6.5; break;
      case 'key': run.ammo = Math.min(MAX_AMMO, run.ammo + 1); break;
      case 'fire': run.ammo = Math.min(MAX_AMMO, run.ammo + 2); break;
    }
    run.score += item.type === 'key' ? 300 : 75;
    emit(run, item.type === 'key' ? 'key' : 'item', item.x, item.y, item.type);
  }
}

export function step(run, input = {}, dt = 1 / 120) {
  if (run.status !== 'playing') return;
  run.elapsed = Math.min(run.level.time, run.elapsed + dt);
  run.remaining = run.level.time - run.elapsed;
  if (run.remaining <= 0) {
    run.status = 'timeout';
    note(run, 'timeout');
    return;
  }
  for (const k of ['dashCooldown', 'fireCooldown', 'magnet', 'rainbow', 'comboTime']) run[k] = Math.max(0, run[k] - dt);
  if (!run.comboTime) run.combo = 0;
  const p = run.player;
  p.invuln = Math.max(0, p.invuln - dt);
  tickTerrain(run, dt);
  tickFlight(run, input, dt);
  movePlayer(run, input, dt);
  if (p !== run.player) return;
  tickRaids(run, dt);
  if (p !== run.player) return;
  collect(run, dt);
  const next = run.checks[run.checkpointIndex + 1];
  if (next && p.x >= next.x - 8 && p.y < next.y + 36) {
    next.active = true;
    run.checkpointIndex++;
    bankProgress(run);
    emit(run, 'check', next.x, next.y, run.checkpointIndex);
  }
  if (p.x >= run.level.finishX - 5 && p.y < run.level.finishY + 32 && p.y > run.level.finishY - 170) {
    run.status = 'won';
    run.score += 500 + Math.floor(run.remaining) * 3;
    note(run, 'win');
  }
}
