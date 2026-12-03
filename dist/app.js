import { chapters } from './chapters.js';
import { createRun, step, checkpointSave } from './game.js';
import { createPainter } from './painter.js';
import { createAudio } from './audio.js';
import { icon, fillIcons } from './icons.js';

const $ = selector => document.querySelector(selector);
const home = $('#home'), game = $('#game'), dialog = $('#sheet-dialog');
const content = $('#dialog-content'), canvas = $('#world');
const directions = $('.directions'), touchDeck = $('.touch-deck');
const touchButtons = new Map(Array.from(touchDeck.querySelectorAll('[data-control]'), b => [b.dataset.control,b]));
const touchLayout = matchMedia('(any-pointer: coarse), (max-width: 700px)');
let hasTouch = navigator.maxTouchPoints > 0;
const audio = createAudio(), painter = createPainter(canvas);
const saveKey = 'styling.origami.v1';
const pad = n => String(n).padStart(2, '0');
const seconds = t => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60));
const validChapter = n => Number.isInteger(n) && n >= 0 && n < chapters.length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fixedStep = 1 / 120;
const view = { x: 0, y: 0, w: 960, h: 540, dpr: 1 };
const stampPositions = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
const powerNames = { shield: '泡泡护盾', magnet: '吸星磁铁', rainbow: '彩虹强化', fire: '烟花补给' };
const ordinal = ['一', '二', '三', '四'];

function readSave() {
  let data;
  try { data = JSON.parse(localStorage.getItem(saveKey)) || {}; } catch { data = {}; }
  const records = chapters.map((_, i) => {
    const rec = data.records?.[i];
    if (!rec || !Number.isFinite(rec.score) || !Number.isFinite(rec.time) || !Number.isFinite(rec.stars)) return null;
    return { score: rec.score, time: rec.time, stars: rec.stars };
  });
  return { owner: typeof data.owner === 'string' ? data.owner : null, last: validChapter(data.last) ? data.last : null, resume: data.resume?.version === 1 && validChapter(data.resume.chapter) ? data.resume : null,
    mix: { muted: data.mix?.muted === true, music: data.mix?.music !== false, sfx: data.mix?.sfx !== false }, records };
}
const save = readSave();
let saveAvailable = true, attemptId = '';
function changeSave(update) {
  const latest = saveAvailable ? readSave() : save;
  const changed = update(latest);
  Object.assign(save,latest);
  if (changed === false) return;
  try { localStorage.setItem(saveKey, JSON.stringify(save)); } catch {
    if (saveAvailable) $('.save-note').innerHTML = icon('saved') + ' 本次进度仅在此页保留';
    saveAvailable = false;
  }
}
let mode = 'home', panel = '', panelParent = '', helpTab = 'controls', run = null;
let lastFrame = 0, accumulator = 0, saveAt = 0, hudAt = 0, resultDelay = 0, worldTime = 0;
let noteUntil = 0, cameraSnap = true;
const pendingEvents = [], keys = new Set(), pointers = new Map(), edges = new Set();
const codes = { ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', Space:'jump',
  ShiftLeft:'glide', ShiftRight:'glide', KeyX:'dash', KeyE:'fire' };
function touchHeld(name) {
  for (const action of pointers.values()) if (action === name) return true;
  return false;
}
function active(name) {
  for (const key of keys) if (codes[key] === name) return true;
  return touchHeld(name);
}
const actionButton = (action, label, shape, style = 'paper') =>
  '<button class="button ' + style + '" data-act="' + action + '">' + icon(shape) + label + '</button>';
const heading = (kicker,title) => '<span class="overline">' + kicker + '</span><h2 id="dialog-title">' + title + '</h2>';

