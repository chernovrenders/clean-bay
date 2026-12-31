// Funny animals drawn by hand on canvas: faces for the cubes and labels for the containers. One unit = 1/100 of the picture.
const LN = '#3b2f3a';
function pen(x) {
  const P = {
    x,
    col: (f, s = LN, w = 2.6) => {
      if (f) {
        x.fillStyle = f;
        x.fill();
      }
      if (s) {
        x.strokeStyle = s;
        x.lineWidth = w;
        x.stroke();
      }
      return P;
    },
    el: (a, b, r, q = r, f, s, w, rot = 0) => {
      x.beginPath();
      x.ellipse(a, b, r, q, rot, 0, 7);
      return P.col(f, s, w);
    },
    both: (a, b, r, q, f, s, w, rot = 0) => {
      P.el(-a, b, r, q, f, s, w, -rot);
      return P.el(a, b, r, q, f, s, w, rot);
    },
    path: (d, f, s, w) => {
      const p = new Path2D(d);
      if (f) {
        x.fillStyle = f;
        x.fill(p);
      }
      if (s !== null) {
        x.strokeStyle = s || LN;
        x.lineWidth = w || 2.6;
        x.stroke(p);
      }
      return P;
    },
    flip: (f) => {
      f();
      x.save();
      x.scale(-1, 1);
      f();
      x.restore();
      return P;
    },
    eye: (a, b, r = 6, look = [0, 0], one) => {
      for (const s of one ? [one] : [-1, 1]) {
        P.el(s * a, b, r, r * 1.12, '#ffffff', LN, 2);
        P.el(s * a + look[0], b + look[1], r * 0.62, r * 0.68, '#2b2230', null);
        P.el(s * a + look[0] + r * 0.2, b + look[1] - r * 0.26, r * 0.22, r * 0.22, '#ffffff', null);
      }
      return P;
    },
    dot: (a, b, r = 5) => {
      P.both(a, b, r, r * 1.15, '#2b2230', null);
      P.both(a - 0, b - r * 0.4, r * 0.34, r * 0.34, '#ffffff', null);
      return P;
    },
    blush: (a, b, c = '#ff9fb0') => P.both(a, b, 6.5, 4.2, c, null),
    smile: (a, b, w = 7, h = 5) => P.path(`M${a - w} ${b}Q${a} ${b + h * 2} ${a + w} ${b}`, null, LN, 2.8),
  };
  x.lineJoin = x.lineCap = 'round';
  return P;
}
const x0 = (P, f) => {
  P.x.save();
  P.x.translate(-7, -1);
  f();
  P.x.restore();
};
const A = {
  cat(P) {
    P.flip(() => {
      P.path('M-33 -8L-31 -39Q-29 -42 -26 -39L-8 -25Z', '#f7a540');
      P.path('M-28 -16L-27 -31L-15 -23Z', '#ffc0c4', null);
    });
    P.el(0, 4, 36, 31, '#f7a540');
    P.path('M-4 -26L0 -14L4 -26M-13 -23L-9 -13M13 -23L9 -13', null, '#d9741c', 4.4);
    P.path('M-35 0L-25 3M-34 9L-25 9M35 0L25 3M34 9L25 9', null, '#d9741c', 4);
    P.el(0, 16, 17, 12, '#fff3df', null);
    P.dot(14, 0, 5.6);
    P.blush(24, 13);
    P.path('M-4 9L4 9L0 14Z', '#ff7d8e', LN, 2);
    P.path('M0 14Q-1 20 -8 19M0 14Q1 20 8 19', null);
    P.path('M-5 20Q0 32 5 20Z', '#ff6d80', LN, 2);
    P.path('M-22 14L-45 10M-22 18L-44 21M22 14L45 10M22 18L44 21', null, LN, 1.7);
  },
  unicorn(P) {
    P.path('M22 -26C44 -24 42 -2 36 8C46 16 40 34 28 36C32 22 22 12 24 0Z', '#b79bf4');
    P.path('M10 -34C30 -40 36 -20 28 -10C36 0 32 12 22 14C22 0 12 -10 8 -18Z', '#ff9ccf');
    P.path('M-14 -34L-6 -50L0 -33Z', '#ffd24a');
    P.path('M-11 -40L-3 -38M-8 -45L-4 -44', null, '#d99a1a', 2);
    P.path('M8 -28L20 -42L22 -24Z', '#ffffff');
    P.path(
      'M-14 -30C2 -40 22 -32 24 -12C27 6 24 26 14 38C6 42 -4 42 -8 36C-10 30 -8 26 -12 24C-26 28 -40 22 -38 10C-36 2 -26 2 -22 -8C-21 -18 -22 -24 -14 -30Z',
      '#ffffff',
    );
    P.path('M-10 -33C2 -42 18 -36 16 -24C10 -18 6 -26 -10 -33Z', '#7fd6f2');
    P.el(-32, 9, 2, 3, '#e58fae', null);
    P.path('M-34 18Q-28 22 -22 18', null, LN, 2.6);
    P.el(-6, -7, 5, 6.4, '#2b2230', null);
    P.el(-7.6, -10, 1.9, 1.9, '#ffffff', null);
    P.path('M-1 -13L4 -16M1 -9L6 -10', null, LN, 2);
    P.el(-6, 9, 6, 4, '#ffb3cb', null);
    P.el(-24, -34, 2.5, 2.5, '#ffd24a', null);
    P.el(38, -32, 3, 3, '#7fd6f2', null);
  },
  hippo(P) {
    P.both(21, -33, 8, 8, '#8f86c9').both(21, -32, 4, 4, '#f3a3bd', null);
    P.path('M-26 -8C-28 -38 28 -38 26 -8C24 10 -24 10 -26 -8Z', '#a49bdc');
    P.path('M-42 14C-44 -8 -18 -8 0 -6C18 -8 44 -8 42 14C40 38 22 41 0 41C-22 41 -40 38 -42 14Z', '#b7afe9');
    P.eye(11, -19, 7, [2, 1]);
    P.both(15, 4, 4.6, 3.4, '#6b61a8', null, 0, 0.4);
    P.path('M-30 17Q0 27 30 17Q27 37 0 37Q-27 37 -30 17Z', '#c2405e');
    P.el(0, 33, 14, 6, '#ff8fa6', null);
    P.path('M-20 20L-19 29Q-14 31 -11 29L-11 22Z', '#ffffff');
    P.path('M20 20L19 29Q14 31 11 29L11 22Z', '#ffffff');
    P.blush(34, 11, '#f59ac0');
  },
  frog(P) {
    P.both(18, -24, 12, 12, '#77cb4b');
    P.path('M-40 8C-40 -26 40 -26 40 8C40 34 22 37 0 37C-22 37 -40 34 -40 8Z', '#86d957');
    P.eye(18, -25, 8.4, [-1, 1]);
    P.path('M-28 8Q0 30 28 8', null, LN, 3.2);
    P.path('M6 18C10 34 2 40 10 42C20 43 20 30 16 15Z', '#ff6d80', LN, 2.2);
    P.both(4, -3, 1.8, 1.8, '#3f7f22', null);
    P.blush(30, 5);
    P.el(-22, -8, 3, 2, '#a9ec7f', null).el(26, -11, 4, 2.4, '#a9ec7f', null);
  },
  elephant(P) {
    P.both(33, -6, 15, 21, '#93a6bd', LN, 2.6, 0.15).both(33, -5, 8, 14, '#f7b6c6', null, 0, 0.15);
    P.el(0, -5, 27, 28, '#a9bcd2');
    P.path('M-9 4C-11 22 -10 34 2 39C14 42 22 36 20 28C16 25 13 28 12 30C7 31 8 18 9 4Z', '#a9bcd2');
    P.path('M-9 14Q0 17 9 14M-9 21Q-1 24 8 21M-6 28Q1 30 7 27', null, '#7489a3', 2.2);
    P.dot(13, -9, 5.4);
    P.blush(19, 4);
    P.path('M-8 -32Q-3 -42 -2 -33Q3 -43 4 -32', null, LN, 2.6);
    P.path('M-15 12L-20 23L-10 17Z', '#ffffff', LN, 2.2).path('M15 12L22 21L11 17Z', '#ffffff', LN, 2.2);
  },
  pig(P) {
    P.flip(() => P.path('M-32 -14L-34 -36Q-22 -38 -12 -26Z', '#ff93b2'));
    P.el(0, 4, 36, 32, '#ffb3c9');
    P.dot(16, -5, 5);
    P.el(0, 11, 15, 11, '#ff8fb0');
    P.both(5.2, 11, 2.8, 4.2, '#a63d63', null);
    P.path('M-9 26Q0 34 9 26', null);
    P.blush(27, 9, '#ff83a4');
    P.path('M-11 -29Q0 -22 9 -31Q12 -40 4 -38Q0 -44 -5 -38Q-14 -39 -11 -29Z', '#7ed957', LN, 2.2);
    P.el(-1, -34, 3, 3, '#ffd24a', null);
  },
  bunny(P) {
    P.path('M-20 -14C-30 -46 -16 -52 -10 -46C-5 -40 -5 -26 -5 -18Z', '#f4efe8').path(
      'M-17 -20C-23 -40 -15 -45 -12 -42C-9 -36 -10 -28 -10 -20Z',
      '#ffb8c9',
      null,
    );
    P.path('M5 -18C5 -34 12 -46 24 -38C36 -30 38 -20 32 -14C26 -18 24 -26 18 -28C17 -22 18 -18 20 -14Z', '#f4efe8');
    P.el(0, 11, 33, 28, '#fffaf3');
    P.dot(13, 6, 5.4);
    P.path('M-4 14L4 14L0 18Z', '#ff7d8e', LN, 2);
    P.path('M0 18Q-2 24 -9 22M0 18Q2 24 9 22', null);
    P.path('M-5 24L-5 33L0 33L0 24M0 24L0 33L5 33L5 24', '#ffffff', LN, 2.2);
    P.blush(23, 18);
    x0(P, () =>
      P.path('M30 38L44 22Q48 20 49 25L36 43Q31 44 30 38Z', '#ff9331', LN, 2.4).path(
        'M46 21L45 11M47 22L52 13M48 24L56 20',
        null,
        '#58b04a',
        3.4,
      ),
    );
  },
  lion(P) {
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 6.283;
      P.el(Math.cos(a) * 31, 2 + Math.sin(a) * 30, 11.5, 11.5, i % 2 ? '#e0792a' : '#ee9238', LN, 2.4);
    }
    P.el(0, 2, 32, 31, '#ee9238', null);
    P.both(20, -19, 7, 7, '#ffd07a');
    P.el(0, 4, 26, 25, '#ffd98c');
    P.both(6, 14, 8.5, 7, '#fff3da', null);
    P.dot(11, -2, 4.8);
    P.path('M-5.500 7L5.500 7L0 13Z', '#8a4a2c', LN, 1.8);
    P.path('M0 13Q-2 20 -9 17M0 13Q2 20 9 17', null);
    P.path('M-4 19Q0 27 4 19Z', '#ff6d80', LN, 2);
    P.path('M-9 -23Q-6 -34 0 -28Q6 -36 9 -23', '#ee9238', LN, 2.2);
    P.blush(19, 10, '#ffa98a');
  },
  penguin(P) {
    P.path('M-34 12C-38 -46 38 -46 34 12C34 34 20 40 0 40C-20 40 -34 34 -34 12Z', '#3e5178');
    P.path('M0 -16C-12 -32 -30 -20 -26 2C-28 24 -16 36 0 36C16 36 28 24 26 2C30 -20 12 -32 0 -16Z', '#ffffff', null);
    P.dot(12, -6, 5.2);
    P.path('M-9 3Q0 -4 9 3Q4 14 0 14Q-4 14 -9 3Z', '#ffab2e');
    P.path('M-9 3Q0 7 9 3', null, LN, 2);
    P.blush(20, 7);
    P.path('M-31 20Q0 33 31 20L30 28Q0 41 -30 28Z', '#e8453c');
    P.path('M14 27L24 25L26 42L16 43Z', '#e8453c', LN, 2.4);
    P.path('M-24 -21C-22 -48 22 -48 24 -21Q0 -33 -24 -21Z', '#e8453c').el(0, -43, 5.5, 5.5, '#ffffff', LN, 2.2);
  },
  panda(P) {
    P.both(25, -25, 11, 11, '#34303c');
    P.el(0, 4, 37, 32, '#ffffff');
    P.both(15, 1, 10, 12, '#34303c', null, 0, 0.5);
    P.both(14, -1, 4.6, 5, '#ffffff', null).both(13.5, 0, 2.8, 3.2, '#17131c', null);
    P.el(0, 12, 5, 3.6, '#34303c', null);
    P.path('M0 15Q-1 21 -7 20M0 15Q1 21 7 20', null);
    P.blush(26, 15);
    P.path('M-36 34L36 24', null, '#58a83c', 5);
    P.path('M18 27Q26 14 36 16Q32 26 18 27ZM-12 31Q-22 26 -26 17Q-12 18 -12 31Z', '#7ed957', '#3c7d28', 2);
  },
  dog(P) {
    P.el(0, 4, 33, 32, '#e3b27a');
    P.path('M4 -27C24 -30 34 -14 32 6C26 12 8 10 6 -4Z', '#a9683a', null);
    P.el(0, 4, 33, 32, null);
    P.flip(() => P.path('M-22 -26C-44 -30 -48 0 -40 16C-32 20 -28 2 -20 -12Z', '#a9683a'));
    P.el(0, 17, 18, 14, '#fff3df', null);
    P.dot(13, -3, 5.4);
    P.el(0, 10, 6.4, 4.8, '#2b2230', null);
    P.el(-2, 8.5, 1.6, 1, '#ffffff', null);
    P.path('M0 14L0 19M0 19Q-6 25 -12 20M0 19Q6 25 12 20', null);
    P.path('M-5 23Q-6 38 1 38Q7 37 5 23Z', '#ff6d80', LN, 2.2);
    P.path('M0 25L0 32', null, '#c93f57', 2);
    P.blush(24, 12);
  },
  giraffe(P) {
    P.flip(() => {
      P.path('M-14 -24L-17 -42', null, LN, 8).path('M-14 -24L-17 -42', null, '#f0b04a', 4).el(-17.5, -44, 5, 5, '#8a5230');
      P.path('M-20 -16C-34 -30 -48 -22 -44 -14C-40 -6 -28 -6 -20 -8Z', '#f7c25c').path(
        'M-25 -14C-33 -21 -41 -18 -39 -14C-36 -10 -30 -10 -25 -11Z',
        '#ffb9a8',
        null,
      );
    });
    P.path('M-25 -10C-26 -34 26 -34 25 -10C24 4 20 14 21 24C22 42 -22 42 -21 24C-20 14 -24 4 -25 -10Z', '#f9cb63');
    for (const [a, b, c, d, r] of [
      [-3, -23, 6, 4, 0.2],
      [10, -21, 4, 3, -0.4],
      [-17, 4, 4, 5.5, 0.2],
      [17, 7, 4, 5, -0.2],
      [0, -10, 4.5, 3.4, 0],
    ])
      P.el(a, b, c, d, '#c77a35', null, 0, r);
    P.path('M-22 25C-24 14 -10 13 0 14C10 13 24 14 22 25C22 43 -22 43 -22 25Z', '#ffe9c4');
    P.both(8.5, 21, 2.6, 3.4, '#9a6a45', null);
    P.path('M-10 30Q0 37 10 30', null);
    P.dot(15, -7, 5.2);
    P.path('M-22 -12L-26 -15M22 -12L26 -15', null, LN, 2.2);
    P.blush(17, 11, '#ffa98a');
  },
  croc(P) {
    P.path('M-40 40C-46 14 -34 -10 -22 -14L22 -14C34 -10 46 14 40 40Z', '#3f8f45');
    for (const [a, b] of [
      [-31, 6],
      [-35, 20],
      [-33, 33],
    ])
      P.both(-a, b, 3.4, 2.6, '#2f7438', null);
    P.both(15, -30, 12.5, 12.5, '#4fa84f');
    P.path(
      'M-27 -21C-24 -34 24 -34 27 -21C29 -8 17 2 16.500 14C16 24 23 26 22 36C21 46 -21 46 -22 36C-23 26 -16 24 -16.500 14C-17 2 -29 -8 -27 -21Z',
      '#58b457',
    );
    P.eye(15, -31, 8.2, [0, 1.5]);
    P.path('M-23 -37Q-15 -44 -6 -38M23 -37Q15 -44 6 -38', null, '#2f7438', 3.2);
    for (const [y, w] of [
      [-14, 24],
      [-7, 21.5],
      [0, 18.7],
      [7, 17],
      [14, 16.5],
      [21, 17.5],
      [28, 21],
    ])
      for (const s of [1, -1])
        P.path(`M${s * w} ${y - 3.2}L${s * (w + 6.2)} ${y + 0.8}L${s * w} ${y + 3.6}Z`, '#ffffff', LN, 1.8);
    P.both(8, 34, 3.6, 2.7, '#24522b', null);
    P.path('M-13 27Q-8 23 -4 28M13 27Q8 23 4 28', null, '#3b8a40', 2.2);
    for (const [y, w] of [
      [-17, 5],
      [-9, 4.6],
      [-1, 4],
      [6, 3.4],
      [13, 3],
    ])
      P.path(`M${-w} ${y + 3}Q0 ${y - 5} ${w} ${y + 3}Z`, '#8edb7c', '#3b8a40', 1.6);
    P.blush(23, -13, '#ffb08a');
  },
  cow(P) {
    P.flip(() => {
      P.path('M-18 -26C-30 -28 -32 -40 -27 -44C-25 -36 -18 -36 -12 -30Z', '#f3e3c0');
      P.path('M-26 -14C-42 -26 -50 -14 -45 -7C-39 0 -30 -2 -25 -6Z', '#ffffff');
      P.path('M-29 -11C-37 -17 -43 -13 -41 -9C-38 -5 -33 -6 -29 -8Z', '#ffb9c6', null);
    });
    P.path('M-27 -8C-28 -36 28 -36 27 -8C28 6 26 14 27 22L-27 22C-26 14 -28 6 -27 -8Z', '#ffffff');
    P.path('M6 -28C24 -30 28 -18 26 -4C24 8 8 8 7 -6C7 -14 2 -20 6 -28Z', '#3d3843', null);
    P.path('M-26 -14C-18 -18 -16 -28 -20 -25C-26 -21 -27 -16 -26 -14Z', '#3d3843', null);
    P.path('M-27 -8C-28 -36 28 -36 27 -8', null);
    P.path('M-31 24C-33 8 -14 9 0 9C14 9 33 8 31 24C30 42 -30 42 -31 24Z', '#ffbfca');
    P.both(12, 20, 3.4, 4.4, '#b7566f', null);
    P.path('M-11 30Q0 37 11 30', null);
    P.both(14, -7, 5.4, 6, '#2b2230', null).both(14, -7, 6.4, 7, null, '#ffffff', 1.6);
    P.both(13, -9.5, 1.9, 1.9, '#ffffff', null);
    P.el(0, -29, 7, 4, '#3d3843', LN, 2);
  },
  sheep(P) {
    const W = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283 - 1.57;
      P.el(Math.cos(a) * 28, -1 + Math.sin(a) * 27, 13, 13, '#ffffff');
    }
    P.el(0, -1, 30, 29, '#ffffff', null);
    P.flip(() => P.path('M-20 0C-36 -8 -42 4 -37 10C-32 15 -24 10 -19 6Z', '#57505e'));
    P.path('M-20 -6C-20 -20 20 -20 20 -6C21 14 14 32 0 32C-14 32 -21 14 -20 -6Z', '#6b6374');
    for (const [a, b, r] of [
      [-11, -20, 9],
      [0, -23, 10],
      [11, -20, 9],
    ])
      P.el(a, b, r, r * 0.9, '#ffffff', LN, 2.4);
    P.el(0, -26, 14, 8, '#ffffff', null);
    P.eye(9, -1, 5.6, [0, 0.6]);
    P.path('M-5 14L5 14L0 19Z', '#ffb3c0', LN, 1.8);
    P.path('M0 19Q-1 24 -7 23M0 19Q1 24 7 23', null);
    P.blush(14, 11, '#ff9fb0');
  },
  horse(P) {
    P.flip(() => {
      P.path('M-17 -26L-22 -46Q-10 -42 -6 -28Z', '#b86f3c');
      P.path('M-16 -30L-19 -40Q-12 -37 -10 -30Z', '#ffc4a8', null);
    });
    P.path('M-24 -10C-25 -36 25 -36 24 -10C23 4 19 12 20 22C22 43 -22 43 -20 22C-19 12 -23 4 -24 -10Z', '#cd8148');
    P.path('M-5 -14C-6 -22 6 -22 5 -14C4 0 6 10 8 16L-8 16C-6 10 -4 0 -5 -14Z', '#fff3df', null);
    P.path('M-22 26C-24 14 -10 14 0 14C10 14 24 14 22 26C22 43 -22 43 -22 26Z', '#f3cfa4');
    P.both(9, 23, 3, 4, '#8a5230', null);
    P.path('M-9 32Q0 38 9 32', null);
    P.dot(15, -7, 5.4);
    P.path(
      'M-9 -36C2 -46 14 -40 13 -30C12 -20 4 -16 -1 -12C1 -18 -2 -20 -7 -18C-4 -24 -8 -28 -14 -26C-13 -30 -12 -34 -9 -36Z',
      '#5b3524',
    );
    P.blush(18, 9, '#ff9d7a');
  },
  monkey(P) {
    P.both(34, 0, 12, 13, '#9a5d36').both(34, 0, 7, 8, '#ffcf9f', null);
    P.path('M-31 2C-33 -40 33 -40 31 2C32 28 18 38 0 38C-18 38 -32 28 -31 2Z', '#a9683d');
    P.path(
      'M0 -13C-8 -26 -26 -20 -24 -3C-23 3 -20 6 -22 14C-24 30 -12 35 0 35C12 35 24 30 22 14C20 6 23 3 24 -3C26 -20 8 -26 0 -13Z',
      '#ffd9b0',
      null,
    );
    P.dot(11, -4, 5.4);
    P.both(3, 9, 1.7, 2.2, '#8a4f30', null);
    P.path('M-15 17Q0 20 15 17Q12 32 0 32Q-12 32 -15 17Z', '#b03a4c');
    P.path('M-12 18Q0 21 12 18L11 22Q0 25 -11 22Z', '#ffffff', null);
    P.el(0, 30, 7, 3, '#ff8fa0', null);
    P.blush(18, 9);
    P.path('M-3 -32Q-8 -42 0 -40M2 -32Q4 -44 10 -38', null, '#7a4526', 3.6);
  },
  tiger(P) {
    P.both(25, -25, 11, 11, '#ff9a3a').both(25, -25, 6, 6, '#ffe3c2', null);
    P.path('M-35 2C-36 -36 36 -36 35 2C35 28 20 38 0 38C-20 38 -35 28 -35 2Z', '#ff9f40');
    P.path(
      'M-5 -26L0 -10L5 -26M-15 -24L-9 -13M15 -24L9 -13M-35 -4L-22 -1M-35 6L-23 6M-33 16L-23 13M35 -4L22 -1M35 6L23 6M33 16L23 13',
      null,
      '#3b2a2a',
      4.6,
    );
    P.both(9, 17, 13, 11, '#fff6e6', null);
    P.el(0, 30, 10, 6, '#fff6e6', null);
    P.both(13, -4, 7.6, 7, '#fff6e6', null);
    P.dot(13, -3, 5);
    P.path('M-6 7L6 7L0 13Z', '#ff7d8e', LN, 2);
    P.path('M0 13Q-2 21 -11 19M0 13Q2 21 11 19', null);
    P.path('M-5 20Q0 30 5 20Z', '#ff6d80', LN, 2);
    P.path('M-9 19L-7 25L-5 20M9 19L7 25L5 20', '#ffffff', LN, 1.8);
  },
  bear(P) {
    P.both(25, -24, 11.5, 11.5, '#8d5a3a').both(25, -23, 6, 6, '#d9a07a', null);
    P.el(0, 4, 36, 33, '#a56b45');
    P.el(0, 16, 18, 14, '#f0cfa8', null);
    P.dot(15, -5, 5.2);
    P.el(0, 9, 7, 5.2, '#33262c', null).el(-2, 7.4, 2, 1.2, '#ffffff', null);
    P.path('M0 14L0 19M0 19Q-6 25 -11 20M0 19Q6 25 11 20', null);
    P.blush(25, 10, '#ff9d86');
  },
  fox(P) {
    P.flip(() => {
      P.path('M-34 -4L-34 -42Q-22 -38 -8 -24Z', '#f07a2c');
      P.path('M-29 -14L-29 -33Q-22 -29 -15 -23Z', '#4a2f33', null);
    });
    P.path('M-36 -2C-30 -30 30 -30 36 -2C38 12 20 30 0 37C-20 30 -38 12 -36 -2Z', '#ff8a3a');
    P.path('M-36 0C-26 2 -14 4 -8 12L0 20L8 12C14 4 26 2 36 0C36 14 20 30 0 37C-20 30 -36 14 -36 0Z', '#fff8ee', null);
    P.path('M-36 -2C-30 -30 30 -30 36 -2C38 12 20 30 0 37C-20 30 -38 12 -36 -2Z', null);
    P.dot(13, -4, 5.2);
    P.path('M10 -11Q16 -14 20 -9M-10 -11Q-16 -14 -20 -9', null, LN, 2);
    P.el(0, 19, 6, 4.8, '#33262c', null).el(-2, 17.4, 1.7, 1.1, '#ffffff', null);
    P.path('M0 23Q-3 29 -9 26M0 23Q3 29 9 26', null);
    P.blush(23, 8, '#ffb09a');
  },
  wolf(P) {
    P.flip(() => {
      P.path('M-32 -8L-30 -44Q-18 -38 -8 -24Z', '#7f8ba0');
      P.path('M-27 -18L-26 -34Q-19 -30 -14 -24Z', '#ffc2c8', null);
    });
    P.path(
      'M-33 -6C-28 -32 28 -32 33 -6L40 4L33 8L37 18L27 20C20 32 10 38 0 38C-10 38 -20 32 -27 20L-37 18L-33 8L-40 4Z',
      '#8f9cb3',
    );
    P.path(
      'M0 -10C-6 -14 -22 -14 -24 -4C-24 4 -18 6 -17 14C-16 28 -8 34 0 34C8 34 16 28 17 14C18 6 24 4 24 -4C22 -14 6 -14 0 -10Z',
      '#eef2f7',
      null,
    );
    P.eye(12, -4, 6, [0, 0.8]);
    P.path('M-21 -13L-7 -9M21 -13L7 -9', null, LN, 3.2);
    P.el(0, 11, 7, 5.2, '#33262c', null).el(-2, 9.4, 2, 1.2, '#ffffff', null);
    P.path('M0 16L0 20Q-8 27 -14 20M0 20Q8 27 14 20', null);
    P.path('M-11 22.500L-9 28.500L-6 23.600M11 22.500L9 28.500L6 23.600', '#ffffff', LN, 1.8);
  },
  rooster(P) {
    P.path('M-16 -14C-21 -36 -9 -42 -5 -33C-4 -45 8 -45 7 -33C12 -41 23 -35 16 -14Z', '#ef4136');
    P.path('M-31 8C-32 -34 32 -34 31 8C31 30 18 39 0 39C-18 39 -31 30 -31 8Z', '#fffaf0');
    P.path(
      'M-31 14C-22 22 -18 14 -12 24C-6 16 6 16 12 24C18 14 22 22 31 14C29 32 16 39 0 39C-16 39 -29 32 -31 14Z',
      '#ff9d3a',
      null,
    ).path('M-31 8C-32 -34 32 -34 31 8C31 30 18 39 0 39C-18 39 -31 30 -31 8Z', null);
    P.dot(13, -8, 5.4);
    P.path('M-8 10C-12 24 -2 28 0 20C2 28 12 24 8 10Z', '#ef4136');
    P.path('M-11 2Q0 -8 11 2Q4 15 0 15Q-4 15 -11 2Z', '#ffc233');
    P.path('M-11 2Q0 7 11 2', null, LN, 2);
    P.blush(21, 4);
  },
  goose(P) {
    P.path('M-17 44C-20 22 -14 14 -15 0L15 0C14 14 20 22 17 44Z', '#ffffff');
    P.path('M-26 -8C-28 -40 28 -40 26 -8C25 8 14 14 0 14C-14 14 -25 8 -26 -8Z', '#ffffff');
    P.dot(13, -15, 5.2);
    P.path('M-15 -2C-12 -12 -6 -10 0 -12C6 -10 12 -12 15 -2C18 12 9 21 0 21C-9 21 -18 12 -15 -2Z', '#ff8a24');
    P.el(0, -12, 7.4, 6, '#ffa648');
    P.path('M-14 4Q-7 10 0 7Q7 10 14 4', null, LN, 2.4);
    P.both(4.2, -1.5, 1.5, 1.8, '#a3480f', null);
    P.blush(20, -3, '#ffb3bd');
    P.path('M-8 30Q-3 34 -8 38M8 30Q3 34 8 38', null, '#c9d3dc', 2.2);
  },
  duck(P) {
    P.path('M-8 -20Q-11 -42 0 -36Q9 -45 8 -20Z', '#ffdf4d');
    P.path('M-34 6C-35 -38 35 -38 34 6C34 30 20 38 0 38C-20 38 -34 30 -34 6Z', '#ffe14f');
    P.dot(14, -7, 5.4);
    P.path('M-19 8C-14 -1 -6 2 0 0C6 2 14 -1 19 8C24 20 10 24 0 24C-10 24 -24 20 -19 8Z', '#ff9331');
    P.path('M-19 10Q-8 17 0 14Q8 17 19 10', null, LN, 2.4);
    P.both(4, 5.5, 1.5, 1.8, '#a34f12', null);
    P.blush(25, 6, '#ffac5c');
  },
  mouse(P) {
    P.both(27, -18, 17, 17, '#a7adbd').both(27, -17, 11, 11, '#ffc3cf', null);
    P.path('M-29 4C-29 -28 29 -28 29 4C29 20 14 37 0 38C-14 37 -29 20 -29 4Z', '#c3c9d6');
    P.path('M-18 18C-18 6 18 6 18 18C14 30 6 35 0 36C-6 35 -14 30 -18 18Z', '#f4f5f8', null);
    P.dot(12, -3, 5.4);
    P.el(0, 16, 5.4, 4.6, '#ff7d9a', LN, 2);
    P.path('M0 21Q-2 26 -7 25M0 21Q2 26 7 25', null);
    P.path('M-3 26L-3 32L3 32L3 26', '#ffffff', LN, 2);
    P.path('M-18 16L-40 11M-18 20L-39 23M18 16L40 11M18 20L39 23', null, LN, 1.7);
    P.blush(21, 9);
  },
  owl(P) {
    P.flip(() => P.path('M-31 -10C-38 -30 -34 -42 -30 -42C-26 -34 -16 -32 -6 -28Z', '#8a5f42'));
    P.path('M-34 4C-35 -36 35 -36 34 4C34 30 20 39 0 39C-20 39 -34 30 -34 4Z', '#a77750');
    P.path('M-20 20C-20 12 20 12 20 20C20 34 10 38 0 38C-10 38 -20 34 -20 20Z', '#f2d7ae', null);
    for (const [a, b] of [
      [-9, 23],
      [0, 26],
      [9, 23],
      [-5, 32],
      [5, 32],
    ])
      P.path(`M${a - 4} ${b}Q${a} ${b + 5} ${a + 4} ${b}`, null, '#b07d52', 2.2);
    P.both(14.5, -5, 15, 15, '#ffe9c6', LN, 2.4);
    P.eye(14, -5, 9, [0, 0]);
    P.path('M-6 4L6 4L0 15Z', '#ffb02e', LN, 2.2);
    P.path('M-12 -23Q0 -12 12 -23', null, LN, 3);
  },
  zebra(P) {
    P.flip(() => {
      P.path('M-17 -26L-22 -46Q-10 -42 -6 -28Z', '#ffffff');
      P.path('M-16 -30L-19 -40Q-12 -37 -10 -30Z', '#ffc4cf', null);
    });
    P.path('M-24 -10C-25 -36 25 -36 24 -10C23 4 19 12 20 22C22 43 -22 43 -20 22C-19 12 -23 4 -24 -10Z', '#ffffff');
    P.path(
      'M-23 -17Q-15 -16 -11 -21M-22 6Q-14 6 -10 2M-20 14Q-13 14 -9 9M23 -17Q15 -16 11 -21M22 6Q14 6 10 2M20 14Q13 14 9 9M-5 -8L0 -2L5 -8M-4 1L0 6L4 1',
      null,
      '#34303c',
      4.2,
    );
    P.path('M-22 27C-24 16 -10 16 0 16C10 16 24 16 22 27C22 43 -22 43 -22 27Z', '#5a5363');
    P.both(9, 25, 3, 3.8, '#2b2230', null);
    P.path('M-9 33Q0 38 9 33', null, '#2b2230', 2.6);
    P.dot(15, -8, 5.4);
    P.path('M-9 -30L-10 -44Q-4 -40 -3 -46Q2 -40 5 -45Q6 -38 10 -42L9 -29Q0 -16 -9 -30Z', '#34303c');
    P.blush(16, 10);
  },
};
export const BEASTS = [
  'cat',
  'dog',
  'cow',
  'pig',
  'frog',
  'lion',
  'elephant',
  'panda',
  'bunny',
  'hippo',
  'penguin',
  'monkey',
  'giraffe',
  'croc',
  'sheep',
  'horse',
  'tiger',
  'bear',
  'fox',
  'wolf',
  'rooster',
  'duck',
  'goose',
  'mouse',
  'owl',
  'zebra',
];
const RIM = {
  cat: '#ff8a3c',
  unicorn: '#a77be0',
  hippo: '#8c7fe0',
  dog: '#e5533f',
  frog: '#55b63a',
  elephant: '#4d8fd1',
  pig: '#ff7fa8',
  bunny: '#3fbfa0',
  lion: '#f5b21a',
  penguin: '#2f8fe0',
  panda: '#58a83c',
  giraffe: '#e89a1c',
  croc: '#2f9e58',
  cow: '#ff6f91',
  sheep: '#7d8fe0',
  horse: '#c8733a',
  monkey: '#f0883a',
  tiger: '#f26a1b',
  bear: '#b5764a',
  fox: '#ef5a3a',
  wolf: '#5f7fc0',
  rooster: '#e8382f',
  duck: '#f7b500',
  goose: '#4aa8d8',
  mouse: '#9a8fd8',
  owl: '#3f9fb0',
  zebra: '#4a4560',
};
export const rim = (k) => RIM[k];
export function face(x, k, cx, cy, s) {
  x.save();
  x.translate(cx, cy);
  x.scale(s / 100, s / 100);
  A[k](pen(x));
  x.restore();
}

