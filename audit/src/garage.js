// The garage: a bright workshop with a turntable, hand-drawn stickers and little pictures of every part.
import {
  THREE,
  MAT,
  Build,
  poly,
  ext,
  side,
  box,
  cyl,
  lathe,
  ball,
  cap,
  tube,
  torus,
  loft,
  clamp,
  lerp,
  rnd,
  rr,
} from './kit.js';
export const GX = 700,
  GZ = 0;

// ---------- stickers, all drawn here on a 200x200 canvas
const D = {
  dino: (x) => {
    x.fillStyle = '#4cc04a';
    x.beginPath();
    x.moveTo(30, 150);
    x.quadraticCurveTo(10, 120, 34, 118);
    x.quadraticCurveTo(60, 128, 74, 100);
    x.quadraticCurveTo(88, 78, 108, 78);
    x.lineTo(108, 58);
    x.quadraticCurveTo(108, 28, 142, 28);
    x.quadraticCurveTo(178, 30, 176, 58);
    x.quadraticCurveTo(174, 78, 146, 78);
    x.quadraticCurveTo(156, 110, 142, 138);
    x.lineTo(144, 172);
    x.lineTo(118, 172);
    x.lineTo(114, 152);
    x.lineTo(92, 154);
    x.lineTo(90, 172);
    x.lineTo(64, 172);
    x.lineTo(60, 150);
    x.quadraticCurveTo(44, 158, 30, 150);
    x.fill();
    x.fillStyle = '#ffc21f';
    for (const [a, b] of [
      [100, 52],
      [92, 74],
      [72, 92],
      [52, 112],
    ]) {
      x.beginPath();
      x.moveTo(a + 10, b - 6);
      x.lineTo(a - 14, b - 8);
      x.lineTo(a + 2, b + 14);
      x.fill();
    }
    x.fillStyle = '#b8ec8a';
    x.beginPath();
    x.ellipse(124, 122, 15, 26, 0.1, 0, 7);
    x.fill();
    eye(x, 144, 48, 9);
    x.strokeStyle = '#1d5c22';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(150, 64);
    x.quadraticCurveTo(162, 68, 170, 60);
    x.stroke();
  },
  cat: (x) => {
    x.fillStyle = '#ff9d3a';
    x.beginPath();
    x.moveTo(40, 30);
    x.lineTo(76, 58);
    x.lineTo(124, 58);
    x.lineTo(160, 30);
    x.quadraticCurveTo(178, 90, 164, 120);
    x.quadraticCurveTo(146, 168, 100, 168);
    x.quadraticCurveTo(54, 168, 36, 120);
    x.quadraticCurveTo(22, 90, 40, 30);
    x.fill();
    x.fillStyle = '#ffb9c6';
    for (const s of [1, -1]) {
      x.beginPath();
      x.moveTo(100 + s * 52, 46);
      x.lineTo(100 + s * 34, 62);
      x.lineTo(100 + s * 58, 74);
      x.fill();
    }
    x.fillStyle = '#fff3e0';
    x.beginPath();
    x.ellipse(100, 134, 32, 22, 0, 0, 7);
    x.fill();
    eye(x, 72, 98, 13);
    eye(x, 128, 98, 13);
    x.fillStyle = '#ff6f91';
    x.beginPath();
    x.ellipse(100, 120, 9, 6, 0, 0, 7);
    x.fill();
    x.strokeStyle = '#6b3b1c';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(84, 134);
    x.quadraticCurveTo(92, 144, 100, 130);
    x.quadraticCurveTo(108, 144, 116, 134);
    for (const s of [1, -1])
      for (const y of [118, 130]) {
        x.moveTo(100 + s * 46, y);
        x.lineTo(100 + s * 82, y + (y - 124));
      }
    x.stroke();
  },
  star: (x) => {
    x.fillStyle = '#ffc21f';
    star(x, 100, 104, 84, 40);
    x.fill();
    x.fillStyle = '#ffe17a';
    star(x, 94, 98, 50, 26);
    x.fill();
    eye(x, 80, 100, 9);
    eye(x, 120, 100, 9);
    smile(x, 100, 116, 16);
  },
  heart: (x) => {
    x.fillStyle = '#ff4d7a';
    x.beginPath();
    x.moveTo(100, 172);
    x.bezierCurveTo(10, 110, 14, 34, 62, 34);
    x.bezierCurveTo(86, 34, 100, 54, 100, 66);
    x.bezierCurveTo(100, 54, 114, 34, 138, 34);
    x.bezierCurveTo(186, 34, 190, 110, 100, 172);
    x.fill();
    x.fillStyle = '#ffc4d2';
    x.beginPath();
    x.ellipse(58, 72, 12, 20, 0.6, 0, 7);
    x.fill();
  },
  rainbow: (x) => {
    ['#ff5f6d', '#ff9f43', '#ffd93d', '#4cd07d', '#37a7f0', '#a77be0'].forEach((c, i) => {
      x.strokeStyle = c;
      x.lineWidth = 12;
      x.beginPath();
      x.arc(100, 134, 80 - i * 11.5, Math.PI, 0);
      x.stroke();
    });
    x.fillStyle = '#fff';
    for (const o of [22, 158])
      for (const [a, b, r] of [
        [0, 0, 18],
        [20, 0, 18],
        [10, -14, 17],
      ]) {
        x.beginPath();
        x.arc(o + a, 142 + b, r, 0, 7);
        x.fill();
      }
  },
  flower: (x) => {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.7854;
      x.fillStyle = i % 2 ? '#ff7fb5' : '#ff9fc8';
      x.beginPath();
      x.ellipse(100 + Math.cos(a) * 48, 100 + Math.sin(a) * 48, 34, 22, a, 0, 7);
      x.fill();
    }
    x.fillStyle = '#ffd23d';
    x.beginPath();
    x.arc(100, 100, 32, 0, 7);
    x.fill();
    eye(x, 90, 96, 5);
    eye(x, 110, 96, 5);
    smile(x, 100, 104, 9);
  },
  rocket: (x) => {
    x.save();
    x.translate(100, 100);
    x.rotate(0.62);
    x.fillStyle = '#ff9d2e';
    x.beginPath();
    x.moveTo(-20, 56);
    x.quadraticCurveTo(0, 110, 20, 56);
    x.fill();
    x.fillStyle = '#ffe066';
    x.beginPath();
    x.moveTo(-10, 56);
    x.quadraticCurveTo(0, 86, 10, 56);
    x.fill();
    x.fillStyle = '#e5342b';
    x.beginPath();
    x.moveTo(-26, 14);
    x.lineTo(-54, 58);
    x.lineTo(-24, 50);
    x.moveTo(26, 14);
    x.lineTo(54, 58);
    x.lineTo(24, 50);
    x.fill();
    x.fillStyle = '#f2f6fb';
    x.beginPath();
    x.moveTo(0, -88);
    x.bezierCurveTo(44, -46, 38, 26, 26, 58);
    x.lineTo(-26, 58);
    x.bezierCurveTo(-38, 26, -44, -46, 0, -88);
    x.fill();
    x.fillStyle = '#e5342b';
    x.beginPath();
    x.moveTo(0, -88);
    x.bezierCurveTo(16, -72, 25, -56, 29, -42);
    x.lineTo(-29, -42);
    x.bezierCurveTo(-25, -56, -16, -72, 0, -88);
    x.fill();
    x.fillStyle = '#37a7f0';
    x.strokeStyle = '#2b3040';
    x.lineWidth = 6;
    x.beginPath();
    x.arc(0, -8, 15, 0, 7);
    x.fill();
    x.stroke();
    x.restore();
  },
  bolt: (x) => {
    x.fillStyle = '#ffd21f';
    x.beginPath();
    x.moveTo(122, 16);
    x.lineTo(44, 112);
    x.lineTo(92, 112);
    x.lineTo(74, 186);
    x.lineTo(158, 82);
    x.lineTo(108, 82);
    x.closePath();
    x.fill();
    x.fillStyle = '#ff8a1f';
    x.beginPath();
    x.moveTo(158, 82);
    x.lineTo(74, 186);
    x.lineTo(98, 100);
    x.lineTo(136, 82);
    x.fill();
  },
  paw: (x) => {
    x.fillStyle = '#8a5cf0';
    for (const [a, b, r, q] of [
      [100, 126, 42, 34],
      [48, 86, 17, 23],
      [82, 54, 18, 25],
      [122, 54, 18, 25],
      [154, 86, 17, 23],
    ]) {
      x.beginPath();
      x.ellipse(a, b, r, q, (a - 100) * 0.006, 0, 7);
      x.fill();
    }
  },
  crown: (x) => {
    x.fillStyle = '#ffc21f';
    x.beginPath();
    x.moveTo(28, 150);
    x.lineTo(20, 60);
    x.lineTo(62, 98);
    x.lineTo(100, 38);
    x.lineTo(138, 98);
    x.lineTo(180, 60);
    x.lineTo(172, 150);
    x.closePath();
    x.fill();
    x.fillStyle = '#ff9d1f';
    x.fillRect(28, 134, 144, 24);
    [
      ['#e5342b', 20, 56],
      ['#37a7f0', 100, 36],
      ['#4cc04a', 180, 56],
      ['#ff6fae', 64, 146],
      ['#37a7f0', 100, 146],
      ['#ff6fae', 136, 146],
    ].forEach(([c, a, b]) => {
      x.fillStyle = c;
      x.beginPath();
      x.arc(a, b, 11, 0, 7);
      x.fill();
    });
  },
  fish: (x) => {
    x.fillStyle = '#ff8a1f';
    x.beginPath();
    x.ellipse(88, 100, 64, 44, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.moveTo(140, 100);
    x.lineTo(186, 60);
    x.quadraticCurveTo(170, 100, 186, 140);
    x.fill();
    x.fillStyle = '#fff';
    x.beginPath();
    x.ellipse(96, 100, 10, 42, 0, 0, 7);
    x.fill();
    x.fillStyle = '#ffb35c';
    x.beginPath();
    x.moveTo(74, 60);
    x.quadraticCurveTo(96, 26, 118, 62);
    x.fill();
    eye(x, 56, 90, 11);
    smile(x, 44, 112, 9);
  },
  truck: (x) => {
    x.fillStyle = '#12a594';
    x.beginPath();
    x.roundRect(20, 60, 100, 72, 12);
    x.fill();
    x.fillStyle = '#ffb703';
    x.beginPath();
    x.roundRect(124, 74, 56, 58, 12);
    x.fill();
    x.fillStyle = '#a9e6f5';
    x.beginPath();
    x.roundRect(140, 82, 34, 24, 6);
    x.fill();
    x.fillStyle = '#ffe9bf';
    star(x, 70, 96, 22, 10);
    x.fill();
    for (const a of [50, 96, 152]) {
      x.fillStyle = '#23252b';
      x.beginPath();
      x.arc(a, 138, 19, 0, 7);
      x.fill();
      x.fillStyle = '#ffe0a3';
      x.beginPath();
      x.arc(a, 138, 9, 0, 7);
      x.fill();
    }
  },
  ghost: (x) => {
    x.fillStyle = '#eef0ff';
    x.beginPath();
    x.moveTo(38, 168);
    x.lineTo(38, 92);
    x.bezierCurveTo(38, 14, 162, 14, 162, 92);
    x.lineTo(162, 168);
    for (let i = 0; i < 4; i++) x.quadraticCurveTo(162 - i * 31 - 8, 140, 162 - i * 31 - 31, 168);
    x.fill();
    eye(x, 80, 88, 12);
    eye(x, 122, 88, 12);
    x.fillStyle = '#6a4fdc';
    x.beginPath();
    x.ellipse(101, 120, 11, 14, 0, 0, 7);
    x.fill();
    x.fillStyle = '#ffb9d0';
    for (const a of [62, 140]) {
      x.beginPath();
      x.ellipse(a, 108, 10, 7, 0, 0, 7);
      x.fill();
    }
  },
  ice: (x) => {
    x.fillStyle = '#e0a458';
    x.beginPath();
    x.moveTo(58, 96);
    x.lineTo(142, 96);
    x.lineTo(100, 186);
    x.fill();
    x.strokeStyle = '#b97c3a';
    x.lineWidth = 4;
    for (const k of [0, 20, 40]) {
      x.beginPath();
      x.moveTo(66 + k, 98);
      x.lineTo(108 + k * 0.6, 166 - k);
      x.moveTo(134 - k, 98);
      x.lineTo(92 - k * 0.6, 166 - k);
      x.stroke();
    }
    [
      ['#ff9fc8', 72, 78],
      ['#fff3d6', 128, 78],
      ['#9be0c8', 100, 48],
    ].forEach(([c, a, b]) => {
      x.fillStyle = c;
      x.beginPath();
      x.arc(a, b, 34, 0, 7);
      x.fill();
    });
    x.fillStyle = '#e5342b';
    x.beginPath();
    x.arc(100, 16, 10, 0, 7);
    x.fill();
  },
  sun: (x) => {
    x.fillStyle = '#ffb01f';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      x.beginPath();
      x.moveTo(100 + Math.cos(a - 0.2) * 54, 100 + Math.sin(a - 0.2) * 54);
      x.lineTo(100 + Math.cos(a) * 88, 100 + Math.sin(a) * 88);
      x.lineTo(100 + Math.cos(a + 0.2) * 54, 100 + Math.sin(a + 0.2) * 54);
      x.fill();
    }
    x.fillStyle = '#ffd93d';
    x.beginPath();
    x.arc(100, 100, 56, 0, 7);
    x.fill();
    eye(x, 80, 92, 9);
    eye(x, 120, 92, 9);
    smile(x, 100, 108, 20);
  },
  tri: (x) => {
    x.fillStyle = '#37a7f0';
    x.beginPath();
    x.moveTo(44, 178);
    x.quadraticCurveTo(20, 130, 60, 118);
    x.quadraticCurveTo(78, 100, 84, 70);
    x.quadraticCurveTo(92, 26, 140, 34);
    x.quadraticCurveTo(184, 44, 178, 88);
    x.quadraticCurveTo(172, 116, 140, 114);
    x.quadraticCurveTo(128, 150, 134, 178);
    x.fill();
    x.fillStyle = '#1f6fc4';
    for (const [a, b] of [
      [62, 96],
      [80, 54],
      [116, 22],
    ]) {
      x.beginPath();
      x.arc(a, b, 15, 0, 7);
      x.fill();
    }
    x.fillStyle = '#fff3c4';
    x.beginPath();
    x.moveTo(150, 40);
    x.lineTo(172, 8);
    x.lineTo(168, 54);
    x.fill();
    x.beginPath();
    x.moveTo(172, 74);
    x.lineTo(196, 60);
    x.lineTo(178, 92);
    x.fill();
    eye(x, 140, 66, 10);
    smile(x, 156, 92, 10);
  },
};
const eye = (x, a, b, r) => {
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(a, b, r * 1.45, 0, 7);
  x.fill();
  x.fillStyle = '#22252c';
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(a + r * 0.35, b - r * 0.38, r * 0.36, 0, 7);
  x.fill();
};
const smile = (x, a, b, r) => {
  x.strokeStyle = '#22252c';
  x.lineWidth = Math.max(4, r * 0.3);
  x.lineCap = 'round';
  x.beginPath();
  x.arc(a, b, r, 0.35, Math.PI - 0.35);
  x.stroke();
};
const star = (x, a, b, R, r) => {
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * 6.2832 - Math.PI / 2,
      q = i % 2 ? r : R;
    x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q);
  }
  x.closePath();
  x.lineJoin = 'round';
};
export const STICKERS = [
  'star',
  'cat',
  'heart',
  'dino',
  'rainbow',
  'bolt',
  'flower',
  'rocket',
  'paw',
  'tri',
  'crown',
  'fish',
  'truck',
  'ghost',
  'ice',
  'sun',
];
// round faces for the wheels
const HUB = {
  cat: (x) => {
    x.fillStyle = '#ffe2b8';
    x.fillRect(0, 0, 200, 200);
    x.save();
    x.translate(100, 104);
    x.scale(1.02, 1.02);
    x.translate(-100, -100);
    D.cat(x);
    x.restore();
  },
  dog: (x) => {
    x.fillStyle = '#bfe9ff';
    x.fillRect(0, 0, 200, 200);
    x.fillStyle = '#d99a5b';
    x.beginPath();
    x.ellipse(100, 104, 62, 66, 0, 0, 7);
    x.fill();
    x.fillStyle = '#7a4a28';
    for (const s of [1, -1]) {
      x.beginPath();
      x.ellipse(100 + s * 60, 92, 20, 46, s * 0.25, 0, 7);
      x.fill();
    }
    x.fillStyle = '#fff3e0';
    x.beginPath();
    x.ellipse(100, 130, 34, 28, 0, 0, 7);
    x.fill();
    eye(x, 76, 92, 11);
    eye(x, 124, 92, 11);
    x.fillStyle = '#22252c';
    x.beginPath();
    x.ellipse(100, 116, 13, 9, 0, 0, 7);
    x.fill();
    x.fillStyle = '#ff6f91';
    x.beginPath();
    x.ellipse(100, 150, 10, 15, 0, 0, 7);
    x.fill();
    x.strokeStyle = '#22252c';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(78, 136);
    x.quadraticCurveTo(90, 146, 100, 134);
    x.quadraticCurveTo(110, 146, 122, 136);
    x.stroke();
  },
  dino: (x) => {
    x.fillStyle = '#ffe58a';
    x.fillRect(0, 0, 200, 200);
    x.fillStyle = '#ff8a1f';
    for (let i = 0; i < 7; i++) {
      const a = -2.6 + i * 0.35;
      x.beginPath();
      x.moveTo(100 + Math.cos(a - 0.16) * 60, 104 + Math.sin(a - 0.16) * 60);
      x.lineTo(100 + Math.cos(a) * 90, 104 + Math.sin(a) * 90);
      x.lineTo(100 + Math.cos(a + 0.16) * 60, 104 + Math.sin(a + 0.16) * 60);
      x.fill();
    }
    x.fillStyle = '#4cc04a';
    x.beginPath();
    x.ellipse(100, 106, 66, 64, 0, 0, 7);
    x.fill();
    x.fillStyle = '#b8ec8a';
    x.beginPath();
    x.ellipse(100, 138, 46, 28, 0, 0, 7);
    x.fill();
    eye(x, 74, 88, 14);
    eye(x, 126, 88, 14);
    x.fillStyle = '#1d5c22';
    for (const s of [1, -1]) {
      x.beginPath();
      x.arc(100 + s * 10, 124, 4, 0, 7);
      x.fill();
    }
    smile(x, 100, 128, 26);
    x.fillStyle = '#fff';
    for (const s of [1, -1]) {
      x.beginPath();
      x.moveTo(100 + s * 14, 150);
      x.lineTo(100 + s * 24, 146);
      x.lineTo(100 + s * 20, 160);
      x.fill();
    }
  },
  donut: (x) => {
    x.fillStyle = '#e0a458';
    x.fillRect(0, 0, 200, 200);
    x.fillStyle = '#ff8ac0';
    x.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * 6.2832,
        r = 82 + Math.sin(a * 7) * 6;
      x.lineTo(100 + Math.cos(a) * r, 100 + Math.sin(a) * r);
    }
    x.fill();
    const C = ['#fff', '#ffd23d', '#37a7f0', '#4cc04a', '#8a5cf0'];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 44 + ((i * 17) % 34);
      x.save();
      x.translate(100 + Math.cos(a) * r, 100 + Math.sin(a) * r);
      x.rotate(i);
      x.fillStyle = C[i % 5];
      x.beginPath();
      x.roundRect(-8, -3, 16, 6, 3);
      x.fill();
      x.restore();
    }
    x.fillStyle = '#c98544';
    x.beginPath();
    x.arc(100, 100, 32, 0, 7);
    x.fill();
    x.fillStyle = '#5b3416';
    x.beginPath();
    x.arc(100, 100, 24, 0, 7);
    x.fill();
  },
  melon: (x) => {
    x.fillStyle = '#2f8a3a';
    x.fillRect(0, 0, 200, 200);
    x.fillStyle = '#c9ec8a';
    x.beginPath();
    x.arc(100, 100, 86, 0, 7);
    x.fill();
    x.fillStyle = '#ff4d5e';
    x.beginPath();
    x.arc(100, 100, 77, 0, 7);
    x.fill();
    x.fillStyle = '#ff7584';
    x.beginPath();
    x.arc(100, 100, 34, 0, 7);
    x.fill();
    x.fillStyle = '#22252c';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832,
        r = i % 2 ? 58 : 46;
      x.save();
      x.translate(100 + Math.cos(a) * r, 100 + Math.sin(a) * r);
      x.rotate(a);
      x.beginPath();
      x.ellipse(0, 0, 8, 4, 0, 0, 7);
      x.fill();
      x.restore();
    }
  },
  flower: (x) => {
    x.fillStyle = '#7bd0f5';
    x.fillRect(0, 0, 200, 200);
    x.save();
    x.translate(100, 100);
    x.scale(1.12, 1.12);
    x.translate(-100, -100);
    D.flower(x);
    x.restore();
  },
};
export const HUBS = ['cat', 'dog', 'dino', 'donut', 'melon', 'flower'];
export function hub(k) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.scale(1.28, 1.28);
  x.lineJoin = 'round';
  HUB[k](x);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const cache = {};