function chapterCard(chapter, i, inDialog = false) {
  const rec = save.records[i], current = (save.last ?? 0) === i;
  const state = rec ? ('最高 ' + rec.score + ' 分') : save.resume?.chapter === i ? '正在冒险' : i === 0 && save.last === null ? '冒险起点' : '可探索';
  const badge = '<span class="chapter-state">' + state + '</span>';
  return '<button class="chapter-card ' + (current ? 'selected':'') + '" style="--accent:' + chapter.color + '" data-chapter="' + i + '" aria-label="游玩' + chapter.name + '">' +
    '<span class="chapter-picture" style="background-image:url(./assets/chapter-stamps.webp);background-size:200% 200%;background-position:' + stampPositions[i] + '"></span>' +
    '<span class="chapter-info"><span class="chapter-kicker">CHAPTER ' + pad(i+1) + '</span><strong class="chapter-name">' + chapter.name + '</strong>' +
    (inDialog ? '' : badge) + '</span>' + (inDialog ? badge : '') + '</button>';
}
function refreshHome() {
  $('#chapter-cards').innerHTML = chapters.map((c,i) => chapterCard(c,i)).join('');
  $('#atlas-count').textContent = save.records.filter(Boolean).length + ' / 4 章通关';
  const cont = $('[data-act="continue"]');
  cont.disabled = save.last === null;
  cont.title = cont.disabled ? '开始冒险后可从最近的旗帜继续' : '继续' + chapters[save.resume?.chapter ?? save.last].name;
}
function updateSound() {
  audio.setMix(save.mix);
  for (const el of document.querySelectorAll('.sound-toggle')) {
    el.innerHTML = icon(save.mix.muted ? 'mute':'volume') + '<span class="sound-label">声音' + (save.mix.muted ? '关':'开') + '</span>';
    el.setAttribute('aria-pressed',String(!save.mix.muted));
    el.title = save.mix.muted ? '开启声音':'静音';
  }
}
function releaseInput() {
  keys.clear(); pointers.clear(); edges.clear();
  for (const b of document.querySelectorAll('[data-control].pressed')) b.classList.remove('pressed');
}
function sampleInput() {
  const p = run.player, jumpPressed = edges.has('jump');
  const holdToGlide = touchHeld('jump') && !p.grounded && (p.vy >= 0 || p.gliding);
  const input = { move: Number(active('right')) - Number(active('left')), jump: active('jump') || jumpPressed,
    glide: active('glide') || holdToGlide, jumpPressed, dashPressed: edges.has('dash'), firePressed: edges.has('fire') };
  edges.clear();
  return input;
}
function showPanel(name, body, closeable = true) {
  panel = name;
  content.innerHTML = body;
  $('.dialog-close').hidden = !closeable;
  if (!dialog.open) dialog.showModal();
  const first = content.querySelector('.primary,button');
  if (first) first.focus({preventScroll:true});
}
function hidePanel() {
  if (dialog.open) dialog.close();
  panel = ''; panelParent = '';
  releaseInput();
}
function showLevels() {
  showPanel('levels', heading('CHAPTER SELECT','选择关卡') +
    '<div class="dialog-levels">' + chapters.map((c,i) => chapterCard(c,i,true)).join('') + '</div>');
}
const helpControls = '<dl class="help-list"><dt><kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd></dt><dd>左右移动</dd>' +
  '<dt><kbd>空格</kbd></dt><dd>轻点小跳，长按高跳。空中再按可二段跳。</dd><dt><kbd>Shift</kbd></dt><dd>按住展开纸翼，落地恢复能量。</dd>' +
  '<dt><kbd>X</kbd></dt><dd>短距冲刺。飞越缺口时可留下一座回声纸桥。</dd><dt><kbd>E</kbd></dt><dd>消耗一枚烟花，清除附近墨团和炮弹。</dd>' +
  '<dt><kbd>Esc</kbd></dt><dd>暂停或继续</dd></dl>';
