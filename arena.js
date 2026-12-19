import { ACTIONS, APPROACH, HIT_WINDOW } from './chart.js';
import { BEAT } from './music.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const between = (from, to, phase) => from + (to - from) * phase;
const fraction = value => value - Math.floor(value);
const paths = ACTIONS.map(action => new Path2D(action.icon));
const blood = ['#871731', '#b91d3d', '#fb3651', '#ff5268', '#67142d'];

function randomSource(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function polygon(ctx, color, ...points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let index = 2; index < points.length; index += 2) {
    ctx.lineTo(points[index], points[index + 1]);
  }
  ctx.closePath();
  ctx.fill();
}

function line(ctx, color, width, ...points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let index = 2; index < points.length; index += 2) {
    ctx.lineTo(points[index], points[index + 1]);
  }
  ctx.stroke();
}

function box(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

function ellipse(ctx, color, x, y, rx, ry) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hat(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  polygon(ctx, '#221418', -39, 3, -13, -16, 5, -24, 38, 0, 37, 5, 14, 11, -21, 10);
  polygon(ctx, '#c69759', -38, 3, -11, -16, 4, -24, 37, 0, 13, 6, -21, 6);
  polygon(ctx, '#f8d48a', -35, 2, -10, -16, 4, -24, 2, -16, -18, 3);
  polygon(ctx, '#8a513d', 4, -24, 37, 0, 13, 6);
  for (let i = -29; i < 36; i += 5) line(ctx, '#553738a0', 1, 4, -20, i, 3);
  line(ctx, '#ffe4a280', 1.5, -30, 0, -16, 3, 11, 3, 34, 0);
  ctx.restore();
}

function ninja(ctx, x, y, scale, time, action, phase, side) {
  const running = Math.sin(time * 23);
  const attack = Math.sin(clamp(phase, 0, 1) * Math.PI);
  const kicked = action === 2 ? attack * 29 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.scale(1 - side * .31, 1);
  ellipse(ctx, '#110c13a8', 0, 0, 32, 7);
  ctx.translate(0, -Math.abs(running) * 2);
  ctx.rotate(side * -.17 + (action === 1 ? attack * .24 : 0));
  polygon(ctx, '#17131e', -19, -36, 1, -24, -9 - running * 8, 1, -23 - running * 8, 2, -22, -9);
  polygon(ctx, '#241a27', 1, -34, 19, -35, 17 + running * 10 + kicked, -6 - kicked, 27 + running * 9 + kicked, -1 - kicked, 13 + kicked, 2 - kicked);
  line(ctx, '#624048', 3, -22, -6, -12, -6);
  line(ctx, '#624048', 3, 14 + kicked, -5 - kicked, 23 + kicked, -6 - kicked);
  polygon(ctx, '#140f19', -16, -83, 12, -83, 31, -66, 24, -34, 8, -24, -13, -28, -26, -38, -31, -66);
  polygon(ctx, '#302333', -17, -80, 9, -80, 18, -62, 12, -33, -10, -30, -20, -44, -23, -67);
  polygon(ctx, '#4d3441', -17, -78, -8, -79, -16, -56, -22, -47, -25, -62);
  polygon(ctx, '#8e2239', -22, -40, 13, -41, 22, -45, 22, -38, 2, -33, -22, -34);
  line(ctx, '#18111d', 13, -24, -68, -35 - attack * 10, -44, -27, -34);
  line(ctx, '#372935', 13, 25, -66, 33 + attack * 16, -49 - attack * 14, 38 + attack * 12, -43 - attack * 8);
  const blade = action === 1 ? attack * 78 : 0;
  line(ctx, '#111017', 6, 32, -45, 47, -33, 72 - blade, 1 - blade);
  line(ctx, '#e6c6b3', 2, 45, -32, 73 - blade, 0 - blade);
  line(ctx, '#e06058', 2, 34, -42, 44, -31);
  const flap = Math.sin(time * 9) * 9;
  polygon(ctx, '#9e213b', -13, -83, 12, -79, 45, -78 + flap, 65, -92 + flap, 61, -78 + flap, 72, -79 + flap, 42, -68 + flap, 11, -73, -13, -76);
  line(ctx, '#fd635a90', 2, 11, -77, 42, -76 + flap, 64, -91 + flap);
  box(ctx, '#150f1a', -14, -103, 27, 21);
  if (side > .46) {
    polygon(ctx, '#342534', 4, -101, 19, -92, 12, -84, 5, -85);
    box(ctx, '#e8ab85', 9, -94, 6, 2);
  }
  if (action !== 3 || phase > .85 || phase === 0) hat(ctx, 0, -100, 1);
  ctx.restore();
}

function enemy(ctx, x, y, scale, action, time) {
  const color = ACTIONS[action].color;
  const stride = Math.sin(time * 22 + action * 2) * 8;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ellipse(ctx, '#140e18ae', 0, 0, 28, 6);
  line(ctx, '#201824', 12, -8, -31, -10 + stride, -11, -18 + stride, 1);
  line(ctx, '#352530', 12, 8, -31, 12 - stride, -13, 19 - stride, 1);
  polygon(ctx, '#1d1620', -25, -66, -13, -77, 16, -76, 25, -62, 19, -25, 4, -20, -19, -26);
  polygon(ctx, '#624153', -22, -63, -13, -74, 3, -73, 16, -45, 6, -27, -15, -29);
  polygon(ctx, '#342534', 4, -73, 16, -73, 23, -61, 17, -27, 5, -23, 12, -45);
  line(ctx, color, 3, -17, -43, 16, -42);
  box(ctx, '#4a303e', -13, -94, 24, 20);
  box(ctx, '#2b202c', -14, -86, 27, 10);
  box(ctx, color, -10, -87, 7, 2);
  box(ctx, color, 4, -87, 7, 2);

  switch (action) {
    case 0:
    case 4: {
      const direction = action === 0 ? -1 : 1;
      const arm = direction * 27;
      polygon(ctx, '#201620', arm - 12, -79, arm + 12, -79, arm + 15, -58, arm, -43, arm - 15, -58);
      line(ctx, color, 2.5, arm - 12, -79, arm + 12, -79, arm + 15, -58, arm, -43, arm - 15, -58, arm - 12, -79);
      line(ctx, color, 2, arm + direction * 8, -63, arm, -71, arm - direction * 7, -63);
      break;
    }
    case 1:
      line(ctx, '#24131d', 7, 16, -51, 42, -93);
      line(ctx, color, 3, 18, -56, 42, -93);
      line(ctx, '#ffe1c9', 1, 23, -64, 42, -93);
      box(ctx, color, -15, -95, 29, 4);
      break;
    case 2:
      polygon(ctx, '#4c303d', 6, -36, 20, -55, 42, -52, 40, -41, 23, -41, 14, -25);
      line(ctx, color, 4, 17, -51, 38, -49, 40, -43);
      polygon(ctx, color, -13, -90, -8, -101, 2, -93, 10, -97, 13, -88);
      break;
    case 3:
      hat(ctx, -1, -93, .69);
      line(ctx, color, 3, -25, -55, -34, -49, -30, -42);
      line(ctx, color, 3, 21, -54, 35, -48, 30, -41);
      break;
  }
  ctx.restore();
}

export class Arena {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const random = randomSource(198);
    this.texture = Array.from({ length: 270 }, () => [random(), random(), random(), random()]);
    this.particles = [];
    this.stains = [];
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    this.h = 416;
    this.w = Math.round(this.h * clientWidth / clientHeight);
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.horizon = 125;
    this.hit = 315;
    this.laneGap = Math.min(this.w * .154, 125);
  }

  point(action, depth) {
    return {
      x: this.w / 2 + (action - 2) * this.laneGap * between(.11, 1, depth),
      y: between(this.horizon, this.hit, depth),
    };
  }

  clear() {
    this.particles = [];
    this.stains = [];
  }

  impact(action, time) {
    const shield = action === 0 || action === 4;
    const { x, y } = this.point(action, 1);
    const colors = shield ? [ACTIONS[action].color, '#fff1be', '#dd955f'] : blood;
    const count = this.reducedMotion ? 16 : shield ? 32 : 76;
    for (let i = 0; i < count; i++) {
      const chunk = !shield && i < 8;
      this.particles.push({
        x, y: y - 25 - Math.random() * 37, time,
        life: (chunk ? .60 : .32) + Math.random() * .49,
        vx: (Math.random() - .5) * (chunk ? 300 : 500),
        vy: -36 - Math.random() * (chunk ? 185 : 143),
        size: chunk ? 7 + Math.random() * 9 : 1 + Math.random() * 5,
        color: colors[i % colors.length], chunk,
      });
    }
    if (!shield) {
      this.stains.push({ action, time });
      if (this.stains.length > 10) this.stains.shift();
    }
  }

  landscape(time, room, passage) {
    const { ctx, w, h, horizon } = this;
    const center = w / 2 + w * .12 * passage;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon + 35);
    sky.addColorStop(0, '#1a101b');
    sky.addColorStop(.55, ['#471e2c', '#522326', '#5a202d'][room]);
    sky.addColorStop(1, '#ae403e');
    box(ctx, sky, 0, 0, w, h);
    const sun = ctx.createRadialGradient(center, 75, 13, center, 75, 125);
    sun.addColorStop(0, '#ea55538c');
    sun.addColorStop(1, '#bd3b4000');
    box(ctx, sun, 0, 0, w, 185);
    ellipse(ctx, ['#c04146', '#d26343', '#e14d4d'][room], center, 76, 53, 53);
    for (let i = 0; i < 11; i++) {
      const y = 33 + i * 8;
      const half = Math.sqrt(Math.max(0, 53 ** 2 - (76 - y) ** 2));
      box(ctx, '#42192a50', center - half, y, half * 2, i % 3 + 1);
    }

    for (let layer = 0; layer < 2; layer++) {
      const mountains = [0, horizon + 8 - layer * 9];
      for (let i = 0; i <= 30; i++) {
        const height = this.texture[i + layer * 43][1] * (layer ? 24 : 44);
        mountains.push(w * i / 30, horizon + 1 - height);
      }
      polygon(ctx, layer ? '#32202d' : '#53263a', ...mountains, w, horizon + 13, 0, horizon + 13);
    }
    polygon(ctx, '#201722', center - 27, horizon, center - 67, h, 0, h, 0, horizon - 45, center - 58, horizon - 18);
    polygon(ctx, '#201722', center + 27, horizon, center + 67, h, w, h, w, horizon - 51, center + 58, horizon - 18);
    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#65313b');
    floor.addColorStop(.4, '#36232e');
    floor.addColorStop(1, '#241a25');
    polygon(ctx, floor, center - 21, horizon, center + 21, horizon, w, h, 0, h);

    for (let i = -5; i <= 5; i++) {
      line(ctx, '#79424b59', i % 5 === 0 ? 2 : 1, center + i * 4, horizon, center + i * w / 9, h);
    }
    const distance = this.reducedMotion ? 0 : time * (.75 + room * .13) + passage * 3;
    for (let i = 0; i < 18; i++) {
      const depth = fraction(i / 18 + distance * .21) ** 2;
      const y = between(horizon, h, depth);
      const half = (y - horizon) * w / (h - horizon) * .5 + 13;
      line(ctx, '#b1605a36', between(.3, 1.8, depth), center - half, y, center + half, y);
    }
    for (const [a, b, c, d] of this.texture) {
      const depth = fraction(b + distance * .21) ** 2;
      const x = center + (a - .5) * (w * depth + 42);
      const y = between(horizon, h, depth);
      box(ctx, c > .7 ? '#b7655847' : '#100d1755', x, y, 2 + d * depth * 32, 1 + depth);
    }

    const arches = Array.from({ length: 6 }, (_, index) => fraction(index / 6 + distance * .11)).sort((a, b) => a - b);
    for (const item of arches) this.gate(item ** 2, room, center);

    const edge = ctx.createRadialGradient(center, h * .49, h * .19, center, h * .47, w * .67);
    edge.addColorStop(0, '#120b1400');
    edge.addColorStop(1, '#080711bc');
    box(ctx, edge, 0, 0, w, h);
  }

  gate(depth, room, center) {
    const { ctx, w, h, horizon } = this;
    const half = between(14, w * .62, depth);
    const y = between(horizon, h + 18, depth);
    const top = horizon - between(9, 250, depth);
    const post = between(2, 30, depth);
    const color = room === 2 ? '#763039' : '#512835';
    for (const side of [-1, 1]) {
      const x = center + half * side;
      box(ctx, '#1f1220', x - post, top, post * 1.35, y - top);
      box(ctx, color, x - post * .76, top, post * .59, y - top);
      box(ctx, '#a747456b', x - post * .65, top, post * .11, y - top);
      box(ctx, '#231622', x - post * 1.2, y - post * .27, post * 1.55, post * .31);
      const lanternY = between(top, y, .43);
      const light = ctx.createRadialGradient(x, lanternY, 1, x, lanternY, post * 2.8);
      light.addColorStop(0, '#ff715f73');
      light.addColorStop(1, '#ff312500');
      box(ctx, light, x - post * 3, lanternY - post * 3, post * 6, post * 6);
      box(ctx, '#e66c58', x - post * .48, lanternY - post * .53, post * .64, post);
      box(ctx, '#fac38a', x - post * .34, lanternY - post * .38, post * .36, post * .69);
      box(ctx, '#21121a', x - post * .54, lanternY - post * .63, post * .76, post * .21);
    }
    polygon(ctx, '#201420', center - half - post * 2, top - post * 1.3,
      center - half * .65, top - post * .55, center + half * .65, top - post * .55,
      center + half + post * 2, top - post * 1.3, center + half + post * 1.7, top + post * .47,
      center - half - post * 1.7, top + post * .47);
    box(ctx, color, center - half - post, top + post * 1.4, half * 2 + post * 2, post * .53);
    box(ctx, '#2c1a28', center - post * .5, top + post * .1, post, post * 1.55);
  }

  lineOfCombat(time, chart) {
    const { ctx, hit } = this;
    const left = this.point(0, 1).x;
    const right = this.point(4, 1).x;
    const pulse = (1 - fraction(time / BEAT)) ** 4;
    line(ctx, '#fbbab94a', 2 + pulse * 2, left - 22, hit, right + 22, hit);
    for (let i = 0; i < ACTIONS.length; i++) {
      const { x } = this.point(i, 1);
      const { color, key } = ACTIONS[i];
      const ready = chart.some(note => !note.resolved && note.action === i && Math.abs(time - note.time) <= HIT_WINDOW);
      box(ctx, ready ? color : color + '88', x - 15, hit - 2, 30, 4);
      box(ctx, '#1a141dd9', x - 10, hit + 5, 20, 17);
      ctx.fillStyle = ready ? '#fff1dc' : color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(key, x, hit + 18);
    }
  }

  mark(action, x, y, scale, ready) {
    const { ctx } = this;
    const color = ACTIONS[action].color;
    ctx.save();
    ctx.translate(x, y);
    const size = between(5.5, 12, clamp(scale, 0, 1));
    polygon(ctx, ready ? color : '#1c1521', 0, -size, size, 0, 0, size, -size, 0);
    line(ctx, color, 1.5, 0, -size, size, 0, 0, size, -size, 0, 0, -size);
    ctx.scale(size / 16, size / 16);
    ctx.translate(-12, -12);
    ctx.strokeStyle = ready ? '#221620' : color;
    ctx.lineWidth = 2;
    ctx.stroke(paths[action]);
    ctx.restore();
  }

  effects(time) {
    const { ctx } = this;
    this.particles = this.particles.filter(particle => time - particle.time < particle.life);
    for (const particle of this.particles) {
      const age = Math.max(0, time - particle.time);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (particle.life - age) * 3.2);
      ctx.translate(particle.x + age * particle.vx, particle.y + age * particle.vy + age ** 2 * 320);
      ctx.rotate(age * Math.sign(particle.vx) * 12);
      if (particle.chunk) {
        box(ctx, '#261723', -particle.size / 2, -particle.size, particle.size, particle.size * 1.6);
        box(ctx, particle.color, -particle.size / 2, particle.size * .35, particle.size, particle.size * .35);
      } else {
        box(ctx, particle.color, 0, 0, particle.size, particle.size * .65);
      }
      ctx.restore();
    }
  }

  render({ time, room, chart, passage = 0, motion }) {
    const { ctx, w, h } = this;
    const phase = motion ? clamp((time - motion.time) / .38, 0, 1) : 1;
    const engaged = motion && phase < 1;
    const shake = engaged && motion.quality === 'perfect' && !this.reducedMotion ? Math.sin(phase * 52) * (1 - phase) * 3 : 0;
    this.landscape(time, room, passage);
    ctx.save();
    ctx.translate(shake, 0);

    for (const stain of this.stains) {
      const age = time - stain.time;
      if (age > 3) continue;
      const point = this.point(stain.action, 1 + age * .35);
      ctx.globalAlpha = clamp((3 - age) * .5, 0, .74);
      ellipse(ctx, '#9f1d37', point.x, point.y + 7, 22 + age * 10, 4 + age * 3);
      ellipse(ctx, '#d33749', point.x - 12, point.y + 3, 12 + age * 7, 2 + age);
      ctx.globalAlpha = 1;
    }

    const runningIn = passage > 0;
    const marks = [];
    if (!runningIn) {
      for (let index = chart.length - 1; index >= 0; index--) {
        const note = chart[index];
        const delta = note.time - time;
        if (note.resolved || delta > APPROACH || delta < -HIT_WINDOW) continue;
        const depth = (1 - delta / APPROACH) ** 1.65;
        const { x, y } = this.point(note.action, depth);
        const scale = between(.16, .91, depth);
        enemy(ctx, x, y - 5, scale, note.action, time);
        marks.push({ action: note.action, x, y, scale, ready: Math.abs(delta) <= HIT_WINDOW });
      }
    }

    let x = w / 2;
    let y = h - 24;
    if (runningIn) {
      x -= w * .62 * passage;
      y -= 45 * passage;
      if (passage > .5) polygon(ctx, '#211720', 0, h * .77, w * .58, h * .77, w * .66, h, 0, h);
    }
    if (engaged) {
      const strength = Math.sin(phase * Math.PI);
      const point = this.point(motion.action, 1);
      const lunge = motion.quality === 'miss' ? .19 : .67;
      x = between(x, point.x, strength * lunge);
      y -= 43 * strength;
      if (motion.action === 1 && motion.quality !== 'miss') {
        polygon(ctx, '#ff6a695e', x - 89, y - 129, x - 30, y - 144, x + 63, y - 91, x + 106, y - 63, x + 30, y - 89);
        line(ctx, '#ffe4c5', 2 + 3 * strength, x - 83, y - 128, x - 29, y - 140, x + 64, y - 89);
      }
      if (motion.action === 3) hat(ctx, between(x, point.x, strength), y - 87 - strength * 30, .71);
      if (motion.action === 0 || motion.action === 4) {
        const direction = motion.action === 0 ? -1 : 1;
        line(ctx, ACTIONS[motion.action].color, 4 * strength, x + direction * 14, y - 104,
          x + direction * 48, y - 90, x + direction * 57, y - 58, x + direction * 27, y - 34);
      }
    }
    ninja(ctx, x, y, runningIn ? between(.90, .77, passage) : .90, time, engaged ? motion.action : -1, phase, passage);
    if (!runningIn) this.lineOfCombat(time, chart);
    for (const mark of marks) this.mark(mark.action, mark.x, mark.y, mark.scale, mark.ready);
    this.effects(time);
    ctx.restore();
    if (engaged && motion.quality === 'miss' && !this.reducedMotion) {
      const border = ctx.createRadialGradient(w / 2, h / 2, h * .28, w / 2, h / 2, w * .61);
      border.addColorStop(0, '#fa244500');
      border.addColorStop(1, '#fa2445' + Math.round((1 - phase) * 146).toString(16).padStart(2, '0'));
      box(ctx, border, 0, 0, w, h);
    }
  }
}
