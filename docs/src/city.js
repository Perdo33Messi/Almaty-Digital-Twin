'use strict';
// Batch city geometry into 960 m blocks and animate illustrative traffic.
const swatches = [
    0xddd3bb, 0xeadbc0, 0xecdfcd, 0xd5cfc4, 0xc7bab0, 0xdfd2bf, 0xdecbb4, 0xcfcfcc, 0xcbb69e, 0xddbb99,
    0xacadb1, 0xefe3db, 0xbdafb0, 0xd7d4cd, 0xc2b29b, 0xecdcc1,
  ],
  roofs = [
    0x9b9287, 0xa6a29b, 0x9b9995, 0xaea69b, 0xaaa7a0, 0xd3cdbd, 0xd3cac0, 0x848686, 0x8b8b83, 0xc5bbae,
    0x6a7578, 0xc6bfaf, 0x8c6660, 0xbab3aa,
  ],
  slopes = [
    0x834130, 0x94503f, 0x874138, 0x576973, 0x538084, 0x8f8f81, 0x547169, 0x949185, 0x79463e, 0x6f8180,
    0x8a8580, 0x4e5864,
  ];
class Batch {
  constructor() {
    this.a = [];
    this.idx = [];
    this.ranges = [];
    this.tag = 3;
    this.k = 0.03;
  }
  point(x, y, z, nx, ny, nz, u, v, mode, c) {
    this.a.push(
      x,
      y,
      z,
      nx,
      ny,
      nz,
      u,
      v,
      mode + this.k,
      this.tag,
      ((c >> 16) & 255) / 255,
      ((c >> 8) & 255) / 255,
      (c & 255) / 255,
    );
  }
  wall(x, z, x2, z2, lo, hi, c, mode = 6, side = 1) {
    let l = dist(x2 - x, z2 - z);
    if (l < 0.015) return;
    let nx = ((z - z2) / l) * side,
      nz = ((x2 - x) / l) * side,
      n = this.a.length / 13,
      W = Math.max(1, Math.round(l / (mode === 2 ? 2.48 : 3.35))),
      H = Math.max(1, Math.round((hi - lo) / 3.17));
    this.point(x, lo, z, nx, 0, nz, 0, -0.39, mode, c);
    this.point(x2, lo, z2, nx, 0, nz, W, -0.39, mode, c);
    this.point(x, hi, z, nx, 0, nz, 0, H, mode, c);
    this.point(x2, hi, z2, nx, 0, nz, W, H, mode, c);
    this.idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  tri(a, b, c, color, mode = 6) {
    let n = this.a.length / 13,
      ax = b[0] - a[0],
      ay = b[1] - a[1],
      az = b[2] - a[2],
      bx = c[0] - a[0],
      by = c[1] - a[1],
      bz = c[2] - a[2],
      nx = ay * bz - az * by,
      ny = az * bx - ax * bz,
      nz = ax * by - ay * bx,
      s = 1 / (dist(nx, ny, nz) || 1);
    if (ny < -0.0001) s = -s;
    for (let p of [a, b, c])
      this.point(...p, nx * s, ny * s, nz * s, p[0] * 0.36, p[2] * 0.36, mode, color);
    this.idx.push(n, n + 1, n + 2);
  }
  box(x, y, z, w, h, d, color, mode = 6, r = 0) {
    let pts = [];
    let a = cos(r),
      b = sin(r);
    for (let [u, v] of [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ])
      pts.push([x + a * u - b * v, y + h, z + a * v + b * u]);
    for (let i = 0; i < 4; i++) {
      let p = pts[i],
        q = pts[(i + 1) % 4];
      this.wall(p[0], p[2], q[0], q[2], y, y + h, color, mode, -1);
    }
    this.tri(pts[0], pts[1], pts[2], color);
    this.tri(pts[0], pts[2], pts[3], color);
  }
  drum(x, y, z, r1, r2, h, color, n = 20, mode = 6, rot = 0) {
    for (let i = 0; i < n; i++) {
      let a = rot + (i * 2 * PI) / n,
        b = a + (2 * PI) / n,
        u = [x + cos(a) * r1, y, z + sin(a) * r1],
        v = [x + cos(b) * r1, y, z + sin(b) * r1],
        w = [x + cos(a) * r2, y + h, z + sin(a) * r2],
        q = [x + cos(b) * r2, y + h, z + sin(b) * r2];
      if (Math.abs(r1 - r2) < 0.001) this.wall(u[0], u[2], v[0], v[2], y, y + h, color, mode, -1);
      else {
        this.tri(u, w, v, color, mode);
        this.tri(v, w, q, color, mode);
      }
      this.tri([x, y + h, z], w, q, color, mode);
      if (r2 > r1) this.tri([x, y, z], u, v, color, mode);
    }
  }
  mesh() {
    if (!this.a.length) return null;
    let geom = new T.BufferGeometry(),
      buf = new T.InterleavedBuffer(new Float32Array(this.a), 13);
    for (let [key, size, offset] of [
      ['position', 3, 0],
      ['normal', 3, 3],
      ['fac', 4, 6],
      ['paint', 3, 10],
    ])
      geom.setAttribute(key, new T.InterleavedBufferAttribute(buf, size, offset));
    geom.setIndex(this.idx);
    geom.computeBoundingSphere();
    let obj = new T.Mesh(geom, wallMat);
    obj.userData.ranges = this.ranges;
    return obj;
  }
}
function buildBlock(b) {
  const batch = new Batch();
  for (let a of b.houses) {
    const { id, h, base, p, x, z, f, seed: r } = a;
    if (
      (dist(x - 2489.3, z - 1891.1) < 15 && h > 36) ||
      (id >= 1456470529 && id <= 1456470537) ||
      id === 171504550 ||
      id === 50648292 ||
      id === 53280121
    )
      continue;
    let hotel = x > 919 && x < 954 && z > 99 && z < 156 && h > 74;
    let deck = height(x, z),
      floor = deck + base,
      hi = deck + h,
      lo = floor - (base ? 0 : 1.4);
    let model = f & 3,
      level = (f >> 2) & 3,
      N = p.length / 2;
    let mode = model === 2 || (h > 64 && model !== 3) ? 2 : model === 3 ? 6 : 0;
    if (hotel) mode = base > 75 || (h > 95 && N < 20) ? 6 : 3;
    let tile = roofs[Math.floor(((r * 71) % 1) * roofs.length)],
      paint = swatches[Math.floor(r * swatches.length)];
    if (mode === 2) {
      paint = 0xa3b5bc;
      tile = 0xa9a9a7;
    }
    if (hotel) {
      paint = mode === 3 ? 0xf2ddbc : 0xd3a34e;
      tile = 0xc89743;
    }
    if (model === 1) tile = slopes[Math.floor(((r * 42) % 1) * slopes.length)];
    if (h < 4) mode = 6;
    let area = 0,
      pt = [],
      stride = 0,
      maxlen = 0;
    for (let i = 0; i < p.length; i += 2) {
      let j = (i + 2) % p.length;
      area += p[i] * p[j + 1] - p[i + 1] * p[j];
      let l = dist(p[i] - p[j], p[i + 1] - p[j + 1]);
      if (l > maxlen) {
        maxlen = l;
        stride = i;
      }
      pt.push(new V2(p[i], p[i + 1]));
      if (!base) lo = Math.min(lo, height(p[i], p[i + 1]) - 0.48);
    }
    const pitch = model === 1 && N === 4 && Math.abs(area) > 38,
      top = hi - (pitch ? Math.min(2.4, h * 0.306) : 0);
    batch.k = r * 0.93;
    batch.tag = level;
    for (let i = 0; i < p.length; i += 2) {
      let j = (i + 2) % p.length;
      batch.wall(p[i], p[i + 1], p[j], p[j + 1], lo, top, paint, mode, area > 0 ? -1 : 1);
    }
    if (pitch) {
      let q = stride / 2,
        A = pt[q],
        B = pt[(q + 1) % 4],
        C = pt[(q + 2) % 4],
        D = pt[(q + 3) % 4],
        a = [A.x, top, A.y],
        d = [D.x, top, D.y],
        bb = [B.x, top, B.y],
        c = [C.x, top, C.y];
      let g = [(A.x + D.x) * 0.42 + (B.x + C.x) * 0.08, hi, (A.y + D.y) * 0.42 + (B.y + C.y) * 0.08],
        j = [2 * x - g[0], hi, 2 * z - g[2]];
      for (let tri of [
        [a, bb, g],
        [bb, j, g],
        [bb, c, j],
        [c, d, j],
        [d, g, j],
        [a, d, g],
      ])
        batch.tri(...tri, tile, 5);
    } else {
      let i0 = batch.a.length / 13;
      for (let u of pt) batch.point(u.x, hi, u.y, 0, 1, 0, u.x / 5, u.y / 4, 4, tile);
      let triangles = T.ShapeUtils.triangulateShape(pt, []);
      for (let tr of triangles) batch.idx.push(tr[0] + i0, tr[1] + i0, tr[2] + i0);
      if (!hotel && h > 11 && h < 76 && Math.abs(area) > 290 && N > 4 && N < 26 && base === 0) {
        for (let j = 0; j < Math.min(N, 7); j += 2) {
          let pt1 = pt[j],
            pt2 = pt[(j + 1) % N],
            u = lerp(pt1.x, pt2.x, 0.55),
            v = lerp(pt1.y, pt2.y, 0.55),
            rot = Math.atan2(pt2.y - pt1.y, pt2.x - pt1.x);
          if (dist(u - x, v - z) < 45 && dist(pt1.x - pt2.x, pt1.y - pt2.y) > 7)
            batch.box(lerp(u, x, 0.265), hi, lerp(v, z, 0.265), 2.5, 1.05, 1.3, 0x857d70, 6, rot);
        }
      }
      if (!hotel && h > 12 && N === 4 && Math.abs(area) > 435 && base === 0) {
        let r2 = Math.atan2(pt[1].y - pt[0].y, pt[1].x - pt[0].x);
        batch.box(x, hi, z, Math.min(6, maxlen * 0.24), 1.1 + r, 3.2, 0xb6aaa0, 6, r2);
        batch.box(x + 0.45, hi + 1.1 + r, z, 1.25, 0.47, 1.4, 0x6d716e, 6, r2);
      }
    }
    batch.ranges.push([batch.idx.length / 3, a]);
  }
  const mesh = batch.mesh();
  if (mesh) {
    cityRoot.add(mesh);
    b.mesh = mesh;
  } else b.mesh = false;
}
function forests(b) {
  const a = b.trees,
    ar = new Float32Array(a.length),
    jitter = new Float32Array(a.length / 4);
  if (!a.length) {
    b.grove = false;
    return;
  }
  for (let i = 0; i < a.length; i += 4) {
    ar[i] = a[i];
    ar[i + 1] = height(a[i], a[i + 1]) - 0.23;
    ar[i + 2] = a[i + 1];
    ar[i + 3] = a[i + 2];
    jitter[i / 4] = a[i + 3];
  }
  let g = new T.InstancedBufferGeometry(),
    sprite = new T.PlaneGeometry(1, 1);
  g.index = sprite.index;
  g.attributes.position = sprite.attributes.position;
  g.attributes.uv = sprite.attributes.uv;
  g.setAttribute('instance', new T.InstancedBufferAttribute(ar, 4));
  g.setAttribute('entropy', new T.InstancedBufferAttribute(jitter, 1));
  g.instanceCount = jitter.length;
  g.boundingSphere = new T.Sphere(new V3(b.cx, height(b.cx, b.cz), b.cz), 880);
  let trees = (b.grove = new T.Mesh(g, treeMat));
  trees.renderOrder = 1;
  cityRoot.add(trees);
}
function buildSpecial() {
  const a = new Batch();
  let x = 2489.3,
    z = 1891.1,
    y = height(x, z);
  let steel = 0xe2e3df,
    blue = 0x516273,
    red = 0xc85940,
    gold = 0xeebe5b;
  a.tag = 0;
  for (let [b, r1, r2, l, c] of [
    [-5, 14, 11, 9, steel],
    [4, 11, 6.7, 115, 0xbcbab0],
    [119, 7.8, 7.8, 43, steel],
    [122, 10, 10, 5, blue],
    [128, 7, 6, 46, 0xced4d3],
    [156, 8.2, 9, 6, red],
    [162, 10, 10, 11, blue],
    [173, 10.5, 7.8, 6, steel],
    [179, 6, 4.5, 52, steel],
    [230, 5.6, 4, 12, red],
    [241, 3.9, 2.5, 46, steel],
    [284, 3.2, 2.1, 14, red],
    [298, 2.2, 0.8, 73.5, steel],
  ])
    a.drum(x, y + b, z, r1, r2, l, c);
  for (let i = 0; i < 15; i++)
    a.drum(
      x,
      y + 181 + 12.2 * i,
      z,
      Math.max(1.04, 6 - i * 0.35),
      Math.max(1, 6 - i * 0.35),
      5.9,
      i % 2 ? steel : red,
      12,
    );
  for (let k = 0; k < 4; k++)
    a.drum(
      x,
      y + 123 + k * 52,
      z,
      k === 0 ? 10.4 : k === 1 ? 11 : 4.8,
      k === 0 ? 10.4 : k === 1 ? 11 : 4.8,
      1.7,
      0xe9b379,
      18,
      7,
    );
  for (let i = 0; i < 5; i++) a.drum(x, y + 160.5 + 4 * i, z, 10.6, 10.6, 0.75, steel, 20);
  a.drum(x, y + 371, z, 1.45, 1.1, 1.5, 0xff6344, 8, 7);
  a.tag = 3;
  a.ranges.push([
    a.idx.length / 3,
    { id: 12220661357, node: true, name: '阔克托别电视塔', x, z, h: 371.5, base: 0, f: 0 },
  ]);
  // Crown of Hotel Kazakhstan
  x = 935.7;
  z = 127.35;
  y = height(x, z);
  for (let j = 0; j < 44; j++) {
    let l = (PI * 2 * j) / 44;
    let b = x + 11.65 * cos(l) + 2.2 * sin(l),
      d = z + 20.6 * sin(l) - 1.2 * cos(l);
    a.drum(b, y + 89, d, 1.72, 0.155, 11.5 + sin(2 * l) * 0.6, 0xf5c363, 6);
  }
  a.ranges.push([
    a.idx.length / 3,
    { id: 1272215124, name: '哈萨克斯坦酒店 · 冠顶', x, z, h: 101, base: 0, f: 8 },
  ]);
  x = 1077.7;
  z = 309.9;
  y = height(x, z);
  a.box(x, y - 3, z, 116, 18, 86, 0x819dab, 2, -0.129);
  a.box(x, y + 14.6, z, 125, 2.95, 96, 0xc6b597, 6, -0.129);
  for (let i = 0; i < 21; i++)
    a.box(x - 1.79 + 0.573 * (i - 10), y + 17.5, z + 4.46 * (i - 10), 128, 0.8, 2.27, 0xd9cdbb, 6, -0.129);
  a.ranges.push([a.idx.length / 3, { id: 53280121, name: '共和国宫', x, z, h: 18.3, base: 0, f: 8 }]);
  // Ascension Cathedral. Main volume, gilded onion domes, bell tower, cornices and crosses.
  x = 537;
  z = -1405;
  y = height(x, z);
  let ochre = 0xffc359,
    brick = 0xb73e2c,
    cream = 0xfff3d8,
    emerald = 0x297066,
    deep = 0x174242,
    navy = 0x24364b;
  let rot = -0.105;
  function frame(x, z, w, d, b, h, c, m = 6) {
    a.box(x, y + b, z, w, h, d, c, m, rot);
  }
  function towerDrum(x, z, b, r, h, c, n = 12) {
    a.drum(x, y + b, z, r, r, h, c, n, 6, rot);
    for (let i = 0; i < n; i++) {
      let q = ((i + 0.5) * PI * 2) / n + rot,
        t = r * cos(PI / n),
        u = x + t * cos(q),
        v = z + t * sin(q),
        w = 2 * r * sin(PI / n);
      for (let [dw, dh, th, pad, c] of [
        [0.77, 0.88, 0.17, 0.035, cream],
        [0.51, 0.73, 0.16, 0.098, navy],
        [0.055, 0.75, 0.18, 0.17, 0xd6c9aa],
        [0.52, 0.034, 0.177, 0.177, cream],
      ])
        a.box(u + pad * cos(q), y + b + (h * (1 - dh)) / 2, v + pad * sin(q), th, h * dh, w * dw, c, 6, q);
    }
    for (let k of [0, 1]) a.drum(x, y + b + h * k - 0.15, z, r + 0.22, r + 0.22, 0.34, cream, n, 6, rot);
  }
  function crown(x, z, b, r) {
    let rad = [0.42, 0.74, 0.93, 1, 0.86, 0.57, 0.26, 0.1, 0.05];
    for (let k = 1; k < rad.length; k++)
      a.drum(x, y + b + (k - 1) * r * 0.25, z, rad[k - 1] * r, rad[k] * r, r * 0.25, 0xffc34a, 16);
    a.drum(x, y + b + r * 2, z, r * 0.106, r * 0.02, r * 1.28, gold, 10);
    a.box(x, y + b + 3 * r, z, 0.14, 1.5, 0.14, gold);
    for (let angle of [0, 1.57]) a.box(x, y + b + 3 * r + 0.98, z, 0.92, 0.11, 0.115, gold, 6, angle);
  }
  function diamonds(x, z, b, r, hh, n, rows) {
    let colors = [0x167f83, 0xf8f4df, 0xae241e, 0x15568d, 0xfdf7dd, 0x23684b];
    function pt(i, j) {
      let theta = (i * 2 * PI) / n + rot,
        t = j / rows,
        rad = r * (0.29 + 0.71 * cos(t * 1.35));
      return [x + rad * cos(theta), y + b + t * hh, z + rad * sin(theta)];
    }
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        let A = pt(i, k),
          B = pt(i + 1, k),
          C = pt(i + 1, k + 1),
          D = pt(i, k + 1),
          E = pt(i + 0.5, k + 0.5);
        let base = colors[(k * 2 + 3) % 6],
          front = colors[i % 2 ? 1 : (k * 2) % 6],
          back = colors[i % 2 ? (k * 2 + 2) % 6 : 1];
        a.tri(A, E, B, front);
        a.tri(B, E, C, base);
        a.tri(C, E, D, back);
        a.tri(D, E, A, 0x205481);
      }
    a.drum(x, y + b + hh, z, r * 0.45, r * 0.3, 0.45, brick, n);
    a.drum(x, y + b + hh + 0.45, z, 0.33 * r, 0.33 * r, 0.42, cream, n);
  }
  function churchBody(cx, cz, w, d, h, floors) {
    frame(cx, cz, w, d, -0.78, h + 0.78, ochre);
    for (let k = 0; k <= floors; k++) {
      frame(cx, cz, w + 0.53, d + 0.53, (k * h) / floors - 0.07, 0.48, cream);
      frame(cx, cz, w + 0.66, d + 0.66, (k * h) / floors + 0.42, 0.13, deep);
    }
    for (let i = 0; i < 4; i++) {
      let ang = rot + (PI / 2) * i,
        u = cos(ang),
        v = sin(ang),
        width = i % 2 ? w : d,
        dep = (i % 2 ? d : w) * 0.5,
        n = Math.max(2, Math.round(width / 5.25));
      function strip(dist, z0, dx, dy, dz, j, c) {
        a.box(cx + u * (dep + j) - v * dist, y + z0, cz + v * (dep + j) + u * dist, dx, dy, dz, c, 6, ang);
      }
      for (let j = 0; j <= n; j++) {
        let t = width * (j / n - 0.5);
        strip(t, 0, 0.44, h, 0.45, 0.14, cream);
        strip(t, h - 0.83, 0.83, 0.79, 0.83, 0.22, cream);
      }
      for (let j = 0; j < n; j++)
        for (let k = 0; k < floors; k++) {
          let t = width * ((j + 0.5) / n - 0.5),
            b = (h * k) / floors + 1.3,
            f = (h / floors) * 0.585;
          strip(t, b - 0.24, 0.2, f + 0.52, 2.31, 0.15, cream);
          strip(t, b, 0.13, f, 1.78, 0.26, navy);
          strip(t, b, 0.118, f, 0.111, 0.34, cream);
          for (let i of [1, 2]) strip(t, b + (f * i) / 3, 0.11, 0.107, 1.78, 0.34, cream);
          strip(t, b - 0.24, 0.61, 0.19, 2.54, 0.26, 0xe2eff1);
          for (let s of [-1, 1])
            a.tri(
              [cx + u * (dep + 0.36) - v * t, y + b + f + 0.82, cz + v * (dep + 0.36) + u * t],
              [
                cx + u * (dep + 0.36) - v * (t + 1.4 * s),
                y + b + f + 0.183,
                cz + v * (dep + 0.36) + u * (t + 1.4 * s),
              ],
              [cx + u * (dep + 0.36) - v * t, y + b + f + 0.183, cz + v * (dep + 0.36) + u * t],
              cream,
            );
        }
    }
    a.drum(
      cx,
      y + h + 0.53,
      cz,
      Math.max(w, d) * 0.755,
      Math.max(w, d) * 0.25,
      4.3,
      emerald,
      4,
      6,
      PI / 4 + rot,
    );
  }
  churchBody(x, z, 27.8, 27.8, 13.9, 2);
  churchBody(505, -1402, 12, 12, 6.2, 1);
  towerDrum(x, z, 16.3, 8.75, 6.45, ochre, 12);
  a.drum(x, y + 22.9, z, 9.3, 9.1, 0.86, emerald, 16);
  diamonds(x, z, 23.76, 9.04, 9.86, 32, 7);
  towerDrum(x, z, 34.2, 2.7, 1.28, brick, 10);
  crown(x, z, 35.7, 1.92);
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      let u = x + i * 10.36 + j * 1.1,
        v = z + j * 10.36 - i * 1.1;
      a.drum(u, y + 13.74, v, 3.9, 3.25, 3.54, cream, 8);
      towerDrum(u, v, 17.2, 3.34, 4.43, ochre, 8);
      diamonds(u, v, 21.8, 3.7, 5.35, 16, 4);
      crown(u, v, 27.85, 1.23);
    }
  churchBody(515.5, -1402.9, 13.7, 13.7, 23, 3);
  towerDrum(515.5, -1402.9, 23.8, 6.58, 6.3, ochre, 8);
  a.drum(515.5, y + 30.12, -1402.9, 7.33, 7.33, 0.88, emerald, 8);
  for (let j = 0; j < 8; j++) {
    let t = j * 0.125,
      rr = 6.78 - 5 * t;
    a.drum(
      515.5,
      y + 31 + j * 1.84,
      -1402.9,
      rr,
      rr - 0.625,
      1.84,
      [cream, 0x146e87, 0xc9ba48, 0xd1e4d8][j % 4],
      8,
      6,
      rot,
    );
  }
  towerDrum(515.5, -1402.9, 45.72, 1.73, 1.44, brick, 8);
  crown(515.5, -1402.9, 47.37, 2.04);
  for (let j of [-1, 1]) {
    let u = x + j * 1.72,
      v = z + j * 15.2;
    frame(u, v, 8.31, 4.27, 0.12, 6.72, cream);
    frame(u, v, 5.34, 4.72, 0.44, 4.75, 0x50332a);
    for (let i of [-1, 1]) a.drum(u + 3.5 * i, y, v + j * 2 - 0.36 * i, 0.39, 0.37, 6.6, cream, 8);
    a.drum(u, y + 6.87, v, 6.41, 0.41, 2.68, emerald, 4, 6, PI / 4 + rot);
  }
  a.ranges.push([a.idx.length / 3, { id: 50648292, name: '升天大教堂', x, z, h: 55.1, base: 0, f: 8 }]);
  x = -45.1;
  z = 855.4;
  y = height(x, z);
  for (let j = 0; j < 4; j++) a.drum(x, y - 0.73 + j * 0.45, z, 16 - 2 * j, 16 - 2 * j, 0.52, 0xaea293, 24);
  a.drum(x, y + 0.98, z, 3.1, 1.44, 27.6, 0xe0c8a0, 6);
  a.drum(x, y + 28.54, z, 1.8, 1.7, 1.2, 0x6e5945, 6);
  a.drum(x, y + 29.6, z, 1.1, 0.8, 3.27, gold, 8);
  a.drum(x, y + 32.8, z, 0.44, 0.04, 1.17, gold, 8);
  a.ranges.push([a.idx.length / 3, { id: 334078355, name: '独立纪念碑', x, z, h: 34, base: 0, f: 8 }]);
  landmarks = a.mesh();
  cityRoot.add(landmarks);
}

