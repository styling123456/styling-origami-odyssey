import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, checkpointSave } from '../dist/game.js';

import { playRoute } from './play-route.js';

const dt = 1 / 120;

function advance(run, seconds, input = {}) {
  for (let i = 0; i < Math.round(seconds / dt); i++) step(run, input, dt);
}

function launch(run, held = true) {
  step(run, { jumpPressed: true, jump: held }, dt);
}

test('a held jump rises higher and a new press in air can double jump only once', () => {
  const short = createRun(0), high = createRun(0);
  launch(short);
  launch(high);
  advance(short, 0.22);
  advance(high, 0.22, { jump: true });
  assert.ok(short.player.y > high.player.y + 24);
  launch(high);
  assert.ok(high.player.vy < -400);
  launch(high);
  assert.equal(high.events.filter(e => e.type === 'double').length, 1);
});

test('a timeout ends the run and a new adventure starts its timer afresh', () => {
  const run = createRun(0);
  advance(run, run.remaining + 0.1);
  assert.equal(run.status, 'timeout');
  assert.equal(run.events.filter(e => e.type === 'timeout').length, 1);
  assert.ok(createRun(0).remaining > 100);
});

for (let chapter = 0; chapter < 4; chapter++) {
  test('chapter ' + (chapter + 1) + ' can be cleared through normal movement and both checkpoint flags', () => {
    const run = createRun(chapter);
    const seen = playRoute(run);
    assert.equal(run.status, 'won', 'stopped at x=' + Math.round(run.player.x) + ', deaths=' + run.deaths);
    assert.equal(run.deaths, 0);
    assert.equal(run.checkpointIndex, 2);
    assert.ok(run.starCount >= 10 && seen.has('win') && seen.has('check'));
  });
}

function place(run, x, y, support = null) {
  Object.assign(run.player, {x, y, vx: 0, vy: 0, support, grounded: !!support, coyote: support ? 0.095 : 0});
}

test('walking off a ledge allows a short ground jump and a late press before landing is buffered', () => {
  for (const [delay, expected] of [[0.04, 'jump'], [0.13, 'double']]) {
    const run = createRun(0);
    const pad = run.platforms[0];
    place(run, pad.x + pad.w - 4, pad.y, pad);
    while (run.player.grounded) step(run, {move: 1}, dt);
    advance(run, delay);
    launch(run);
    assert.equal(run.events.at(-1).type, expected);
  }
  const run = createRun(0);
  launch(run);
  advance(run, 0.07, {jump: true});
  launch(run);
  while (run.player.vy < 0 || run.player.y < 387) step(run, {jump: true}, dt);
  launch(run);
  advance(run, 0.10, {jump: true});
  assert.equal(run.events.filter(e => e.type === 'jump').length, 2);
  assert.ok(run.player.vy < -350);
});

test('a head bump pops one physical supply, which settles within walking reach', () => {
  const run = createRun(0), box = run.boxes[0], island = run.platforms[0];
  place(run, box.x, island.y, island);
  launch(run);
  advance(run, 0.23, {jump: true});
  assert.ok(box.used);
  const item = run.items.find(i => i.boxId === box.id);
  assert.equal(item.type, 'shield');
  assert.ok(!item.taken && !run.shield);
  advance(run, 0.92);
  launch(run);
  advance(run, 0.2, {jump: true});
  assert.equal(run.items.filter(i => i.boxId === box.id).length, 1);
  assert.equal(run.events.filter(e => e.type === 'box').length, 1);
  advance(run, 0.36, {move: 1});
  assert.ok(item.taken && run.shield);
});

test('a checkpoint serializes its bank, while unbanked stars roll back without refunding time', () => {
  const run = createRun(0);
  playRoute(run, r => r.checkpointIndex === 1);
  const banked = {stars: run.starCount, score: run.score};
  playRoute(run, r => r.starCount > banked.stars);
  assert.ok(run.starCount > banked.stars);
  const save = JSON.parse(JSON.stringify(checkpointSave(run)));
  const loaded = createRun(0, save);
  assert.equal(loaded.elapsed, run.elapsed);
  assert.equal(loaded.player.x, loaded.checks[1].x);
  assert.equal(loaded.score, banked.score);
  assert.equal(loaded.starCount, banked.stars);
  const elapsed = run.elapsed;
  place(run, run.player.x, 712);
  step(run, {}, dt);
  assert.equal(run.deaths, 1);
  assert.ok(run.elapsed > elapsed && run.events.some(e => e.type === 'respawn'));
  assert.equal(run.score, banked.score);
  assert.equal(run.starCount, banked.stars);
});

test('grabbed balloons lift and steer, release on jump or dash, and run out of lift', () => {
  for (const exit of ['jump', 'dash', 'wait']) {
    const run = createRun(0), b = run.balloons[0];
    place(run, b.x, b.y + 78);
    step(run, {}, dt);
    assert.ok(b.used && run.player.balloon);
    const start = {...run.player};
    advance(run, 0.34, {move: 1});
    assert.ok(run.player.x > start.x + 30 && run.player.y < start.y - 18);
    if (exit === 'jump') launch(run);
    if (exit === 'dash') step(run, {dashPressed: true}, dt);
    if (exit === 'wait') advance(run, 1.55);
    assert.ok(!run.player.balloon && b.used);
  }
});

test('stomping rebounds higher with jump held, while side contact consumes one shield or returns to the flag', () => {
  for (const held of [true, false]) {
    const run = createRun(0), enemy = run.enemies[0];
    place(run, enemy.x, enemy.y - 28);
    run.player.vy = 520;
    step(run, {jump: held}, dt);
    assert.ok(!enemy.alive && run.stomps === 1);
    assert.ok(held ? run.player.vy < -600 : run.player.vy > -450 && run.player.vy < -390);
  }
  for (const shield of [true, false]) {
    const run = createRun(0), enemy = run.enemies[0];
    place(run, enemy.x - 15, enemy.y);
    run.shield = shield;
    step(run, {}, dt);
    assert.ok(enemy.alive && !run.shield);
    assert.ok(run.events.some(e => e.type === (shield ? 'shield' : 'respawn')));
    assert.equal(run.deaths, shield ? 0 : 1);
  }
});

