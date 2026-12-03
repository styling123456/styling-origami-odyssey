import { test, expect } from '@playwright/test';
import { createRun, checkpointSave } from '../dist/game.js';
import { playRoute } from './play-route.js';

const saveKey = 'styling.origami.v1';

test('home, all chapters, guide and independent saved sound controls', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button',{name:'继续冒险'})).toBeDisabled();
  await expect(page.locator('#chapter-cards button')).toHaveCount(4);
  await page.getByRole('button',{name:'选择关卡'}).click();
  await expect(page.locator('dialog .chapter-card')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'玩法说明'}).click();
  await page.getByRole('button',{name:'机关与道具'}).click();
  await expect(page.getByText('检查旗。',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'声音',exact:true}).click();
  await page.getByRole('button',{name:'背景音乐'}).click();
  await expect(page.getByRole('button',{name:'背景音乐'})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:'动作音效'})).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Escape');
  await page.locator('.sound-toggle').click();
  await page.reload();
  await expect(page.locator('.sound-toggle')).toHaveText('声音关');
  const mix = await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).mix,saveKey);
  expect(mix).toEqual({muted:true,music:false,sfx:true});
});

test('real keyboard actions, pickup, pause, continue and restart', async ({ page }) => {
  const errors = []; page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button',{name:'开始冒险'}).click();
  await page.keyboard.down('KeyD');
  await expect(page.locator('#hud-score')).not.toHaveText('0');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await page.keyboard.press('Space');
  await page.keyboard.press('KeyX');
  await page.keyboard.press('KeyE');
  await page.keyboard.up('KeyD');
  await expect(page.locator('#hud-ammo')).toContainText('×0');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading',{name:'冒险暂停'})).toBeVisible();
  const time = await page.locator('#hud-time').textContent();
  await page.waitForTimeout(1150);
  await expect(page.locator('#hud-time')).toHaveText(time);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).not.toBeVisible();
  await page.getByRole('button',{name:'暂停'}).click();
  await page.getByRole('button',{name:'重新开始'}).click();
  await expect(page.locator('#hud-score')).toHaveText('0');
  await expect(page.locator('#hud-ammo')).toHaveText('×1');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'返回首页'}).click();
  await page.reload();
  await page.getByRole('button',{name:'继续冒险'}).click();
  await expect(page.locator('#hud-chapter')).toHaveText('风起草甸');
  expect(errors).toEqual([]);
});

test('portrait and landscape support two real touch contacts outside the playing field', async ({browser,baseURL}) => {
  const context = await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2});
  const page = await context.newPage(), client = await context.newCDPSession(page);
  const errors = []; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(baseURL);
  await page.getByRole('button',{name:'开始冒险'}).tap();
  async function contact(name,id) {
    const b = await page.locator('[data-control="' + name + '"]').boundingBox();
    return {x:b.x+b.width/2,y:b.y+b.height/2,id,radiusX:3,radiusY:3};
  }
  for (const size of [{width:390,height:844},{width:844,height:390}]) {
    await page.setViewportSize(size);
    const field = await page.locator('#world').boundingBox(), buttons = await page.locator('.touch-deck').boundingBox();
    expect(buttons.y).toBeGreaterThanOrEqual(field.y+field.height-1);
    const right = await contact('right',1), jump = await contact('jump',2);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right]});
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right,jump]});
    await expect(page.locator('.touch-deck button.pressed')).toHaveCount(2);
    await page.waitForTimeout(190);
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[right]});
    await expect(page.locator('.touch-deck button.pressed')).toHaveCount(1);
    await page.waitForTimeout(230);
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect(page.locator('.touch-deck button.pressed')).toHaveCount(0);
    const bounds = await page.evaluate(()=>({scroll:scrollY,width:document.documentElement.scrollWidth,viewport:innerWidth}));
    expect(bounds.scroll).toBe(0); expect(bounds.width).toBe(bounds.viewport);
  }
  await expect(page.locator('#route-pct')).not.toHaveText('0%');
  expect(errors).toEqual([]); await context.close();
});

