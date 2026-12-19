import { ACTIONS, ROOMS, DURATION, HIT_WINDOW, PERFECT_WINDOW, makeChart, targetAt } from './chart.js';
import { Arena } from './arena.js';
import { BEAT, Sound } from './music.js';

const byId = id => document.getElementById(id);
const viewport = byId('viewport');
const startButton = byId('start');
const pauseButton = byId('pause');
const continueButton = byId('continue');
const soundButton = byId('sound');
const arena = new Arena(byId('scene'));
const sound = new Sound(DURATION);
const maxHealth = 5;

function readBest() {
  try {
    return Number(localStorage.getItem('bagrianyi-takt.best')) || 0;
  } catch {
    return 0;
  }
}

const controls = ACTIONS.map((action, index) => {
  const button = document.createElement('button');
  button.className = 'action';
  button.type = 'button';
  button.style.setProperty('--action', action.color);
  button.innerHTML = `<kbd>${action.key}</kbd><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${action.icon}"/></svg><b>${action.name}</b>`;
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || state !== 'playing') return;
    event.preventDefault();
    strike(index);
  });
  button.addEventListener('click', event => {
    if (event.detail === 0) strike(index);
  });
  byId('controls').append(button);
  return button;
});

let state = 'menu';
let chart = [];
let room = 0;
let score = 0;
let combo = 0;
let longest = 0;
let hits = 0;
let health = maxHealth;
let best = readBest();
let motion = null;
let feedback = { text: '', until: 0 };
let origin = 0;
let pausedAt = 0;
const clock = () => performance.now() / 1000;
const elapsed = () => clock() - origin;
const entranceAt = time => Math.max(0, 1 - (time - ROOMS[room].start * BEAT) / (BEAT * 1.3));

function setState(next) {
  state = next;
  viewport.dataset.state = next;
  byId('overlay').hidden = next !== 'paused' && next !== 'results';
  pauseButton.disabled = next !== 'playing' && next !== 'paused';
  pauseButton.setAttribute('aria-label', next === 'paused' ? 'Продовжити' : 'Пауза');
}

function updateHud() {
  byId('score').textContent = String(score).padStart(6, '0');
  byId('combo').textContent = '×' + String(combo).padStart(2, '0');
  const hearts = byId('hearts');
  hearts.innerHTML = '♥'.repeat(health) + '<span class="lost">' + '♥'.repeat(maxHealth - health) + '</span>';
  hearts.setAttribute('aria-label', `${health} з ${maxHealth}`);
  byId('stage-label').textContent = `0${room + 1} / ${ROOMS[room].name.toUpperCase()}`;
}

function reset() {
  chart = makeChart();
  room = 0;
  score = combo = longest = hits = 0;
  health = maxHealth;
  motion = null;
  feedback = { text: '', until: 0 };
  byId('announcement').textContent = '';
  byId('progress').style.width = '0%';
  controls.forEach(button => { button.dataset.active = 'false'; });
  arena.clear();
  updateHud();
}

function begin() {
  reset();
  sound.unlock();
  origin = clock();
  setState('playing');
  viewport.tabIndex = -1;
  viewport.focus({ preventScroll: true });
  sound.play(elapsed);
}

function showOverlay(title, details, buttonLabel) {
  byId('overlay-title').textContent = title;
  byId('overlay-details').textContent = details;
  continueButton.textContent = buttonLabel;
  continueButton.focus({ preventScroll: true });
}

function togglePause() {
  if (state === 'playing') {
    pausedAt = elapsed();
    sound.stop();
    setState('paused');
    showOverlay('Пауза', ROOMS[room].name, 'Продовжити');
  } else if (state === 'paused') {
    sound.unlock();
    origin = clock() - pausedAt;
    setState('playing');
    viewport.focus({ preventScroll: true });
    sound.play(elapsed);
  }
}

function finish(won) {
  sound.stop();
  if (score > best) {
    best = score;
    try {
      localStorage.setItem('bagrianyi-takt.best', String(best));
    } catch {
      // The session keeps the record when storage is disabled.
    }
  }
  setState('results');
  byId('announcement').textContent = '';
  showOverlay(
    won ? 'Храм пройдено' : 'Забіг завершено',
    `Рахунок ${score}   ·   Рекорд ${best}\nВлучання ${hits}/${chart.length}   ·   Найдовша серія ×${longest}`,
    'Зіграти ще',
  );
}

