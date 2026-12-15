'use strict';
// Scene state, coordinate transforms and the binary map decoders.
const $ = (id) => document.getElementById(id),
  T = THREE,
  V3 = T.Vector3,
  V2 = T.Vector2,
  PI = Math.PI,
  DR = PI / 180,
  clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
  lerp = (a, b, t) => a + (b - a) * t,
  dist = Math.hypot,
  sin = Math.sin,
  cos = Math.cos;
const canvas = $('view'),
  stage = $('app'),
  layers = { build: true, trees: true, roads: true, names: true, pins: true, cars: true, grid: false },
  meta = { b: 118625, r: 42036, e: 59088, s: { 1: 12750, 2: 104460, 0: 1415 }, t: 2175 };
const utm = proj4('EPSG:4326', '+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs'),
  ll = (x, z) => utm.inverse([x + 658000, 4790000 - z]);
const places = [
  { name: '市中心', en: 'DOSTYK', x: 887, z: 160, alt: 8, d: 842, yaw: 0, ang: 48, ix: 0 },
  { name: '共和国广场', en: 'REPUBLIC SQUARE', x: -43, z: 878, alt: 22, d: 555, yaw: 177, ang: 15, ix: 1 },
  {
    name: '升天大教堂',
    en: 'ASCENSION CATHEDRAL',
    x: 530,
    z: -1405,
    alt: 22,
    d: 154,
    yaw: 140,
    ang: 11.5,
    ix: 2,
  },
  { name: '阔克托别山', en: 'KÖK TÖBE', x: 2489, z: 1891, alt: 163, d: 861, yaw: 322, ang: 12.5, ix: 3 },
  {
    name: '大阿拉木图湖',
    en: 'BIG ALMATY LAKE',
    x: 3600,
    z: 21530,
    alt: 60,
    d: 1260,
    yaw: 158,
    ang: 7.5,
    ix: 5,
  },
  { name: '林间山径', en: 'KAZACHKA', x: 2491, z: 13126, alt: 0, d: 250, yaw: 180, ang: 58, ix: 7 },
  {
    name: '哈萨克斯坦酒店',
    en: 'HOTEL KAZAKHSTAN',
    x: 936,
    z: 127,
    alt: 47,
    d: 255,
    yaw: 117,
    ang: 10.5,
    ix: 0,
  },
  {
    name: '共和国宫',
    en: 'PALACE OF THE REPUBLIC',
    x: 1077,
    z: 312,
    alt: 7,
    d: 298,
    yaw: 125,
    ang: 18,
    ix: 0,
  },
  { name: '天山北麓', en: 'ILE ALATAU', x: 7952, z: 24378, alt: 15, d: 4570, yaw: 143, ang: 6, ix: 6 },
  { name: '麦迪奥冰场', en: 'MEDEU', x: 9370, z: 9600, alt: 32, d: 850, yaw: 139, ang: 35, ix: 6 },
  { name: '叶森泰河', en: 'ESENTAI', x: -1310.9, z: 2675.8, alt: 1, d: 52, yaw: 148, ang: 12.5, ix: 4 },
];
const anchors = [
  [6, 104],
  [3, 372],
  [1, 32],
  [2, 54],
  [7, 21],
  [4, 0],
  [5, 8],
  [9, 20],
  [8, 12],
  [10, 1],
];
const orthoAsset = 'kazachka.webp';
const imgSRC = { sat: 'city.webp', coarse: 'region.webp' };
let alpMaps;
const reliefSources = ['relief.webp', 'stone.webp', 'shore.webp'];

const camera = new T.PerspectiveCamera(45, 1, 0.5, 68000),
  scene = new T.Scene(),
  clock = new T.Clock(),
  ref = new V3(),
  pointer = new V2(),
  ray = new T.Raycaster();
let render,
  mode = 0,
  zoomDPR = 1,
  mobile = false,
  sky,
  lightCycle = 0,
  selected = 0,
  pick,
  started = false,
  coarse,
  sat,
  leaves,
  heights,
  terrainRoot,
  cityRoot,
  landmarks,
  traffic,
  measureActive = false,
  flat = false,
  prevAngle = 22,
  fly = null,
  auto = false,
  userBusy = 0,
  loaded = false,
  dirty = 1,
  age = 0,
  quality = 1,
  velY = 0;
const eye = { ...places[0] },
  target = { ...places[0] };
const blocks = new Map(),
  byKey = (x, z) => Math.floor(x / 960) * 1000 + Math.floor(z / 960),
  getBlock = (x, z) => blocks.get(byKey(x, z));