let syncEpoch = 0;
let lastCenter = new V3(999999, 0, 0),
  pendingCity = true,
  pendingGround = true,
  projected = new T.Frustum(),
  frameNo = 0,
  lastRender = 0;
function syncCity(force = false) {
  let doBuild = layers.build && U.photo.value < 0.5,
    doTree = layers.trees && U.photo.value < 0.5;
  landmarks.visible = doBuild;
  let q = quality,
    bMax = [3450, 5100, 6550][q],
    tMax = [1550, 2550, 3170][q],
    queue = [];
  for (let b of blocks.values()) {
    let d = dist(b.cx - camera.position.x, b.cz - camera.position.z, eye.d * sin(eye.ang * DR) * 0.49);
    let vis = projected.intersectsSphere(new T.Sphere(new V3(b.cx, height(b.cx, b.cz) + 50, b.cz), 905));
    let want = d < bMax && doBuild && b.houses.length && (vis || d < 1460),
      wt = d < tMax && doTree && b.trees.length && (vis || d < 920);
    if (b.mesh) {
      b.mesh.visible = !!want;
      if (d > bMax * 1.45) {
        cityRoot.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh = undefined;
      }
    }
    if (b.grove) {
      b.grove.visible = !!wt;
      if (d > tMax * 1.8) {
        cityRoot.remove(b.grove);
        b.grove.geometry.dispose();
        b.grove = undefined;
      }
    }
    if ((want && b.mesh === undefined) || (wt && b.grove === undefined)) queue.push({ b, d, want, wt });
  }
  queue.sort((a, b) => a.d - b.d);
  const cap = force ? 60 : fly ? 2 : 6;
  for (let i = 0; i < Math.min(cap, queue.length); i++) {
    let { b, want, wt } = queue[i];
    if (want && b.mesh === undefined) buildBlock(b);
    if (wt && b.grove === undefined) forests(b);
  }
  return queue.length > cap;
}
let cars = [],
  carMesh,
  lights1,
  lights2,
  carCount = 260,
  carCenter = new V2(1e6, 1e6);