const touchGuide = '<dl class="help-list"><dt>' + icon('touch') + '方向盘</dt><dd>左手按住一侧移动，左右滑动换向。滑回中间或松手停下。</dd>' +
  '<dt>' + icon('up') + '跳跃</dt><dd>右手轻点小跳，长按高跳。空中松开再点可二段跳。</dd>' +
  '<dt>' + icon('wing') + '滑翔</dt><dd>跳起后持续按住跳跃，下落时自动展开纸翼。也可以单独按住滑翔，松手收翼。</dd>' +
  '<dt>' + icon('dash') + '冲刺</dt><dd>点一下向前冲。在缺口上方冲刺可留下回声纸桥。</dd>' +
  '<dt>' + icon('fire') + '烟花</dt><dd>点一下清除附近危险，角标显示剩余弹药。</dd>' +
  '<dt>' + icon('pause') + '暂停</dt><dd>点右上角暂停，可从原位置继续。</dd></dl>';
const helpField = '<div class="field-notes"><p><strong>纸岛。</strong> 踩纸花可以弹高，黄色裂纹纸台会碎落。踏上移动岛会随它前进，展开纸翼可乘风升高。</p>' +
  '<p><strong>星星与补给。</strong> 连续收星提高得分。从下方顶纸盒，再跳起拾取道具。金钥匙值 300 分，另外补一枚烟花。</p>' +
  '<p><strong>气球与墨团。</strong> 跳起抓住气球，跳跃或冲刺可松手。从上方踩墨团会反弹，长按跳跃弹得更高。</p>' +
  '<p><strong>空袭。</strong> 看到地面的落点标记就离开爆炸圈。擦身闪避可得分，也能提前用烟花清场。</p>' +
  '<p><strong>检查旗。</strong> 触旗会保存星星、分数和装备。失足或无护盾受击会回到最近的旗帜，放弃旗后所得，计时继续。彩虹也无法阻止坠落。</p></div>';
