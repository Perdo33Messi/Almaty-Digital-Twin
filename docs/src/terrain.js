'use strict';
// Build terrain tiles and paint road, park and footprint overlays.
const worldTiles = [],
  detailPool = new Map(),
  plainMatCache = {};
function groundShader(x = 0, z = 0, detail = null) {
  const m = shader(basicVertex, scenery);
  m.uniforms.offset = { value: new V2(x, z) };
  m.uniforms.detailed = { value: detail ? 1 : 0 };
  m.uniforms.detail = { value: detail };
  return m;
}
let groundMat;
function surface(x, z, size, step, mat) {
  const n = size / step,
    s = n + 1,
    ar = new Float32Array(s * s * 3),
    norm = new Float32Array(ar.length),
    idx = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      let u = x + i * step,
        v = z + j * step,
        h = height(u, v),
        a = j * s + i,
        k = a * 3;
      ar[k] = u;
      ar[k + 1] = h;
      ar[k + 2] = v;
      let dx = height(u - 30, v) - height(u + 30, v),
        dz = height(u, v - 30) - height(u, v + 30),
        f = 1 / dist(dx, 60, dz);
      norm[k] = dx * f;
      norm[k + 1] = 60 * f;
      norm[k + 2] = dz * f;
      if (i < n && j < n) idx.push(a, a + s, a + 1, a + s, a + s + 1, a + 1);
    }
  // Close small seams between levels of detail.
  let vp = Array.from(ar),
    nm = Array.from(norm);
  for (let edge = 0; edge < 4; edge++) {
    let a0 = vp.length / 3;
    for (let i = 0; i <= n; i++) {
      let a = [i, i * s, s * (s - 1) + i, i * s + n][edge],
        b = a0 + i;
      vp.push(ar[3 * a], ar[3 * a + 1] - Math.min(200, step * 0.78), ar[3 * a + 2]);
      nm.push(norm[3 * a], norm[3 * a + 1], norm[3 * a + 2]);
      let p = a - (edge % 2 ? s : 1);
      if (i) idx.push(p, a, b, p, b, b - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vp, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nm, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, mat);
  mesh.renderOrder = -8;
  return mesh;
}
function terrain() {
  groundMat = groundShader();
  terrainRoot = new T.Group();
  scene.add(terrainRoot);
  for (let z = -23040; z < 53760; z += 3840)
    for (let x = -38400; x < 38400; x += 3840) {
      worldTiles.push({ x, z, cx: x + 1920, cz: z + 1920, level: -1, group: null });
    }
}
function groundPaint(b, size) {
  let { x, z } = b,
    can = pixels(size),
    g = can.getContext('2d');
  g.scale(size / 960, size / 960);
  g.translate(-x, -z);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  function path(p, dx = 0, dz = 0) {
    g.beginPath();
    g.moveTo(p[0] + dx, p[1] + dz);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] + dx, p[i + 1] + dz);
  }
  function line(width, c) {
    g.strokeStyle = c;
    g.lineWidth = width;
    g.stroke();
  }
  function fill(c) {
    g.fillStyle = c;
    g.fill();
  }
  let ways = b.ways;
  if (layers.roads) {
    for (let r of ways)
      if (r.kind >= 10 && r.kind < 15) {
        if (z > 5400 && r.kind === 12) continue;
        path(r.p);
        fill(
          ['#b8b3a9e8', '#33686deb', r.w ? '#304d27aa' : '#58813999', '#4b835be8', '#767167dc'][
            r.kind - 10
          ],
        );
        if (r.kind === 13) {
          line(0.44, '#e7e6bdcc');
        }
      }
    for (let r of ways)
      if (r.kind <= 9 || r.kind === 15) {
        path(r.p);
        if (r.kind < 6) line(r.w + (r.kind <= 3 ? 4.3 : 2.1), '#b2ac9eee');
        if (r.kind >= 6 && r.kind <= 7) line(r.w, '#c2b7a3eb');
        if (r.kind === 8) {
          line(r.w + 1.9, '#475c59');
          line(r.w, '#276574');
        }
        if (r.kind === 9) line(r.w, '#4b4544');
      }
    for (let r of ways)
      if (r.kind < 6 || r.kind === 15) {
        path(r.p);
        line(r.w, r.kind <= 3 ? '#575960' : r.kind === 4 ? '#666563' : '#817e78');
      }
    if (size >= 1024) {
      g.lineCap = 'butt';
      for (let r of ways)
        if (r.kind < 4) {
          path(r.p);
          g.setLineDash([3, 5]);
          line(0.36, '#ebe4d4d9');
          g.setLineDash([]);
          if (r.w > 8) {
            for (let sign of [-1, 1]) {
              let p = r.p;
              g.beginPath();
              for (let i = 0; i < p.length; i += 2) {
                let k = Math.max(0, i - 2),
                  a = Math.min(p.length - 2, i + 2),
                  dx = p[a] - p[k],
                  dz = p[a + 1] - p[k + 1],
                  f = (sign * (r.w * 0.5 - 0.52)) / (dist(dx, dz) || 1);
                g.lineTo(p[i] - dz * f, p[i + 1] + dx * f);
              }
              line(0.3, '#f4ead2c9');
            }
          }
        }
    }
  }
  if (layers.build) {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // Overlapping building parts cast one shadow on the street.
    const shadows = new Path2D();
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        let n = getBlock(x + 480 + i * 960, z + 480 + j * 960);
        if (!n) continue;
        for (let h of n.houses) {
          if (h.x < x - 140 || h.x > x + 1220 || h.z < z - 210 || h.z > z + 1100) continue;
          let p = h.p;
          if (h.base > 4 || h.h > 170) continue;
          path(p);
          g.closePath();
          line(8, '#1423342b');
          line(3, '#17203448');
          fill('#44413c');
          let u = -h.h * 1.02,
            v = h.h * 0.52;
          if (h.id === 50648292) {
            u = -22;
            v = 12;
          }
          let points = [];
          for (let k = 0; k < p.length; k += 2) {
            points.push([p[k], p[k + 1]], [p[k] + u, p[k + 1] + v]);
          }
          points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
          let hull = [];
          for (let turn = 0; turn <= 1; turn++) {
            let s = hull.length;
            for (let q of points) {
              while (hull.length >= s + 2) {
                let a = hull[hull.length - 2],
                  c = hull[hull.length - 1];
                if ((c[0] - a[0]) * (q[1] - a[1]) - (c[1] - a[1]) * (q[0] - a[0]) > 0) break;
                hull.pop();
              }
              hull.push(q);
            }
            hull.pop();
            points.reverse();
          }
          if (hull.length > 2) {
            shadows.moveTo(...hull[0]);
            for (const q of hull) shadows.lineTo(q[0], q[1]);
            shadows.closePath();
          }
        }
      }
    g.fillStyle = '#15233d6b';
    g.fill(shadows);
  }
  if (layers.trees) {
    const a = b.trees;
    g.fillStyle = '#0c1e23a0';
    g.beginPath();
    for (let k = 0; k < a.length; k += 4) {
      let r = a[k + 2] * 0.4;
      if (k % 160 === 0) {
        g.fill();
        g.beginPath();
      }
      g.moveTo(a[k] - r * 1.4 + r * 1.4, a[k + 1]);
      g.ellipse(a[k] - r * 1.4, a[k + 1] + r * 0.66, r * 1.56, r * 0.93, -0.46, 0, PI * 2);
    }
    g.fill('nonzero');
  }
  return tex(can);
}
function removePaint(b) {
  if (!b.mat) return;
  b.mat.uniforms.detail.value.dispose();
  b.mat.dispose();
  b.mat = null;
  b.res = 0;
  if (b.ground) b.ground.material = groundMat;
  detailPool.delete(b.key);
}
function flushDetails() {
  for (let b of Array.from(detailPool.values())) removePaint(b);
  dirty = 1;
}
function tileSet(tile, level) {
  if (tile.group) {
    terrainRoot.remove(tile.group);
    for (let mesh of tile.group.children) {
      if (mesh.userData.b) mesh.userData.b.ground = null;
      mesh.geometry.dispose();
    }
  }
  const group = (tile.group = new T.Group());
  tile.level = level;
  if (level === 0) {
    for (let x = tile.x; x < tile.x + 3840; x += 960)
      for (let z = tile.z; z < tile.z + 3840; z += 960) {
        const b = getBlock(x + 480, z + 480);
        const g = surface(x, z, 960, 30, b?.mat || groundMat);
        if (b) {
          b.ground = g;
          g.userData.b = b;
        }
        group.add(g);
      }
  } else group.add(surface(tile.x, tile.z, 3840, [0, 60, 120, 240, 480][level], groundMat));
  terrainRoot.add(group);
}
let lastLOD = 0;
function syncGround(force = false) {
  syncStreams();
  const tasks = [],
    q = quality,
    px = camera.position.x,
    pz = camera.position.z;
  for (let tile of worldTiles) {
    const d = dist(Math.max(0, Math.abs(tile.cx - px) - 1920), Math.max(0, Math.abs(tile.cz - pz) - 1920)),
      alps = tile.cz > 14100 && Math.abs(tile.cx) < 21600 && q > 0 && !software,
      lev =
        d < 3500 && eye.d < 6500
          ? 0
          : alps && d < (q > 1 ? 8100 : 5100)
            ? 0
            : d < 7150 || (alps && d < (q > 1 ? 23800 : 12600))
              ? 1
              : d < 16000 || (alps && d < 34700)
                ? 2
                : d < 30000
                  ? 3
                  : 4;
    if (tile.level !== lev) tileSet(tile, lev);
  }
  for (let b of blocks.values()) {
    let d = dist(b.cx - px, b.cz - pz, Math.min(eye.d * sin(eye.ang * DR), eye.d));
    const res =
      !b.ground || eye.d > 5600 || U.photo.value > 0.5
        ? 0
        : d < 1330
          ? q === 2 || (!software && q === 1 && d < 701 && eye.d < 300)
            ? 2048
            : q === 1
              ? 1024
              : 512
          : d < 2320
            ? q === 2
              ? 1024
              : 512
            : d < 3390
              ? 256
              : 0;
    if (b.mat && !res) removePaint(b);
    if (res && (b.res || 0) !== res) tasks.push({ b, res, d });
  }
  tasks.sort((a, b) => a.d - b.d);
  for (let i = 0; i < Math.min(tasks.length, force ? 23 : fly ? 1 : 3); i++) {
    let { b, res } = tasks[i];
    removePaint(b);
    b.mat = groundShader(b.x, b.z, groundPaint(b, res));
    b.res = res;
    detailPool.set(b.key, b);
    if (b.ground) b.ground.material = b.mat;
  }
  return tasks.length;
}