test('stars chain, magnet attracts, rainbow expires and cannot rescue a fall, and keys grant supplies', () => {
  const run = createRun(0), p = run.player;
  function give(type) {
    run.items.push({x: p.x, y: p.y - 20, type, taken: false});
    step(run, {}, dt);
  }
  give('magnet');
  advance(run, 0.6);
  assert.ok(run.starCount >= 2 && run.maxCombo >= 2 && run.magnet > 0);
  const gap = run.comboTime + 0.1;
  advance(run, gap);
  assert.equal(run.combo, 0);
  const score = run.score, ammo = run.ammo;
  give('key');
  assert.equal(run.score, score + 300);
  assert.equal(run.ammo, ammo + 1);
  give('rainbow');
  const enemy = run.enemies[0];
  place(run, enemy.x - 10, enemy.y);
  step(run, {}, dt);
  assert.ok(!enemy.alive && !run.deaths);
  advance(run, 9);
  assert.ok(run.magnet === 0 && run.rainbow === 0);
  give('rainbow');
  place(run, p.x, 700);
  step(run, {}, dt);
  assert.equal(run.deaths, 1);
});

test('fireworks clear nearby hazards once per shot and leave distant enemies intact', () => {
  const run = createRun(1), raid = run.raids.at(-1), near = run.enemies.at(-1), far = run.enemies[0];
  place(run, raid.x + 60, raid.y);
  step(run, {}, dt);
  assert.ok(run.bombs.some(b => b.x === raid.x));
  run.ammo = 2;
  step(run, {firePressed: true}, dt);
  assert.ok(!near.alive && far.alive && run.bombs.every(b => b.x !== raid.x));
  step(run, {firePressed: true}, dt);
  assert.equal(run.ammo, 1);
  advance(run, 0.50);
  step(run, {firePressed: true}, dt);
  advance(run, 0.50);
  step(run, {firePressed: true}, dt);
  assert.equal(run.ammo, 0);
  assert.equal(run.events.filter(e => e.type === 'fire').length, 2);
});

test('raid markers precede falling shells, explosions have a limited radius, and a dodge pays once', () => {
  const run = createRun(0), raid = run.raids[0];
  place(run, raid.x + 80, raid.y);
  step(run, {}, dt);
  const bomb = run.bombs[0];
  assert.equal(bomb.phase, 'warning');
  assert.ok(bomb.t > 1.4);
  advance(run, 1.43);
  assert.equal(bomb.phase, 'warning');
  advance(run, 0.23);
  assert.equal(bomb.phase, 'fall');
  advance(run, 0.49);
  assert.equal(bomb.phase, 'blast');
  assert.ok(bomb.radius < 65 && !run.deaths);
  advance(run, 3);
  assert.equal(run.bombs.length, 0);
  assert.equal(run.dodges, 1);
  const hit = createRun(0);
  place(hit, raid.x, raid.y);
  advance(hit, 1.7);
  assert.equal(hit.deaths, 0);
  advance(hit, 0.56);
  assert.equal(hit.deaths, 1);
});

test('moving islands carry the fox, fragile paper repairs, and a paper flower launches from its cap', () => {
  const run = createRun(1), moving = run.platforms.find(s => s.type === 'moving');
  place(run, moving.x + 55, moving.y, moving);
  advance(run, 0.28);
  assert.ok(Math.abs(run.player.x - (moving.x + 55)) < 0.05 && Math.abs(run.player.y - moving.y) < 0.05);
  const fragile = run.platforms.find(s => s.type === 'fragile');
  place(run, fragile.x + 75, fragile.y, fragile);
  advance(run, 0.48);
  assert.ok(fragile.active && fragile.life < 0.25);
  advance(run, 0.18);
  assert.ok(!fragile.active && !run.player.grounded);
  place(run, 80, run.platforms[0].y, run.platforms[0]);
  advance(run, 3.04);
  assert.ok(fragile.active && fragile.life === 1);
  const spring = run.platforms.find(s => s.type === 'spring');
  place(run, spring.x + spring.w / 2, spring.y - 2);
  run.player.vy = 430;
  step(run, {jump: true}, dt);
  assert.ok(run.player.vy < -710 && run.events.some(e => e.type === 'spring'));
});

test('an air dash builds a temporary solid bridge over a gap, and glide gains height only inside an updraft', () => {
  const run = createRun(2), gap = run.platforms.find(s => s.type === 'fragile').x - 105;
  place(run, gap, 237);
  step(run, {dashPressed: true}, dt);
  advance(run, 0.33);
  const bridge = run.platforms.find(s => s.type === 'echo');
  assert.ok(bridge?.active && run.player.grounded && run.player.support === bridge);
  assert.ok(!run.player.bridgeReady && run.dashCooldown > 0);
  advance(run, 1.0);
  assert.ok(!run.platforms.includes(bridge));
  const w = run.winds[0];
  place(run, w.x + w.w / 2, w.y + w.h * 0.68);
  const y = run.player.y;
  run.player.vy = 90;
  advance(run, 0.37, {glide: true});
  assert.ok(run.player.gliding && run.player.vy < 0 && run.player.y < y - 19 && run.glideEnergy < 1);
  place(run, 78, run.platforms[0].y, run.platforms[0]);
  step(run, {}, dt);
  assert.equal(run.glideEnergy, 1);
});