function miss(note, time, action = note.action) {
  note.resolved = true;
  combo = 0;
  health--;
  motion = { action, time, quality: 'miss' };
  feedback = { text: 'ПРОМАХ', until: time + .40 };
  sound.cue(action, 'miss');
  updateHud();
  if (health === 0) finish(false);
}

function expireNotes(time) {
  for (const note of chart) {
    if (note.time + HIT_WINDOW >= time || state !== 'playing') break;
    if (!note.resolved) miss(note, time);
  }
}

function strike(action) {
  if (state !== 'playing') return;
  const time = elapsed();
  expireNotes(time);
  if (state !== 'playing' || time < BEAT * 1.3) return;
  const note = targetAt(chart, time);
  if (!note) {
    motion = { action, time, quality: 'empty' };
    return;
  }
  if (note.action !== action) {
    miss(note, time, action);
    return;
  }
  const perfect = Math.abs(note.time - time) <= PERFECT_WINDOW;
  note.resolved = true;
  hits++;
  combo++;
  longest = Math.max(longest, combo);
  score += (perfect ? 125 : 75) + 10 * Math.min(combo - 1, 25);
  motion = { action, time, quality: perfect ? 'perfect' : 'hit' };
  feedback = { text: perfect ? 'ІДЕАЛЬНО' : 'В ТАКТ', until: time + .36 };
  arena.impact(action, time);
  sound.cue(action, motion.quality);
  updateHud();
}

function frame() {
  if (state === 'menu') {
    arena.render({ time: clock(), room: 0, chart: [] });
  } else if (state === 'playing') {
    const time = elapsed();
    expireNotes(time);
    if (state === 'playing') {
      const currentRoom = ROOMS.findLastIndex(item => time >= item.start * BEAT);
      if (currentRoom !== room) {
        room = currentRoom;
        arena.clear();
        updateHud();
      }
      const roomTime = time - ROOMS[room].start * BEAT;
      const message = roomTime < BEAT * 1.65 ? ROOMS[room].name.toUpperCase()
        : time < feedback.until ? feedback.text : '';
      const announcement = byId('announcement');
      if (announcement.textContent !== message) announcement.textContent = message;
      arena.render({ time, room, chart: chart.filter(note => note.room === room), passage: entranceAt(time), motion });
      byId('progress').style.width = `${Math.min(100, time / DURATION * 100)}%`;
      controls.forEach((button, index) => {
        button.dataset.active = String(Boolean(motion?.action === index && time - motion.time < .18));
      });
      if (time >= DURATION) finish(true);
    }
  } else if (state === 'paused') {
    arena.render({ time: pausedAt, room, chart: chart.filter(note => note.room === room), passage: entranceAt(pausedAt), motion });
  }
  requestAnimationFrame(frame);
}

startButton.addEventListener('click', begin);
pauseButton.addEventListener('click', togglePause);
continueButton.addEventListener('click', () => state === 'paused' ? togglePause() : begin());
byId('menu').addEventListener('click', () => {
  reset();
  setState('menu');
  startButton.focus({ preventScroll: true });
});
soundButton.addEventListener('click', () => {
  const enabled = !sound.enabled;
  sound.setEnabled(enabled);
  soundButton.setAttribute('aria-pressed', String(enabled));
  byId('sound-label').textContent = enabled ? 'ЗВУК УВІМК.' : 'ЗВУК ВИМК.';
});

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.code === 'Escape' && (state === 'playing' || state === 'paused')) {
    event.preventDefault();
    togglePause();
    return;
  }
  if (event.code === 'Enter' && state === 'menu' && event.target === document.body) {
    event.preventDefault();
    begin();
    return;
  }
  const action = ACTIONS.findIndex(item => event.code === 'Key' + item.key);
  if (state === 'playing' && action !== -1) {
    event.preventDefault();
    strike(action);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') togglePause();
});

reset();
requestAnimationFrame(frame);