const pixels = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function blockAt(i, j) {
  const key = i * 1000 + j;
  if (!blocks.has(key))
    blocks.set(key, {
      x: i * 960,
      z: j * 960,
      cx: i * 960 + 480,
      cz: j * 960 + 480,
      houses: [],
      trees: [],
      ways: [],
      key,
    });
  return blocks.get(key);
}
function height(x, z) {
  let u = clamp(x / 30 + 1280, 0, 2559.999),
    v = clamp(z / 30 + 768, 0, 2559.999),
    i = u | 0,
    j = v | 0,
    k = i + j * 2561;
  u -= i;
  v -= j;
  return (
    0.5 *
    (u + v <= 1
      ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + 2561] * v
      : heights[k + 2562] * (u + v - 1) + heights[k + 1] * (1 - v) + heights[k + 2561] * (1 - u))
  );
}
function elevation() {
  const a = unpack('terrain.bin.gz'),
    n = a.length / 2;
  heights = new Int16Array(n);
  let z = 0;
  for (let i = 0; i < n; i++) {
    const b = a[i] | (a[i + n] << 8);
    if (i % 2561 === 0) z = 0;
    heights[i] = z += (b >>> 1) ^ -(b & 1);
  }
}
let seed = 15437;
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function vectors() {
  const v = unpack('vectors.bin.gz');
  let pos = 0;
  function vi() {
    let s = 0,
      m = 0,
      c;
    do {
      c = v[pos++];
      s += (c & 127) * 2 ** m;
      m += 7;
    } while (c >= 128);
    return (s % 2 ? -1 : 1) * Math.ceil(s / 2);
  }
  function points() {
    let n = vi(),
      x = 0,
      z = 0,
      pts = new Float32Array(2 * n);
    for (let i = 0; i < 2 * n; ) {
      pts[i++] = (x += vi()) / 10;
      pts[i++] = (z += vi()) / 10;
    }
    return pts;
  }
  const nb = vi(),
    nr = vi(),
    nt = vi();
  for (let i = 0; i < nb; i++) {
    const id = vi(),
      h = vi() / 10,
      base = vi() / 10,
      f = vi(),
      p = points();
    let x = 0,
      z = 0;
    for (let k = 0; k < p.length; k += 2) {
      x += p[k];
      z += p[k + 1];
    }
    x *= 2 / p.length;
    z *= 2 / p.length;
    let b = blockAt(Math.floor(x / 960), Math.floor(z / 960));
    b.houses.push({ id, h, base, f, p, x, z, seed: rnd() });
  }
  const names = JSON.parse(new TextDecoder().decode(unpack('streets.json.gz')));
  if (names.ids.length !== nr) throw new AssetError('Street index and geometry differ');
  initStreets(names.names);
  for (let i = 0; i < nr; i++) {
    const kind = vi(),
      w = vi() / 10,
      one = vi(),
      p = points(),
      obj = { kind, w, one, p, streetId: names.ids[i] },
      m = p.length;
    if (obj.streetId) indexStreet(obj);
    let x0 = 1e6,
      x1 = -1e6,
      z0 = 1e6,
      z1 = -1e6;
    for (let a = 0; a < m; a += 2) {
      x0 = Math.min(x0, p[a]);
      z0 = Math.min(z0, p[a + 1]);
      x1 = Math.max(x1, p[a]);
      z1 = Math.max(z1, p[a + 1]);
    }
    for (let x = Math.floor((x0 - 28) / 960); x <= Math.floor((x1 + 28) / 960); x++)
      for (let z = Math.floor((z0 - 28) / 960); z <= Math.floor((z1 + 28) / 960); z++)
        blockAt(x, z).ways.push(obj);
  }
  function addTree(x, z) {
    let b = blockAt(Math.floor(x / 960), Math.floor(z / 960));
    if (z > 6200) b.trees.push(x, z, 8.5 + rnd() * 13, 0.918 + rnd() * 0.079);
    else b.trees.push(x, z, 6.8 + rnd() * 9.5, rnd());
  }
  for (let n = 0; n < nt; n++) addTree(vi() / 10, vi() / 10);
  let flat = unpack('trees.bin.gz'),
    treeData = new Int16Array(flat.buffer, flat.byteOffset, flat.length / 2),
    x = 0,
    z = 0;
  for (let i = 0; i < treeData.length; i += 2) addTree((x += treeData[i]), (z += treeData[i + 1]));
  for (let b of blocks.values()) {
    b.trees = new Float32Array(b.trees);
    b.ways.sort((a, b) => b.kind - a.kind);
  }
}
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const flagDirty = () => {
  dirty = 1;
};
function rgb(n) {
  return new V3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
const f3 = (n) => Math.round(n).toLocaleString('en-US');
const measureText = (d) => (d < 1000 ? d.toFixed(d < 100 ? 2 : 1) + ' m' : (d / 1000).toFixed(2) + ' km');
let popTimer;
function note(t, d = 2800) {
  $('toast').innerText = t;
  $('toast').classList.add('up');
  clearTimeout(popTimer);
  popTimer = setTimeout(() => $('toast').classList.remove('up'), d);
}
function pct(p, txt) {
  $('prog').style.width = p + '%';
  $('status').textContent = txt;
}
function tex(img, wrap = false) {
  const t = new T.Texture(img);
  if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = Math.min(8, render.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
}
