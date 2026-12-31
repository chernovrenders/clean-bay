// Phones always play in landscape: when the screen is held upright the whole page is turned by 90 degrees, together with touches, sizes and media queries.
const HAND = matchMedia('(pointer:coarse)').matches;
export const vp = { w: innerWidth, h: innerHeight, rot: false };
const src = new Map();
let made = '';
// physical side that a logical side lands on: top -> right, left -> top, right -> bottom, bottom -> left
const TO = { top: 'right', left: 'top', right: 'bottom', bottom: 'left' };
function turn(t) {
  let o = '',
    i = 0,
    j;
  while ((j = t.indexOf('@media', i)) >= 0) {
    o += t.slice(i, j);
    const k = t.indexOf('{', j);
    let d = 1,
      e = k + 1;
    while (d && e < t.length) {
      if (t[e] === '{') d++;
      else if (t[e] === '}') d--;
      e++;
    }
    const c = t.slice(j + 6, k),
      m = [...c.matchAll(/(max|min)-(width|height):\s*([\d.]+)px/g)];
    if (m.length) {
      if (
        m.every((q) => {
          const v = q[2] === 'width' ? vp.w : vp.h;
          return q[1] === 'max' ? v <= +q[3] : v >= +q[3];
        })
      )
        o += t.slice(k + 1, e - 1);
    } else o += t.slice(j, e);
    i = e;
  }
  o += t.slice(i);
  return o
    .replace(/([\d.])v([wh])\b/g, (a, n, s) => n + 'v' + (s === 'w' ? 'h' : 'w'))
    .replace(/safe-area-inset-(top|left|right|bottom)/g, (a, s) => 'safe-area-inset-' + TO[s]);
}
export function fit() {
  const W = innerWidth,
    H = innerHeight;
  vp.rot = HAND && H > W;
  vp.w = vp.rot ? H : W;
  vp.h = vp.rot ? W : H;
  const b = document.body,
    key = vp.rot + ':' + vp.w + ':' + vp.h + ':' + document.querySelectorAll('style').length;
  if (key === made) return;
  made = key;
  b.style.cssText = vp.rot
    ? `position:fixed;left:0;top:0;width:${vp.w}px;height:${vp.h}px;transform-origin:0 0;transform:translateX(${W}px) rotate(90deg)`
    : '';
  document.documentElement.classList.toggle('rot', vp.rot);
  for (const s of document.querySelectorAll('style')) {
    if (!src.has(s)) src.set(s, s.textContent);
    const t = vp.rot ? turn(src.get(s)) : src.get(s);
    if (s.textContent !== t) s.textContent = t;
  }
}
const P = MouseEvent.prototype,
  gx = Object.getOwnPropertyDescriptor(P, 'clientX').get,
  gy = Object.getOwnPropertyDescriptor(P, 'clientY').get;
Object.defineProperty(P, 'clientX', {
  configurable: true,
  get() {
    return vp.rot ? gy.call(this) : gx.call(this);
  },
});
Object.defineProperty(P, 'clientY', {
  configurable: true,
  get() {
    return vp.rot ? innerWidth - gx.call(this) : gy.call(this);
  },
});
// a rectangle in the page's own (turned) coordinates
export const rect = (e) => {
  const r = e.getBoundingClientRect();
  return vp.rot
    ? { left: r.top, top: innerWidth - r.right, width: r.height, height: r.width }
    : { left: r.left, top: r.top, width: r.width, height: r.height };
};
addEventListener('resize', fit);
fit();