// The clock advances in groups of identical inputs. The normal DOM key handlers, simulation,
// canvas, HUD, persistence and result screen all run as shipped.
async function controlledFrames(page) {
  await page.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window);
    let loop, stamp=100;
    window.requestAnimationFrame = callback => {
      if (callback.name !== 'frame') return native(callback);
      loop=callback; return 1;
    };
    window.gameFrame = ticks => { stamp += ticks * 1000/120; loop(stamp); };
  });
}
function planInputs(run,stop) {
  const groups = [];
  playRoute(run,stop,input => {
    const keys = ['ArrowRight'];
    if (input.jump) keys.push('Space');
    if (input.glide) keys.push('ShiftLeft');
    if (input.firePressed) keys.push('KeyE');
    if (input.dashPressed) keys.push('KeyX');
    const signature = keys.join(' ');
    const last = groups.at(-1);
    if (last && last.signature === signature && last.ticks < 8) last.ticks++;
    else groups.push({keys,signature,ticks:1});
  });
  return groups;
}
async function performRoute(page,groups) {
  await page.evaluate(groups => {
    const held = new Set();
    function key(type,code) { document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true})); }
    window.gameFrame(0);
    for (const {keys,ticks} of groups) {
      for (const code of held) if (!keys.includes(code)) {key('keyup',code);held.delete(code);}
      for (const code of keys) if (!held.has(code)) {key('keydown',code);held.add(code);}
      window.gameFrame(ticks);
    }
    for (const code of held) key('keyup',code);
    for (let i=0;i<12;i++) window.gameFrame(8);
  },groups);
}
test('four keyboard replays reach the game result screens and persist all four records', async ({page}) => {
  test.setTimeout(100_000);
  const errors = [];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:960,height:560});
  await controlledFrames(page); await page.goto('/');
  await page.locator('.sound-toggle').click();
  await page.getByRole('button',{name:'开始冒险'}).click();
  for (let i=0;i<4;i++) {
    const run = createRun(i), groups = planInputs(run);
    expect(run.status).toBe('won');
    await performRoute(page,groups);
    await expect(page.getByRole('heading',{name:i===3?'星夜抵达！':'顺利通关！'})).toBeVisible();
    await expect(page.locator('.result-grid b').nth(0)).toHaveText(String(run.score));
    await expect(page.locator('.result-grid b').nth(1)).toHaveText(run.starCount + ' / ' + run.totalStars);
    if (i<3) await page.getByRole('button',{name:'下一章'}).click();
  }
  await page.getByRole('button',{name:'返回首页'}).click();
  await page.reload();
  await expect(page.locator('#atlas-count')).toHaveText('4 / 4 章通关');
  expect(errors).toEqual([]);
});

test('reloading a reached checkpoint restores its bank, and timeout can be retried', async ({page}) => {
  const run = createRun(0), groups = planInputs(run,g=>g.checkpointIndex === 1);
  await page.setViewportSize({width:850,height:540}); await controlledFrames(page); await page.goto('/');
  await page.locator('.sound-toggle').click();await page.getByRole('button',{name:'开始冒险'}).click();
  await performRoute(page,groups);
  await page.keyboard.press('Escape');await page.reload();
  await page.getByRole('button',{name:'继续冒险'}).click();
  await expect(page.locator('#hud-score')).toHaveText(String(run.bank.score));
  await expect(page.locator('#scene-note')).toContainText('第 1 面检查旗');
  const almostOver = checkpointSave(run); almostOver.elapsed=run.level.time-.2;
  await page.getByRole('button',{name:'暂停'}).click();
  await page.getByRole('button',{name:'返回首页'}).click();
  await page.evaluate(({k,s})=>{const d=JSON.parse(localStorage.getItem(k));d.resume=s;localStorage.setItem(k,JSON.stringify(d));},{k:saveKey,s:almostOver});
  await page.reload();await page.getByRole('button',{name:'继续冒险'}).click();
  await page.evaluate(()=>{window.gameFrame(0);for(let i=0;i<12;i++)window.gameFrame(8);});
  await expect(page.getByRole('heading',{name:'时间到了'})).toBeVisible();
  await page.getByRole('button',{name:'重新开始'}).click();
  await expect(page.locator('#hud-time')).toHaveText('2:35');await expect(page.locator('#hud-score')).toHaveText('0');
});

test('another tab changing sound or resuming an older run preserves the newest adventure', async ({page,context}) => {
  const other = await context.newPage();
  await page.goto('/'); await other.goto('/');
  await page.getByRole('button',{name:'开始冒险'}).click();
  await other.locator('.sound-toggle').click();
  await other.reload();
  await expect(other.getByRole('button',{name:'继续冒险'})).toBeEnabled();
  await other.locator('#chapter-cards [data-chapter="2"]').click();
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await other.getByRole('button',{name:'暂停'}).click();
  await other.getByRole('button',{name:'返回首页'}).click();
  await other.reload();
  await other.getByRole('button',{name:'继续冒险'}).click();
  await expect(other.locator('#hud-chapter')).toHaveText('潮汐海岸');
  await expect(other.locator('.sound-toggle')).toHaveText('声音关');
});
