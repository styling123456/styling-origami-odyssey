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

async function finger(page,name,id) {
  const box = await page.locator('[data-control="' + name + '"]').boundingBox();
  return {x:box.x+box.width/2,y:box.y+box.height/2,id,radiusX:3,radiusY:3};
}

test('phone controls fit thumbs and a held direction can slide while jumping', async ({browser,baseURL}) => {
  const context = await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2});
  const page = await context.newPage(), client = await context.newCDPSession(page);
  const errors = []; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(baseURL);
  await page.getByRole('button',{name:'玩法说明'}).tap();
  await expect(page.locator('dialog kbd:visible')).toHaveCount(0);
  await expect(page.locator('dialog')).toContainText('换向');
  await page.getByRole('button',{name:'关闭',exact:true}).tap();
  await page.getByRole('button',{name:'开始冒险'}).tap();
  const touch = (type,...touchPoints) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
  for (const size of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:667,height:375}]) {
    await page.setViewportSize(size);
    const field = await page.locator('#world').boundingBox(), buttons = await page.locator('.touch-deck').boundingBox();
    expect(buttons.y).toBeGreaterThanOrEqual(field.y+field.height-1);
    for (const button of await page.locator('[data-control], [data-act="pause"]').all()) {
      const b = await button.boundingBox();
      expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x+b.width).toBeLessThanOrEqual(size.width);
    }
    const left = await finger(page,'left',1), right = await finger(page,'right',1), jump = await finger(page,'jump',2);
    const middle = {...right,x:(left.x+right.x)/2};
    await touch('touchStart',right);
    await touch('touchStart',right,jump);
    await expect(page.locator('.touch-deck button.pressed')).toHaveCount(2);
    await touch('touchMove',left,jump);
    await expect(page.locator('[data-control="left"]')).toHaveClass(/pressed/);
    await expect(page.locator('[data-control="right"]')).not.toHaveClass(/pressed/);
    await touch('touchMove',middle,jump);
    await expect(page.locator('.directions .pressed')).toHaveCount(0);
    await expect(page.locator('[data-control="jump"]')).toHaveClass(/pressed/);
    await touch('touchMove',right,jump);
    await touch('touchEnd',jump);
    await expect(page.locator('[data-control="right"]')).toHaveClass(/pressed/);
    if (size.width === 320) await expect(page.locator('#route-pct')).not.toHaveText('0%');
    await touch('touchCancel');
    await expect(page.locator('.touch-deck button.pressed')).toHaveCount(0);
    const bounds = await page.evaluate(()=>({scroll:scrollY,width:document.documentElement.scrollWidth,viewport:innerWidth}));
    expect(bounds.scroll).toBe(0); expect(bounds.width).toBe(bounds.viewport);
  }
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
async function advance(page,ticks) {
  await page.evaluate(count => {
    while (count > 0) {
      const n = Math.min(8,count);
      window.gameFrame(n); count -= n;
    }
  },ticks);
}

test('holding the touch jump opens the wings and action buttons report supplies and cooldowns', async ({browser,baseURL}) => {
  const ctx = await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  const page = await ctx.newPage(), client = await ctx.newCDPSession(page);
  await controlledFrames(page); await page.goto(baseURL);
  await page.getByRole('button',{name:'开始冒险'}).tap();
  await advance(page,12);
  const jump = await finger(page,'jump',2), glide = await finger(page,'glide',2);
  const wings = page.locator('[data-control="glide"]');
  const touch = (type,...touchPoints) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',jump); await advance(page,65);
  await expect(wings).toHaveClass(/deployed/);
  expect(await page.locator('#wing-fill').evaluate(el=>parseFloat(el.style.width))).toBeLessThan(100);
  await touch('touchEnd'); await advance(page,9);
  await expect(wings).not.toHaveClass(/deployed/);
  await touch('touchStart',glide); await advance(page,9);
  await expect(wings).toHaveClass(/deployed/);
  await touch('touchEnd'); await page.getByRole('button',{name:'释放烟花'}).tap(); await advance(page,12);
  await expect(page.locator('#touch-ammo')).toHaveText('0');
  await expect(page.getByRole('button',{name:'释放烟花'})).toBeDisabled();
  const dash = page.getByRole('button',{name:'冲刺',exact:true});
  await dash.tap(); await advance(page,12); await expect(dash).toBeDisabled();
  await expect(dash).toContainText('s');
  await advance(page,120); await expect(dash).toBeEnabled();
  const right = await finger(page,'right',1);
  await touch('touchStart',right); await page.setViewportSize({width:844,height:390});
  await expect(page.locator('.touch-deck .pressed')).toHaveCount(0);
  await touch('touchEnd'); await ctx.close();
});

test('two thumbs complete four chapters using touch alone', async ({browser,baseURL}) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:667,height:375}});
  const page = await ctx.newPage(), client = await ctx.newCDPSession(page);
  await controlledFrames(page); await page.goto(baseURL);
  await page.getByRole('button',{name:'开始冒险'}).tap();
  const touch = (type,...touchPoints) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
  for (let i=0;i<4;i++) {
    await page.setViewportSize(i%2 ? {width:390,height:844} : {width:667,height:375});
    const right = await finger(page,'right',1), buttons = {};
    for (const name of ['jump','dash','glide','fire']) buttons[name] = await finger(page,name,2);
    const run = createRun(i), gestures = [];
    playRoute(run,undefined,input => {
      const action = input.jump ? 'jump' : input.dashPressed ? 'dash' : input.firePressed ? 'fire' : input.glide ? 'glide' : null;
      if (gestures.at(-1)?.action === action) gestures.at(-1).ticks++;
      else gestures.push({action,ticks:1});
    });
    await page.evaluate(()=>window.gameFrame(0));
    await touch('touchStart',right);
    let held = null;
    for (const {action,ticks} of gestures) {
      if (held) await touch('touchEnd',buttons[held]);
      if (action) await touch('touchStart',right,buttons[action]);
      await advance(page,ticks);
      held = action;
    }
    await touch('touchEnd'); await advance(page,96);
    await expect(page.getByRole('heading',{name:i===3?'星夜抵达！':'顺利通关！'})).toBeVisible();
    await expect(page.locator('.result-grid b').nth(1)).toHaveText(run.starCount+' / '+run.totalStars);
    if (i<3) await page.getByRole('button',{name:'下一章'}).tap();
  }
  await page.getByRole('button',{name:'返回首页'}).tap(); await page.reload();
  await expect(page.locator('#atlas-count')).toHaveText('4 / 4 章通关');
  await ctx.close();
});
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