export function stickerCanvas(k) {
  if (cache[k]) return cache[k];
  const S = 224,
    a = document.createElement('canvas');
  a.width = a.height = S;
  const x = a.getContext('2d');
  x.translate(12, 12);
  x.lineJoin = 'round';
  D[k](x);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const y = c.getContext('2d');
  const w = document.createElement('canvas');
  w.width = w.height = S;
  const z = w.getContext('2d');
  z.drawImage(a, 0, 0);
  z.globalCompositeOperation = 'source-in';
  z.fillStyle = '#ffffff';
  z.fillRect(0, 0, S, S);
  for (let i = 0; i < 20; i++) y.drawImage(w, Math.cos(i * 0.314) * 9, Math.sin(i * 0.314) * 9);
  y.drawImage(a, 0, 0);
  return (cache[k] = c);
}
const mats = {};
const matOf = (k) =>
  (mats[k] ||= (() => {
    const t = new THREE.CanvasTexture(stickerCanvas(k));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({
      map: t,
      transparent: true,
      roughness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      depthWrite: false,
    });
  })());
// a sticker bends round whatever it is stuck to: every grid point is dropped on the surface
const ray = new THREE.Raycaster();
export function stick(T, targets, s) {
  // s: {k, p:[x,y,z], n:[x,y,z], r, w} in body space
  const k0 = T.k || 1,
    body = T.body,
    N = 7,
    w = s.w || 0.62;
  body.updateWorldMatrix(true, true);
  const n = new THREE.Vector3(...s.n),
    p = new THREE.Vector3(...s.p),
    up = Math.abs(n.y) > 0.8 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0),
    u = new THREE.Vector3().crossVectors(up, n).normalize(),
    v = new THREE.Vector3().crossVectors(n, u).normalize(),
    c = Math.cos(s.r || 0),
    q = Math.sin(s.r || 0),
    g = new THREE.PlaneGeometry(1, 1, N - 1, N - 1),
    P = g.attributes.position,
    wn = n.clone().transformDirection(body.matrixWorld).negate(),
    o = new THREE.Vector3(),
    inv = body.matrixWorld.clone().invert();
  const D2 = [],
    Q = [];
  let miss = 0;
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i) * w,
      b = P.getY(i) * w,
      x = a * c - b * q,
      y = a * q + b * c;
    o.copy(p).addScaledVector(u, x).addScaledVector(v, y).addScaledVector(n, 0.35);
    const wo = o.clone().applyMatrix4(body.matrixWorld);
    ray.set(wo, wn);
    ray.near = 0;
    ray.far = 0.75 * k0;
    const h = ray.intersectObjects(targets, true).find((k) => k.object.visible && k.object.material.transparent !== true);
    D2.push(h ? h.distance / k0 : -1);
    if (!h) miss++;
    Q.push(o.clone());
  }
  {
    const ok = D2.filter((d) => d >= 0).sort((a, b) => a - b),
      md = ok.length ? ok[ok.length >> 1] : 0.35;
    for (let i = 0; i < P.count; i++) {
      let d = D2[i];
      if (d < 0 || Math.abs(d - md) > 0.13) {
        if (d >= 0) miss++;
        d = md;
      }
      o.copy(Q[i]).addScaledVector(n, -d + 0.012);
      P.setXYZ(i, o.x, o.y, o.z);
    }
  }
  if (s.test && miss > P.count * 0.22) {
    g.dispose();
    return null;
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, matOf(s.k));
  m.receiveShadow = true;
  m.renderOrder = 2;
  m.userData.s = s;
  body.add(m);
  return m;
}

