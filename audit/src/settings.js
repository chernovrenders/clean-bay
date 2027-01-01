// One card for picture and sound: everything takes effect at once and is remembered.
const $ = (id) => document.getElementById(id);
import { VERSION, canUpdate, update, look } from './update.js';
export { VERSION };
export function makeSettings(c) {
  const { S, save, keep, sound, pic } = c;
  document.body.insertAdjacentHTML('beforeend', '<div id="sts"></div>');
  const e = $('sts');
  let back = 'drive',
    fps = null,
    n = 0,
    t0 = 0,
    news = 0,
    busy = 0;
  if (canUpdate())
    look()
      .then((j) => {
        if (+j.v > +VERSION) news = j.v;
      })
      .catch(() => 0);
  // Active driving intervals only. This measures callback spacing, not GPU time.
  let seconds = 0,
    frames = 0,
    slow = 0,
    worst = 0,
    previous = false;
  const resetRun = () => {
    seconds = frames = slow = worst = 0;
    previous = false;
  };
  const measure = (dt, shown) => {
    if (!fps || seconds >= 600) return;
    if (S.mode === 'drive' && !document.hidden) {
      if (previous) {
        seconds += dt;
        if (shown) frames++;
        if (dt > 0.025) slow++;
        worst = Math.max(worst, dt);
      }
      previous = true;
    } else previous = false;
  };
  document.addEventListener('visibilitychange', () => {
    previous = false;
  });
  const V = (save.vol ||= { m: 0.5, s: 1 });
  sound.volume(V.m, V.s);
  const seg = (k, L, on) =>
      `<div class="sg">${L.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${String(on) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`,
    bar = (k, v) =>
      `<input type="range" min="0" max="100" value="${Math.round(v * 100)}" data-r="${k}" style="--k:${Math.round(v * 100)}%" aria-label="${k === 'm' ? 'Music' : 'Sounds'}">`;
  const draw = () => {
    const p = pic.get();
    e.innerHTML = `<div><button class="sx" aria-label="Close">✕</button><h3>Settings</h3><div class="rw"><b>Music</b>${bar('m', V.m)}</div><div class="rw"><b>Sounds</b>${bar('s', V.s)}</div><div class="rw"><b>Picture</b>${seg(
      'q',
      [
        ['auto', 'Auto'],
        [4, 'Fast'],
        [3, 'Low'],
        [2, 'Medium'],
        [1, 'High'],
        [0, 'Best'],
      ],
      p.q,
    )}</div><div class="rw"><b>Motion</b>${seg(
      'f',
      [
        ['auto', 'Auto'],
        [60, '60'],
        [30, '30'],
      ],
      p.f,
    )}</div><div class="rw"><b>Shadows</b>${seg(
      's',
      [
        [1, 'On'],
        [0, 'Off'],
      ],
      p.s,
    )}</div><div class="rw"><b>Show</b><div class="sg">${[
      ['coin', 'Coins'],
      ['lit', 'Litter'],
      ['brk', 'Crates'],
    ]
      .map(([k, t]) => `<button data-k="hide" data-v="${k}" class="${c.hide.get()[k] ? '' : 'on'}">${t}</button>`)
      .join(
        '',
      )}</div></div><div class="lk"><button data-k="n">${fps ? 'Hide fps' : 'Show fps'}</button><button data-k="t">Speed test</button><button data-k="d">Deep test</button></div>${canUpdate() ? `<button class="up${news ? ' new' : ''}" data-k="u">${news ? 'Update to version ' + news : 'Update'}</button>` : ''}<small id="vr">Version ${VERSION}</small></div>`;
  };
  const shut = () => {
    e.classList.remove('on');
    keep();
    if (S.mode === 'ask3') S.mode = back;
    sound.pop();
  };
  e.addEventListener('input', (q) => {
    const k = q.target.dataset.r;
    if (!k) return;
    V[k] = q.target.value / 100;
    q.target.style.setProperty('--k', q.target.value + '%');
    sound.volume(V.m, V.s);
  });
  e.addEventListener('change', (q) => {
    if (q.target.dataset.r === 's') sound.pop(5);
    keep();
  });
  e.addEventListener('click', (q) => {
    if (q.target === e) return shut();
    const b = q.target.closest('button');
    if (!b) return;
    if (b.className === 'sx') return shut();
    const k = b.dataset.k,
      v = b.dataset.v;
    if (k === 'u') {
      sound.pop(4);
      if (busy) return;
      busy = 1;
      update((t) => ($('vr').textContent = t), keep).finally(() => (busy = 0));
      return;
    }
    if (k === 't') {
      shut();
      return c.test();
    }
    if (k === 'd') {
      shut();
      return c.deep();
    }
    if (k === 'hide') {
      c.hide.set(v);
      sound.pop(4);
      draw();
      return;
    }
    if (k === 'n') {
      if (fps) {
        fps.remove();
        fps = null;
      } else {
        fps = document.createElement('div');
        fps.id = 'fps';
        fps.style.whiteSpace = 'nowrap';
        resetRun();
        document.body.append(fps);
        n = 0;
        t0 = performance.now();
      }
    } else pic.set(k, v === 'auto' ? v : +v);
    sound.pop(4);
    draw();
  });
  $('set').onclick = () => {
    if (S.mode !== 'drive' && S.mode !== 'garage') return;
    back = S.mode;
    S.mode = 'ask3';
    S.pg = S.pb = 0;
    draw();
    e.classList.add('on');
    sound.pop();
  };
  return {
    gap(dt) {
      measure(dt, false);
    },
    frame(dt) {
      if (!fps) return;
      measure(dt, true);
      n++;
      const t = performance.now();
      if (t - t0 > 500) {
        const avg = seconds ? (frames / seconds).toFixed(1) : '-';
        const now = Math.round((n * 1000) / (t - t0));
        fps.textContent =
          now +
          ' fps · ' +
          pic.name() +
          ' · ' +
          Math.min(600, Math.floor(seconds)) +
          's · avg ' +
          avg +
          ' · >25ms ' +
          slow +
          ' · max ' +
          Math.round(1000 * worst) +
          'ms';
        n = 0;
        t0 = t;
      }
    },
    draw,
  };
}