export const LABELS = [
  ['hippo', ['БЕГЕМОТ', 'HIPPO'], ['зубная паста', 'toothpaste'], '#ffffff', '#7a6fd0'],
  ['cat', ['УСАТЫЙ', 'MEOW'], ['сметана', 'sour cream'], '#fff2c9', '#e0622a'],
  ['horse', ['ИГО-ГО', 'NEIGH'], ['овсянка', 'oatmeal'], '#ffe3f1', '#a24fc4'],
  ['frog', ['КВА-КВА', 'RIBBIT'], ['компот', 'juice'], '#e9ffd2', '#3c8f2a'],
  ['cow', ['МУ-МУ', 'MOO'], ['молоко', 'milk'], '#dff3ff', '#d83c68'],
  ['elephant', ['ХОБОТОК', 'TRUNK'], ['арахис', 'peanuts'], '#fff6df', '#3f6ea3'],
  ['penguin', ['ЛЬДИНКА', 'ICY'], ['мороженое', 'ice cream'], '#e3f6ff', '#26508c'],
  ['pig', ['ХРЮША', 'OINK'], ['клубника', 'strawberry'], '#ffe6ee', '#cf3f71'],
  ['bunny', ['МОРКОВИН', 'BUNNY'], ['морковка', 'carrots'], '#fff1dc', '#e2701a'],
  ['lion', ['ЦАРЬ', 'KING'], ['печенье', 'cookies'], '#fff0bf', '#b9601a'],
  ['panda', ['БАМБУК', 'BAMBOO'], ['макароны', 'noodles'], '#eaffdf', '#2f7d3a'],
  ['monkey', ['УА-УА', 'OOH-AAH'], ['бананы', 'bananas'], '#fff3c4', '#a8402c'],
];
export function labelAtlas(L = 1, w = 640, h = 260) {
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 6;
  const x = c.getContext('2d');
  LABELS.forEach(([k, T, S, bg, col], i) => {
    const t = T[L],
      s = S[L];
    const a = (i % 2) * w,
      b = Math.floor(i / 2) * h;
    x.save();
    x.beginPath();
    x.rect(a, b, w, h);
    x.clip();
    x.fillStyle = bg;
    x.fillRect(a, b, w, h);
    x.globalAlpha = 0.55;
    x.fillStyle = '#ffffff';
    const n = 18,
      X = a + h * 0.52,
      Y = b + h * 0.5;
    for (let q = 0; q < n; q += 2) {
      x.beginPath();
      x.moveTo(X, Y);
      x.arc(X, Y, w, (q / n) * 6.283, ((q + 1) / n) * 6.283);
      x.fill();
    }
    x.globalAlpha = 1;
    x.fillStyle = col;
    x.fillRect(a, b, w, h * 0.055);
    x.fillRect(a, b + h * 0.945, w, h * 0.055);
    x.beginPath();
    x.arc(X, Y, h * 0.41, 0, 7);
    x.fillStyle = '#ffffff';
    x.fill();
    x.lineWidth = h * 0.025;
    x.strokeStyle = col;
    x.stroke();
    face(x, k, X, Y + h * 0.01, h * 0.7);
    x.lineJoin = 'round';
    x.textAlign = 'center';
    x.fillStyle = col;
    const W = w - h * 1.06,
      Q = a + h * 1.0 + W / 2;
    let f = h * 0.36;
    x.font = `900 ${f}px "Arial Black",Arial,sans-serif`;
    const m = x.measureText(t).width;
    if (m > W * 0.94) x.font = `900 ${(f *= (W * 0.94) / m)}px "Arial Black",Arial,sans-serif`;
    x.lineWidth = h * 0.05;
    x.strokeStyle = '#ffffff';
    x.strokeText(t, Q, b + h * 0.54);
    x.fillText(t, Q, b + h * 0.54);
    f = h * 0.15;
    x.font = `700 ${f}px Arial,sans-serif`;
    const m2 = x.measureText(s).width;
    if (m2 > W * 0.94) x.font = `700 ${(f * W * 0.94) / m2}px Arial,sans-serif`;
    x.fillText(s, Q, b + h * 0.77);
    x.restore();
  });
  return c;
}

export function cubeAtlas(q = 300) {
  const c = document.createElement('canvas');
  c.width = q * 5;
  c.height = q * 6;
  const x = c.getContext('2d');
  BEASTS.forEach((k, i) => {
    const a = (i % 5) * q,
      b = Math.floor(i / 5) * q;
    x.save();
    x.beginPath();
    x.rect(a, b, q, q);
    x.clip();
    x.fillStyle = '#ffffff';
    x.fillRect(a, b, q, q);
    x.lineWidth = q * 0.034;
    x.strokeStyle = rim(k);
    x.beginPath();
    x.roundRect(a + q * 0.07, b + q * 0.07, q * 0.86, q * 0.86, q * 0.12);
    x.stroke();
    face(x, k, a + q / 2, b + q * 0.51, q * 0.8);
    x.restore();
  });
  return c;
}