export function buildGarage(scene) {
  const g = new THREE.Group();
  g.position.set(GX, 0, GZ);
  g.visible = false;
  scene.add(g);
  const b = new Build(),
    W = 26,
    L = 20,
    Hh = 8.2;
  // floor: checker of polished tiles
  {
    const S = 512,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        x.fillStyle = (i + j) % 2 ? '#f7f3ea' : '#e2e8ea';
        x.fillRect(i * 256, j * 256, 256, 256);
        x.strokeStyle = '#c9ced0';
        x.lineWidth = 5;
        x.strokeRect(i * 256, j * 256, 256, 256);
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(W / 4, L / 4);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 30, L + 30).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.28, metalness: 0.02 }),
    );
    t.repeat.set((W + 30) / 4, (L + 30) / 4);
    f.receiveShadow = true;
    g.add(f);
  }
  const TE = '#12a594',
    CR = '#fff1d6',
    YE = '#ffc21f';
  // walls (they do not cast shadows, so daylight fills the room)
  const w = new Build();
  w.add(box(W, Hh, 0.3, 0.02, 1), ['#8fd8cf', '#bff0e8'], [0, Hh / 2, -L / 2], 0, 1, 'matte')
    .add(box(0.3, Hh, L, 0.02, 1), ['#8fd8cf', '#bff0e8'], [-W / 2, Hh / 2, 0], 0, 1, 'matte')
    .add(box(W, 1.5, 0.1, 0.02, 1), CR, [0, 0.75, -L / 2 + 0.2], 0, 1, 'matte')
    .add(box(0.1, 1.5, L, 0.02, 1), CR, [-W / 2 + 0.2, 0.75, 0], 0, 1, 'matte')
    .add(box(W, 0.16, 0.16, 0.04), YE, [0, 1.56, -L / 2 + 0.22])
    .add(box(0.16, 0.16, L, 0.04), YE, [-W / 2 + 0.22, 1.56, 0]);
  for (let i = 0; i < 9; i++) w.add(box(0.28, 0.3, L, 0.05, 1), '#fff8ea', [-W / 2 + 1.5 + i * 2.9, Hh - 0.1, 0], 0, 1, 'matte');
  g.add(w.mesh(false));
  // turntable
  b.add(cyl(4.7, 4.7, 0.16, 64, 0.05), '#37415a', [0, 0.08, 0]).add(
    torus(4.55, 0.1, 6.2832, 64, 8),
    YE,
    [0, 0.17, 0],
    [Math.PI / 2, 0, 0],
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    b.add(ball(0.07, 1), '#fff6c8', [Math.cos(a) * 4.55, 0.27, Math.sin(a) * 4.55]);
  }
  // gate with daylight
  b.add(box(8.6, 6.2, 0.3, 0.08), YE, [5.4, 3.1, -L / 2 + 0.3]).add(
    box(7.8, 5.6, 0.2, 0.04),
    ['#cfeeff', '#8fd0f7'],
    [5.4, 2.8, -L / 2 + 0.42],
    0,
    1,
    'window',
  );
  for (let i = 0; i < 9; i++) b.add(box(7.8, 0.05, 0.06, 0.02, 1), '#ffffff', [5.4, 0.6 + i * 0.62, -L / 2 + 0.55]);
  for (const x of [-3.9, 0, 3.9]) b.add(box(0.1, 5.6, 0.08, 0.02, 1), '#ffffff', [5.4 + x, 2.8, -L / 2 + 0.55]);
  // tool wall
  b.add(box(6.6, 3.0, 0.12, 0.05), '#2f6f92', [-6.6, 3.7, -L / 2 + 0.3]);
  const tools = [
    [-9, 0],
    [-8, 1],
    [-7, 2],
    [-6, 0],
    [-5, 1],
    [-4.2, 2],
  ];
  tools.forEach(([x, k], i) => {
    const c = ['#e5342b', '#ffc21f', '#4cc04a', '#ff6fae', '#37a7f0', '#ff8a1f'][i];
    if (k === 0)
      b.add(box(0.13, 1.2, 0.1, 0.04), '#dfe5ec', [x, 3.6, -L / 2 + 0.45], 0, 1, 'metal')
        .add(torus(0.2, 0.07, 4.4, 18, 8), '#dfe5ec', [x, 4.42, -L / 2 + 0.45], [0, 0, 2.5], 1, 'metal')
        .add(torus(0.13, 0.06, 6.28, 16, 8), '#dfe5ec', [x, 2.9, -L / 2 + 0.45], 0, 1, 'metal');
    if (k === 1)
      b.add(cyl(0.08, 0.08, 1.1, 10, 0.02), '#a8652f', [x, 3.3, -L / 2 + 0.45]).add(box(0.7, 0.3, 0.26, 0.06), c, [
        x,
        3.98,
        -L / 2 + 0.45,
      ]);
    if (k === 2)
      b.add(cyl(0.03, 0.03, 0.9, 8), '#dfe5ec', [x, 3.3, -L / 2 + 0.45], 0, 1, 'metal').add(cap(0.12, 0.5, 12), c, [
        x,
        4.15,
        -L / 2 + 0.45,
      ]);
  });
  // bench with paint cans, tyres, jack, barrels
  b.add(box(6.6, 0.16, 1.5, 0.05), '#c98544', [-6.6, 1.45, -L / 2 + 1.2]).add(box(6.2, 1.3, 1.2, 0.06), '#e5603f', [
    -6.6,
    0.7,
    -L / 2 + 1.15,
  ]);
  for (let i = 0; i < 4; i++)
    for (const y of [0.42, 0.98])
      b.add(box(1.4, 0.48, 0.06, 0.04), '#ff8562', [-8.95 + i * 1.56, y, -L / 2 + 1.78]).add(
        cap(0.035, 0.4, 6),
        '#fff',
        [-8.95 + i * 1.56, y + 0.1, -L / 2 + 1.84],
        [0, 0, 1.571],
      );
  ['#e5342b', '#ffc21f', '#37a7f0', '#4cc04a', '#ff6fae'].forEach((c, i) =>
    b
      .add(cyl(0.24, 0.24, 0.46, 20, 0.03), '#dfe5ec', [-9.2 + i * 0.62, 1.76, -L / 2 + 1.1], 0, 1, 'metal')
      .add(cyl(0.245, 0.245, 0.24, 20), c, [-9.2 + i * 0.62, 1.74, -L / 2 + 1.1])
      .add(ball(0.2, 2), c, [-9.2 + i * 0.62, 1.98, -L / 2 + 1.1], 0, [1, 0.22, 1]),
  );
  const tyre = (x, y, z, r = [Math.PI / 2, 0, 0]) =>
    b.add(torus(0.52, 0.24, 6.2832, 32, 14), '#2a2d35', [x, y, z], r, 1, 'matte');
  for (let i = 0; i < 4; i++) tyre(-10.8, 0.24 + i * 0.47, -5.6);
  for (let i = 0; i < 3; i++) tyre(-10.6, 0.24 + i * 0.47, -3.9);
  tyre(-9.4, 0.76, -4.4, [0.25, 0.5, 0]);
  for (const [x, z, c] of [
    [11, -8.2, '#37a7f0'],
    [10.2, -8.6, '#e5342b'],
    [11.4, -7.2, '#ffc21f'],
  ])
    b.add(
      lathe(
        [
          [0, 0],
          [0.42, 0],
          [0.46, 0.1],
          [0.48, 0.6],
          [0.46, 1.15],
          [0.42, 1.25],
          [0, 1.25],
        ],
        24,
      ),
      c,
      [x, 0, z],
    )
      .add(torus(0.48, 0.03), '#ffffff', [x, 0.4, z], [1.571, 0, 0])
      .add(torus(0.48, 0.03), '#ffffff', [x, 0.85, z], [1.571, 0, 0]);
  // hanging lamps and bunting
  for (const x of [-7, 0, 7])
    b.add(cyl(0.02, 0.02, 1.4, 6), '#37415a', [x, 7.4, -3])
      .add(
        lathe(
          [
            [0.05, 0.5],
            [0.2, 0.45],
            [0.7, 0.05],
            [0.72, 0],
            [0.6, 0.02],
            [0.1, 0.4],
          ],
          26,
        ),
        TE,
        [x, 6.3, -3],
      )
      .add(ball(0.2, 2), '#fff6c8', [x, 6.42, -3]);
  for (let i = 0; i < 26; i++) {
    const u = i / 25,
      x = -W / 2 + 0.5 + u * (W - 1),
      y = 7.1 - Math.sin(u * Math.PI * 3) ** 2 * 0.7;
    b.add(
      ext(
        poly(
          [
            [-0.3, 0],
            [0.3, 0],
            [0, -0.55],
          ],
          0.03,
        ),
        0.03,
        0.005,
        1,
      ),
      ['#ff5f6d', '#ffc21f', '#37a7f0', '#4cd07d', '#ff8ac0'][i % 5],
      [x, y, -L / 2 + 0.7],
    );
  }
  g.add(b.mesh());
  STICKERS.slice(0, 6).forEach((k, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), matOf(k));
    m.position.set(-W / 2 + 0.3, 4.2 + (i % 2) * 0.5, 7 - i * 2.6);
    m.rotation.y = Math.PI / 2;
    g.add(m);
  });
  return g;
}

