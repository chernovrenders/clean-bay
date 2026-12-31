// The rubbish press: a big friendly machine with a hopper on top, a ram that comes down behind glass and a hatch the cube slides out of.
import { THREE, MAT, Build, poly, ext, box, cyl, lathe, ball, tube, torus, rr } from './kit.js';
const HP = Math.PI / 2;
// where they stand on every map: x, z and the side the hatch looks to
export const PRESS_AT = {
  town: [
    [-27, 20.6, 0],
    [109, 20.6, 0],
    [-9.4, 178, 1.571],
  ],
  farm: [
    [10, -8, -1.571],
    [-25.6, 179.5, -3.01],
  ],
  mount: [
    [-27, 20.6, 0],
    [204.5, -40, -1.571],
  ],
  space: [
    [-22, -20.6, 3.1416],
    [103, 20.6, 0],
    [39, 177.4, 3.1416],
  ],
};
// nothing grows where a press stands
export const offPress = (k, x, z, r = 2.7) => !PRESS_AT[k].some((p) => Math.hypot(p[0] - x, p[1] - z) < r);
export function makePress(cosmic) {
  const M = cosmic ? '#5d4fc0' : '#8a5cf0',
    M2 = cosmic ? '#7a6be0' : '#a684ff',
    Y = cosmic ? '#7dfff0' : '#ffc21f',
    W = '#fffaf0',
    D = '#3b3f56',
    nz = cosmic ? 'neon' : 'gloss';
  const g = new THREE.Group(),
    b = new Build(),
    H = 1.85;
  b.add(box(3.7, 0.2, 2.9, 0.09, 3), '#cfc8e6', [0, 0.06, 0]).add(box(3.3, 0.34, 2.5, 0.1, 3), D, [0, 0.3, 0]);
  // two shoulders with the chamber between them
  for (const s of [1, -1]) {
    b.add(box(0.86, 2.85, 2.1, 0.2, 5), [M, M2], [s * 1.1, 1.86, 0]);
    b.add(box(0.12, 2.1, 1.3, 0.05, 3), Y, [s * 1.54, 1.8, 0]);
    for (const y of [0.95, 1.8, 2.65]) b.add(cyl(0.075, 0.075, 0.06, 20, 0.015), W, [s * 1.61, y, 0], [0, 0, HP]);
  }
  b.add(box(1.5, 2.55, 0.22, 0.06, 3), [M, M2], [0, 1.7, -0.9])
    .add(box(1.42, 0.16, 1.9, 0.05, 3), '#565b78', [0, 0.54, 0])
    .add(box(1.36, 2.2, 0.04, 0.01), '#2a2d44', [0, 1.7, -0.78]);
  b.add(box(3.3, 0.48, 2.3, 0.2, 5), Y, [0, 3.36, -0.02]); // the head
  // hopper
  const hop = new THREE.Shape();
  b.add(
    lathe(
      [
        [0.5, 0],
        [0.56, 0],
        [0.98, 0.62],
        [1.02, 0.64],
        [1.02, 0.74],
        [0.94, 0.74],
        [0.9, 0.64],
        [0.46, 0.02],
      ],
      48,
    ),
    ['#ff8a4a', '#ffb06a'],
    [0, 3.55, 0],
  )
    .add(torus(0.98, 0.055, 6.2832, 56, 12), W, [0, 4.27, 0], [HP, 0, 0])
    .add(cyl(0.47, 0.47, 0.04, 40, 0.01), '#2a2d44', [0, 3.62, 0], 0, 1, 'matte');
  // eyes and a smile
  for (const s of [1, -1])
    b.add(ball(0.25, 4), '#ffffff', [s * 0.52, 3.42, 1.12], 0, [1, 1.1, 0.55], 'gloss')
      .add(ball(0.125, 3), '#22252c', [s * 0.5, 3.41, 1.235], 0, [1, 1.1, 0.5], 'gloss')
      .add(ball(0.04, 2), '#ffffff', [s * 0.5 + 0.05, 3.47, 1.3]);
  b.add(
    tube(
      [
        [-0.26, 3.24, 1.15],
        [-0.1, 3.17, 1.17],
        [0.1, 3.17, 1.17],
        [0.26, 3.24, 1.15],
      ],
      0.032,
      12,
      24,
    ),
    '#22252c',
  );
  // window frame, table, side pipes, lamps
  for (const s of [1, -1])
    b.add(box(0.1, 1.62, 0.12, 0.04, 3), W, [s * 0.7, 2.25, 0.98]).add(
      ball(0.11, 3),
      cosmic ? '#ff6fae' : '#ff5f5a',
      [s * 1.1, 3.72, 0.72],
      0,
      1,
      nz,
    );
  b.add(box(1.5, 0.12, 0.12, 0.04, 3), W, [0, 3.04, 0.98]).add(box(1.5, 0.12, 0.12, 0.04, 3), W, [0, 1.46, 0.98]);
  b.add(box(1.3, 0.1, 1.15, 0.04, 3), '#dfe5ec', [0, 0.56, 1.55], 0, 1, 'metal').add(
    box(1.42, 0.16, 0.14, 0.05, 3),
    Y,
    [0, 0.54, 2.12],
  );
  for (const s of [1, -1])
    b.add(cyl(0.06, 0.06, 0.44, 16), D, [s * 0.54, 0.3, 1.98]).add(
      tube(
        [
          [s * 1.1, 3.0, -1.05],
          [s * 1.12, 3.0, -1.3],
          [s * 1.12, 1.2, -1.3],
          [s * 1.1, 1.2, -1.02],
        ],
        0.075,
        14,
        40,
      ),
      '#dfe5ec',
      0,
      0,
      1,
      'metal',
    );
  for (let i = 0; i < 6; i++)
    b.add(box(0.34, 0.05, 0.16, 0.015, 1), i % 2 ? '#ffffff' : '#ff5f5a', [-1.42 + i * 0.57, 0.485, 1.255]);
  // the recycling arrow on both sides
  g.add(b.mesh());
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.5), MAT.glass);
  gl.position.set(0, 2.25, 1.0);
  g.add(gl);
  const ram = new Build();
  ram
    .add(box(1.26, 0.26, 1.44, 0.07, 4), '#ff8a4a', [0, 2.86, 0.04])
    .add(box(1.28, 0.07, 1.46, 0.02, 2), '#dfe5ec', [0, 2.72, 0.04], 0, 1, 'metal');
  const rm = ram.mesh();
  g.add(rm);
  const rd = new Build();
  for (const s of [1, -1]) rd.add(cyl(0.1, 0.1, 1, 26), '#dfe5ec', [s * 0.34, -0.5, 0.04], 0, 1, 'metal');
  const rod = rd.mesh();
  rod.position.y = 3.3;
  g.add(rod);
  const set = (y) => {
    rm.position.y = y;
    rod.scale.y = 3.3 - 2.95 - y;
  };
  set(0); // rods hide in the head
  const pl = new Build(),
    C = ['#4aa8e0', '#ffcf3f', '#ef5b4c', '#5cc36a', '#a77be0', '#ff8fb0', '#f4ead5'];
  for (let i = 0; i < 70; i++) {
    const x = rr(-0.52, 0.52),
      y = rr(0.08, H - 0.08),
      z = rr(-0.6, 0.66);
    pl.add(
      i % 2 ? box(rr(0.16, 0.28), rr(0.14, 0.24), rr(0.16, 0.26), 0.03, 2) : ball(rr(0.1, 0.15), 2),
      C[i % 7],
      [x, y, z],
      [rr(0, 6), rr(0, 6), rr(0, 6)],
    );
  }
  const pile = pl.mesh();
  pile.position.y = 0.62;
  pile.scale.y = 0.001;
  g.add(pile);
  const door = new THREE.Group();
  door.position.set(0, 1.4, 0.98);
  g.add(door);
  door.add(
    new Build()
      .add(box(1.3, 0.8, 0.1, 0.05, 4), Y, [0, -0.4, 0])
      .add(
        ext(
          poly(
            [
              [-0.22, -0.14],
              [0.22, -0.14],
              [0, 0.24],
            ],
            0.04,
          ),
          0.03,
          0.01,
          2,
        ),
        M,
        [0, -0.42, 0.06],
      )
      .mesh(),
  );
  g.userData = { set, pile, door, H };
  return g;
}