function soundRows() {
  return [['muted','volume','总声音'],['music','note','背景音乐'],['sfx','spark','动作音效']].map(([key,image,label]) => {
    const on = key === 'muted' ? !save.mix.muted : save.mix[key];
    return '<button class="sound-row" data-mix="' + key + '" aria-pressed="' + on + '"><span>' + icon(image) + label + '</span><span class="switch"></span></button>';
  }).join('');
}
function showHelp(tab = 'controls') {
  helpTab = tab;
  const tabs = [['controls','操作'],['field','机关与道具'],['sound','声音']];
  showPanel('help',heading('FIELD GUIDE','玩法说明') + '<div class="tabs">' + tabs.map(([key,label]) =>
    '<button data-help="' + key + '" aria-pressed="' + (tab === key) + '">' + label + '</button>').join('') + '</div>' +
    (tab === 'sound' ? soundRows() : tab === 'field' ? helpField :
      document.documentElement.classList.contains('touch-ui') ? touchGuide : helpControls));
}
function showPause() {
  if (!run || run.status !== 'playing') return;
  mode = 'paused';
  releaseInput();
  persistRun();
  audio.setScene('paused',run.chapter);
  const flag = run.checkpointIndex ? '第 ' + run.checkpointIndex + ' 面检查旗' : '起点旗';
  showPanel('pause',heading('ADVENTURE PAUSED','冒险暂停') +
    '<p class="dialog-text">' + chapters[run.chapter].name + ' · 剩余 ' + seconds(Math.ceil(run.remaining)) + '<br>已存至' + flag + '。本页继续可从当前位置接着玩。</p>' +
    '<div class="dialog-actions">' + actionButton('resume','继续游戏','play','primary') + actionButton('restart','重新开始','restart') + '</div>' +
    '<div class="dialog-subactions"><button class="textbtn" data-act="help">玩法说明与声音</button><button class="textbtn" data-act="home">返回首页</button></div>');
}
function resumePlay() {
  if (mode !== 'paused') return;
  hidePanel(); mode = 'play'; accumulator = 0; lastFrame = 0;
  audio.setScene('play',run.chapter);
}
function closePanel() {
  if (panelParent === 'result') { panelParent = ''; showResult(); return; }
  if (panel === 'result') return;
  if (panel === 'pause') { resumePlay(); return; }
  if (panelParent === 'pause') { panelParent = ''; showPause(); return; }
  hidePanel();
}
function persistRun(claim = false) {
  if (!run || run.status !== 'playing') return;
  changeSave(latest => {
    if (!claim && latest.owner !== attemptId) return false;
    latest.owner = attemptId;
    latest.last = run.chapter;
    latest.resume = checkpointSave(run);
  });
}
function toggleMix(key) {
  changeSave(latest => { latest.mix[key] = !latest.mix[key]; });
  updateSound();
}
function announce(text, duration=2) {
  $('#scene-note').textContent = text;
  $('#scene-note').classList.add('show');
  noteUntil = worldTime + duration;
}
function resizeGame() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.max(rect.width / 1650, Math.min(rect.width / 545, rect.height / 515));
  view.w = rect.width / scale; view.h = rect.height / scale;
  const width = Math.round(rect.width * view.dpr), height = Math.round(rect.height * view.dpr);
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; cameraSnap = true; }
}
function camera(dt) {
  const p = run.player;
  const x = clamp(p.x - view.w * .29, 0, Math.max(0,run.level.width - view.w));
  const y = Math.min(401 - view.h * .67, p.y - view.h * .42);
  const weight = cameraSnap ? 1 : 1 - Math.exp(-7 * dt);
  view.x += (x - view.x) * weight; view.y += (y - view.y) * weight;
  cameraSnap = false;
}
function startRun(chapter, fromSave = null) {
  hidePanel();
  run = createRun(chapter,fromSave);
  attemptId = crypto.getRandomValues(new Uint32Array(4)).join('-');
  mode = 'play'; document.body.classList.add('playing');
  home.hidden = true; game.hidden = false;
  pendingEvents.length = 0; accumulator = 0; lastFrame = 0; saveAt = 0; hudAt = 0; resultDelay = 0; worldTime = run.elapsed;
  cameraSnap = true; resizeGame(); camera(0);
  $('#hud-chapter-no').textContent = 'CHAPTER ' + pad(chapter+1);
  $('#hud-chapter').textContent = chapters[chapter].name;
  $('#scene-note').classList.remove('show'); $('#combo').classList.remove('show');
  announce(fromSave && run.checkpointIndex ? '从第 ' + run.checkpointIndex + ' 面检查旗出发' : '第' + ordinal[chapter] + '章 · ' + chapters[chapter].name, 2.1);
  updateHUD(); persistRun(true);
  audio.setScene('play',chapter);
  if (run.status !== 'playing') finishRun();
}
function returnHome() {
  if (run?.status === 'playing') persistRun();
  hidePanel(); mode = 'home'; run = null; home.hidden = false; game.hidden = true; document.body.classList.remove('playing');
  audio.setScene(document.hidden ? 'silent' : 'home'); refreshHome(); window.scrollTo(0,0);
}
function resultAchievements() {
  const list = ['抵达星旗'];
  if (run.deaths === 0) list.push('一气呵成');
  if (run.starCount === run.totalStars) list.push('满天星光');
  else if (run.starCount >= Math.ceil(run.totalStars / 2)) list.push('追星旅人');
  if (run.maxCombo >= 4) list.push('连星高手');
  if (run.stomps >= 2) list.push('墨团克星');
  if (run.dodges > 0) list.push('纸间闪避');
  return list;
}
function finishRun() {
  mode = 'result'; releaseInput();
  const won = run.status === 'won';
  changeSave(latest => {
    if (latest.owner === attemptId) {
      latest.resume = null;
      latest.last = won ? Math.min(run.chapter + 1,chapters.length - 1) : run.chapter;
    }
    if (won) {
      const best = latest.records[run.chapter];
      latest.records[run.chapter] = { score:Math.max(best?.score ?? 0,run.score),
        stars:Math.max(best?.stars ?? 0,run.starCount), time:Math.min(best?.time ?? Infinity,run.elapsed) };
    }
  });
  audio.setScene('result',run.chapter);
  resultDelay = won ? .65 : .12;
}
function showResult() {
  const won = run.status === 'won', lastChapter = run.chapter === chapters.length-1;
  const stats = [['最终得分',String(run.score)],['收集星星',run.starCount + ' / ' + run.totalStars],['本关用时',seconds(run.elapsed)]];
  const actions = won && !lastChapter ? actionButton('next','下一章','flag','primary') + actionButton('restart','重玩本关','restart') :
    actionButton('restart',won ? '再玩一次':'重新开始','restart','primary') + actionButton('home','返回首页','home');
  showPanel('result',heading(won ? 'CHAPTER COMPLETE':'TIME IS UP',won ? (lastChapter ? '星夜抵达！':'顺利通关！'):'时间到了') +
    '<span class="result-seal">' + icon(won ? 'trophy':'clock') + '</span><p class="dialog-text">第' + ordinal[run.chapter] + '章 · ' + chapters[run.chapter].name + '</p>' +
    '<div class="result-grid">' + stats.map(([k,v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('') + '</div>' +
    (won ? '<div class="achievements" aria-label="本次成就">' + resultAchievements().map(a => '<span class="achievement">' + a + '</span>').join('') + '</div>' :
      '<p class="dialog-text">重新出发会恢复本关倒计时，已经完成的章节记录会保留。</p>') +
    '<div class="dialog-actions">' + actions + '</div><div class="dialog-subactions"><button class="textbtn" data-act="levels">选择关卡</button>' +
    (won && !lastChapter ? '<button class="textbtn" data-act="home">返回首页</button>':'') + '</div>',false);
}
function updateHUD() {
  const pct = clamp(Math.round((run.player.x - run.checks[0].x) / (run.level.finishX - run.checks[0].x) * 100),0,100);
  $('#route-fill').style.width = pct + '%'; $('#route-pct').textContent = pct + '%';
  $('#hud-stars').textContent = run.starCount + '/' + run.totalStars;
  $('#hud-score').textContent = run.score;
  $('#hud-time').textContent = seconds(Math.ceil(run.remaining));
  $('#timer').classList.toggle('danger',run.remaining <= 20);
  $('#hud-ammo').textContent = '×' + run.ammo + (run.fireCooldown > 0 ? ' · 冷却':'');
  $('#hud-dash').textContent = run.dashCooldown > 0 ? run.dashCooldown.toFixed(1) + 's' : '就绪';
  if (document.documentElement.classList.contains('touch-ui')) {
    $('#touch-ammo').textContent = run.ammo;
    $('#touch-dash').textContent = run.dashCooldown > 0 ? Math.ceil(run.dashCooldown*10)/10 + 's' : '冲刺';
    touchButtons.get('fire').setAttribute('aria-disabled',String(!run.ammo || run.fireCooldown > 0));
    touchButtons.get('dash').setAttribute('aria-disabled',String(run.dashCooldown > 0));
    touchButtons.get('glide').classList.toggle('deployed',run.player.gliding);
  }
  $('#wing-fill').style.width = run.glideEnergy*100 + '%';
  $('#active-effect').textContent = [run.shield ? '护盾':'',run.magnet > 0 ? '磁铁 ' + Math.ceil(run.magnet) + 's':'',run.rainbow > 0 ? '彩虹 ' + Math.ceil(run.rainbow) + 's':''].filter(Boolean).join(' · ');
  const combo = $('#combo'); combo.classList.toggle('show',run.combo > 1); if (run.combo > 1) combo.textContent = '连星 ×' + run.combo;
}
function handleEvent(e) {
  audio.play(e.type,e.value);
  if (e.type === 'check') { persistRun(); announce('检查旗已保存'); }
  if (e.type === 'respawn') { cameraSnap = true; announce('回到最近的旗帜',1.2); }
  if (e.type === 'item') announce(powerNames[e.value] || '获得道具',1.15);
  if (e.type === 'key') announce('金钥匙 +300 · 烟花补给',1.3);
  if (e.type === 'dodge') announce('成功闪避 +100',1);
}
function frame(ms) {
  const dt = lastFrame ? clamp((ms-lastFrame)/1000,0,.1) : 0; lastFrame = ms;
  if (mode === 'play') {
    accumulator += dt;
    while (accumulator + 1e-9 >= fixedStep && run.status === 'playing') {
      step(run,sampleInput(),fixedStep); accumulator -= fixedStep;
      for (const e of run.events) { handleEvent(e); pendingEvents.push(e); }
      run.events.length = 0;
    }
    worldTime += dt; camera(dt);
    painter.draw(run,view,worldTime,pendingEvents); pendingEvents.length = 0;
    saveAt += dt; hudAt += dt;
    if (hudAt >= .06 || run.status !== 'playing') { updateHUD(); hudAt = 0; }
    if (saveAt >= 4) { persistRun(); saveAt = 0; }
    if (worldTime >= noteUntil) $('#scene-note').classList.remove('show');
    if (run.status !== 'playing') finishRun();
  } else if (mode === 'result' && resultDelay > 0) {
    worldTime += dt; painter.draw(run,view,worldTime); resultDelay -= dt;
    if (resultDelay <= 0) showResult();
  } else if (mode === 'paused' && cameraSnap) { camera(0); painter.draw(run,view,worldTime); }
  requestAnimationFrame(frame);
}
function fullscreenAvailable() { return document.fullscreenEnabled || document.webkitFullscreenEnabled; }
function toggleFullscreen() {
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{});
  else (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)?.call(document.documentElement)?.catch?.(()=>{});
}
function updateFullscreen() {
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  for (const btn of document.querySelectorAll('.fullscreen')) {
    btn.hidden = !fullscreenAvailable(); btn.innerHTML = icon(on?'shrink':'expand'); btn.setAttribute('aria-label',on?'退出全屏':'全屏'); btn.title = btn.getAttribute('aria-label');
  }
}
document.addEventListener('click',e => {
  const btn = e.target.closest('button');
  if (!btn || btn.disabled) return;
  if (btn.dataset.chapter !== undefined) { startRun(Number(btn.dataset.chapter)); return; }
  if (btn.dataset.help) { showHelp(btn.dataset.help); return; }
  if (btn.dataset.mix) {
    const key = btn.dataset.mix; toggleMix(key); showHelp(helpTab);
    if (key === 'sfx' && save.mix.sfx) audio.play('star',1);
    return;
  }
  switch (btn.dataset.act) {
    case 'start': startRun(0); break;
    case 'continue': if (save.last !== null) startRun(save.resume?.chapter ?? save.last,save.resume); break;
    case 'pause': if (mode === 'play') showPause(); break;
    case 'resume': resumePlay(); break;
    case 'restart': startRun(run.chapter); break;
    case 'next': startRun(Math.min(run.chapter+1,chapters.length-1)); break;
    case 'home': returnHome(); break;
    case 'help': if (panel === 'pause') panelParent='pause'; showHelp(); break;
    case 'levels': if (panel === 'result') panelParent='result'; showLevels(); break;
    case 'close': closePanel(); break;
    case 'mute': toggleMix('muted'); break;
    case 'fullscreen': toggleFullscreen(); break;
  }
});
dialog.addEventListener('cancel',e => {
  e.preventDefault();
  closePanel();
});
dialog.addEventListener('click',e => {
  if (e.target === dialog && panel !== 'pause' && panel !== 'result') {
    closePanel();
  }
});
window.addEventListener('keydown',e => {
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (dialog.open) return;
  if (mode === 'home' && e.code === 'Enter' && !e.repeat && !e.target.closest('button')) {
    e.preventDefault();startRun(0);return;
  }
  if (mode !== 'play') return;
  if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) showPause(); return; }
  const action = codes[e.code];
  if (!action) return;
  e.preventDefault();
  if (!e.repeat && !keys.has(e.code) && !active(action)) edges.add(action);
  keys.add(e.code);
});
window.addEventListener('keyup',e => { if (codes[e.code]) { if (mode === 'play') e.preventDefault(); keys.delete(e.code); } });
function steerAt(x) {
  const rect = directions.getBoundingClientRect();
  const offset = x - rect.left - rect.width/2;
  if (Math.abs(offset) < rect.width*.075) return null;
  return offset < 0 ? 'left' : 'right';
}
function setTouch(id,action) {
  const old = pointers.get(id);
  if (old === action) return;
  if (action && !active(action)) edges.add(action);
  if (action === undefined) pointers.delete(id);
  else pointers.set(id,action);
  if (old && !touchHeld(old)) touchButtons.get(old).classList.remove('pressed');
  if (action) touchButtons.get(action).classList.add('pressed');
}
touchDeck.addEventListener('pointerdown',e => {
  const onPad = directions.contains(e.target);
  const button = e.target.closest('[data-control]');
  if (mode !== 'play' || (!onPad && !button) || e.button !== 0) return;
  e.preventDefault();
  (button || directions).setPointerCapture(e.pointerId);
  setTouch(e.pointerId,onPad ? steerAt(e.clientX) : button.dataset.control);
});
touchDeck.addEventListener('pointermove',e => {
  if (pointers.has(e.pointerId) && directions.contains(e.target)) setTouch(e.pointerId,steerAt(e.clientX));
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  touchDeck.addEventListener(event,e => setTouch(e.pointerId,undefined));
}
touchDeck.addEventListener('contextmenu',e=>e.preventDefault());
matchMedia('(orientation: landscape)').addEventListener('change',releaseInput);
function updateControlLayout() {
  const touch = hasTouch || touchLayout.matches;
  if (document.documentElement.classList.contains('touch-ui') === touch) return;
  document.documentElement.classList.toggle('touch-ui',touch);
  releaseInput();
  if (panel === 'help' && helpTab === 'controls') showHelp();
}
touchLayout.addEventListener('change',updateControlLayout);
function unlock() { void audio.unlock(); }
window.addEventListener('pointerdown',e=>{
  if (e.pointerType === 'touch' && !hasTouch) { hasTouch = true; updateControlLayout(); }
  unlock();
},{capture:true});
window.addEventListener('click',unlock,{capture:true});
window.addEventListener('keydown',unlock,{capture:true});
window.addEventListener('blur',()=>{ releaseInput(); if (mode === 'play') showPause(); });
document.addEventListener('visibilitychange',()=> {
  if (document.hidden) { if (mode === 'play') showPause(); audio.setScene('silent'); }
  else if (mode === 'home') audio.setScene('home');
  else if (mode === 'result') audio.setScene(run?.status === 'won' ? 'result':'paused',run?.chapter);
});
window.addEventListener('pagehide',()=>persistRun());
window.addEventListener('storage',e=>{
  if (e.key !== saveKey) return;
  Object.assign(save,readSave());
  updateSound();
  if (mode === 'home') refreshHome();
  if (panel === 'help' && helpTab === 'sound') showHelp('sound');
});
window.addEventListener('resize',resizeGame);
new ResizeObserver(resizeGame).observe(canvas.parentElement);
document.addEventListener('fullscreenchange',updateFullscreen);
document.addEventListener('webkitfullscreenchange',updateFullscreen);
updateControlLayout(); fillIcons(); updateFullscreen(); updateSound(); refreshHome(); audio.setScene('home');
requestAnimationFrame(frame);