// little pictures: the real truck photographed with each option on
export function thumbs(R, scene, truck, T) {
  const S = 220,
    sc = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  sc.background = new THREE.Color('#ccefe9');
  sc.environment = scene.environment;
  sc.environmentIntensity = 0.6;
  const l = new THREE.DirectionalLight('#fff0d8', 2.4);
  l.position.set(6, 9, 7);
  sc.add(l, new THREE.HemisphereLight('#ffffff', '#cfc08f', 1.0));
  const out = {};
  return (key, set, unset, view) => {
    if (out[key]) return out[key];
    const par = truck.parent,
      p = truck.position.clone(),
      r = truck.rotation.clone(),
      sz = R.getSize(new THREE.Vector2()),
      pr = R.getPixelRatio(),
      sh = R.shadowMap.enabled;
    set();
    sc.add(truck);
    truck.position.set(0, 0, 0);
    truck.rotation.set(0, 0, 0);
    cam.position.set(...view[0]);
    cam.lookAt(...view[1]);
    cam.fov = view[2] || 26;
    cam.updateProjectionMatrix();
    truck.updateMatrixWorld(true);
    R.setRenderTarget(null);
    R.setPixelRatio(1);
    R.setSize(S, S, false);
    R.shadowMap.autoUpdate = false;
    R.render(sc, cam);
    const c = document.createElement('canvas');
    c.width = c.height = S;
    c.getContext('2d').drawImage(R.domElement, 0, 0);
    R.shadowMap.autoUpdate = true;
    R.setPixelRatio(pr);
    R.setSize(sz.x, sz.y, false);
    unset();
    par.add(truck);
    truck.position.copy(p);
    truck.rotation.copy(r);
    return (out[key] = c.toDataURL('image/jpeg', 0.86));
  };
}