function initCars() {
  traffic = new T.Group();
  scene.add(traffic);
  function obj(w, h, l, c) {
    const m = new T.InstancedMesh(
      new T.BoxGeometry(w, h, l),
      new T.MeshBasicMaterial({ color: c }),
      carCount,
    );
    m.frustumCulled = false;
    traffic.add(m);
    return m;
  }
  carMesh = obj(1.89, 1.25, 4.67, 0xffffff);
  lights1 = obj(1.7, 0.32, 0.18, 0xffedbb);
  lights2 = obj(1.7, 0.29, 0.15, 0xff5741);
  let colors = [
    0xb2b2b2, 0xd6d3d1, 0xeeeeec, 0x3a4148, 0x272c35, 0x1a2829, 0x788c9d, 0xb53d34, 0xdedcc9, 0x929aa2,
  ];
  for (let i = 0; i < carCount; i++) carMesh.setColorAt(i, new T.Color(colors[i % 10]));
}
function vehicles() {
  traffic.visible = !walk.active && layers.cars && layers.roads && !flat && eye.d < 3100 && U.photo.value < 0.5;
  if (!traffic.visible) return;
  if (dist(eye.x - carCenter.x, eye.z - carCenter.y) > 630) {
    carCenter.set(eye.x, eye.z);
    let roads = new Set();
    cars = [];
    for (let b of blocks.values())
      if (dist(b.cx - eye.x, b.cz - eye.z) < 1680) {
        for (let a of b.ways)
          if (a.kind <= 3 && !roads.has(a)) {
            roads.add(a);
            let p = a.p;
            for (let k = 2; k < p.length; k += 2) {
              let x = p[k - 2],
                z = p[k - 1],
                u = p[k] - x,
                v = p[k + 1] - z,
                l = dist(u, v);
              if (l < 34 || dist(x - eye.x, z - eye.z) > 1300) continue;
              for (let n = 0; n < l / (a.kind === 1 ? 46 : 84); n++) {
                let sign = a.one || rnd() < 0.5 ? 1 : -1,
                  shift = a.one ? (rnd() > 0.5 ? -1.5 : 1.5) : a.w * 0.24 * sign;
                cars.push({
                  x: x - (v / l) * shift,
                  z: z + (u / l) * shift,
                  u,
                  v,
                  l,
                  sign,
                  speed: (6 + 8 * rnd()) * sign,
                  phi: Math.atan2(u * sign, v * sign),
                  t: rnd(),
                  rank: dist(x - eye.x, z - eye.z) * (0.35 + rnd()),
                });
              }
            }
          }
      }
    cars.sort((a, b) => a.rank - b.rank);
    cars = cars.slice(0, carCount);
    carMesh.count = lights1.count = lights2.count = cars.length;
  }
  let M = new T.Matrix4();
  for (let i = 0; i < cars.length; i++) {
    let c = cars[i],
      t = (1000 + c.t + (age * c.speed) / c.l) % 1,
      x = c.x + c.u * t,
      z = c.z + c.v * t,
      h = height(x, z) + 0.78;
    M.makeRotationY(c.phi);
    M.setPosition(x, h, z);
    carMesh.setMatrixAt(i, M);
    for (let j of [1, -1]) {
      let k = (2.36 * j * c.sign) / c.l;
      M.setPosition(x + k * c.u, h - 0.08, z + k * c.v);
      (j === 1 ? lights1 : lights2).setMatrixAt(i, M);
    }
  }
  carMesh.material.color.setScalar(1 - U.night.value * 0.91);
  for (let m of [carMesh, lights1, lights2]) m.instanceMatrix.needsUpdate = true;
}
