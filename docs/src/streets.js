'use strict';
// The name table is keyed by the original vector order, before spatial duplication.
const streets = [null],
  streetLabels = $('streetLabels');
let labelKey = '',
  labelTime = -100,
  labelHits = [],
  selectedStreet = null;

function searchKey(s) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}
function initStreets(names) {
  for (const row of names)
    streets.push({ names: row, aliases: row.filter(Boolean).map(searchKey), ways: [] });
}
function indexStreet(way) {
  const rec = streets[way.streetId];
  if (!rec || way.kind > 7) throw new AssetError('Invalid street record');
  rec.ways.push(way);
}
function streetTitle(id) {
  const names = streets[id].names,
    lang = $('lang').value;
  return names[lang === 'kk' ? 1 : lang === 'ru' ? 2 : 3] || names.find(Boolean);
}
function mapLink(x, z) {
  const [lon, lat] = ll(x, z);
  return 'https://www.google.com/maps/search/?api=1&query=' + lat.toFixed(6) + '%2C' + lon.toFixed(6);
}
// Project the requested point onto each real segment, including short intersection links.
function nearestOnWay(way, x, z) {
  const p = way.p;
  let best = null;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2],
      az = p[i - 1],
      dx = p[i] - ax,
      dz = p[i + 1] - az;
    const len = dx * dx + dz * dz;
    if (!len) continue;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / len, 0, 1);
    const u = ax + dx * t,
      v = az + dz * t,
      d2 = (u - x) ** 2 + (v - z) ** 2;
    if (!best || d2 < best.d2) best = { x: u, z: v, d2, way, angle: Math.atan2(dx, -dz), id: way.streetId };
  }
  return best;
}
function nearbyWays(x, z, radius) {
  const seen = new Set();
  for (let i = Math.floor((x - radius) / 960); i <= Math.floor((x + radius) / 960); i++)
    for (let j = Math.floor((z - radius) / 960); j <= Math.floor((z + radius) / 960); j++) {
      const b = blocks.get(i * 1000 + j);
      if (b) for (const way of b.ways) if (way.kind <= 7) seen.add(way);
    }
  return seen;
}
function streetLocations(x, z, query = '') {
  const q = searchKey(query),
    found = new Map();
  for (let id = 1; id < streets.length; id++) {
    const rec = streets[id];
    if (q && !rec.aliases.some((a) => a.includes(q))) continue;
    const name = streetTitle(id);
    let best = found.get(name.toLowerCase());
    for (const way of rec.ways) {
      const p = nearestOnWay(way, x, z);
      if (p && (!best || p.d2 < best.d2)) best = p;
    }
    if (best) found.set(name.toLowerCase(), best);
  }
  return [...found.values()].sort((a, b) => a.d2 - b.d2);
}
function openRoadSearch() {
  interrupt();
  clearMeasure();
  if (
    !panel(
      'search',
      '搜索街道',
      '<input id="streetQuery" type="search" placeholder="Dostyk, Абай, Төле би…" aria-label="搜索街道" autocomplete="off" spellcheck="false">' +
        '<small id="matchCount" aria-live="polite"></small><div id="streetList"></div>',
    )
  )
    return;
  const box = $('streetQuery'),
    list = $('streetList');
  function showResults() {
    const rows = streetLocations(eye.x, eye.z, box.value);
    list.replaceChildren();
    $('matchCount').textContent = !rows.length
      ? '未找到街道'
      : box.value
        ? '搜索结果 · ' + rows.length
        : '附近街道';
    let n = 0;
    function more() {
      const next = n + 12;
      for (; n < Math.min(next, rows.length); n++) {
        const p = rows[n],
          name = streetTitle(p.id),
          local = streets[p.id].names[0];
        const btn = document.createElement('button'),
          title = document.createElement('span');
        title.textContent = name;
        if (local && local !== name) {
          const sub = document.createElement('small');
          sub.textContent = local;
          title.append(sub);
        }
        const d = document.createElement('em');
        d.textContent = measureText(Math.round(Math.sqrt(p.d2)));
        btn.append(title, d);
        btn.onclick = () => locateStreet(p);
        list.append(btn);
      }
      if (n < rows.length) {
        const btn = document.createElement('button');
        btn.textContent = '更多街道';
        btn.onclick = () => {
          btn.remove();
          more();
        };
        list.append(btn);
      }
    }
    more();
  }
  box.oninput = showResults;
  box.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) list.querySelector('button')?.click();
  };
  showResults();
  box.focus();
}
function locateStreet(p) {
  interrupt();
  closePanel();
  choose(-1);
  selectedStreet = p;
  layers.names = true;
  Object.assign(eye, { x: p.x, z: p.z, d: 390, alt: 0, ang: flat ? 89.99 : 60 });
  Object.assign(target, eye);
  pendingCity = pendingGround = true;
  flagDirty();
  showStreetCard(p);
}
function showStreetCard(p) {
  closePanel();
  selectedStreet = p;
  panel(
    'street',
    '街道',
    '<div id="roadDetails"><b></b><p></p></div>' +
      '<button id="startHere" class="solid">' +
      icon('foot') +
      '<span>从这里步行</span></button>' +
      '<a id="roadGoogle" target="_blank" rel="noopener noreferrer"><span>在 Google 地图中查看</span>' +
      icon('external') +
      '</a>',
  );
  const names = new Set(streets[p.id].names.filter(Boolean));
  names.delete(streetTitle(p.id));
  $('roadDetails').querySelector('b').textContent = streetTitle(p.id);
  $('roadDetails').querySelector('p').textContent = [...names, coords(p.x, p.z)].join('\n');
  $('roadGoogle').href = mapLink(p.x, p.z);
  $('startHere').onclick = () => startWalking(p);
  flagDirty();
}
function pickStreetLabel(x, y) {
  if (walk.active || !layers.names || stage.classList.contains('bare')) return false;
  for (const p of labelHits) {
    const u = x - p.u,
      v = y - p.v;
    if (Math.abs(u * cos(p.a) + v * sin(p.a)) <= p.w / 2 + 7 && Math.abs(v * cos(p.a) - u * sin(p.a)) < 16) {
      interrupt();
      showStreetCard(p);
      return true;
    }
  }
  return false;
}

function drawStreetNames(t, pins) {
  const W = innerWidth,
    H = innerHeight,
    scale = Math.min(2, devicePixelRatio);
  const show =
    layers.names &&
    !orthoMode &&
    !measureActive &&
    !walk.active &&
    !cruise &&
    !auto &&
    !fly &&
    eye.d <= 3900 &&
    eye.ang > 7 &&
    !stage.classList.contains('bare');
  const focus = currentPanel === 'street' ? selectedStreet : null;
  const key = show
    ? [
        W,
        H,
        scale,
        eye.x,
        eye.z,
        eye.alt,
        eye.ang,
        eye.yaw,
        eye.d,
        layers.pins,
        $('lang').value,
        focus?.id,
        currentPanel,
        pins.map((p) => p[2]).join('.'),
      ].join('|')
    : '-';
  if (key === labelKey || (show && t - labelTime < 35 && (keys.size || pointers.size))) return;
  labelTime = t;
  labelKey = key;
  labelHits = [];
  const g = streetLabels.getContext('2d');
  if (streetLabels.width !== Math.round(W * scale) || streetLabels.height !== Math.round(H * scale)) {
    streetLabels.width = Math.round(W * scale);
    streetLabels.height = Math.round(H * scale);
  }
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, W, H);
  if (!show) return;
  const occupied = pins.map(([x, y, w]) => [x - w / 2 - 12, y - 100, x + w / 2 + 12, y + 12]);
  for (const id of ['explore', 'tools', 'mapbox', 'tele', 'panel', 'dockArea', 'showFlight']) {
    const r = $(id).getBoundingClientRect();
    if (r.width && r.height) occupied.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]);
  }
  const lang = $('lang').value;
  const candidates = [],
    radius = Math.min(4400, eye.d * 1.37 + 65);
  const high = eye.d > 2100 ? 2 : eye.d > 1200 ? 3 : eye.d > 690 ? 4 : 7;
  const seen = new Set();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  for (const way of nearbyWays(eye.x, eye.z, radius)) {
    const id = way.streetId;
    if (!id) continue;
    const focusWay = id === focus?.id;
    if (!focusWay && way.kind > high) continue;
    const p = way.p;
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2],
        az = p[i - 1],
        dx = p[i] - ax,
        dz = p[i + 1] - az;
      const len = dist(dx, dz);
      if (!len || dist(eye.x - ax, eye.z - az) > radius + len) continue;
      const [u0, v0, vis0] = viewport(ax, height(ax, az) + 0.65, az);
      const [u1, v1, vis1] = viewport(ax + dx, height(ax + dx, az + dz) + 0.65, az + dz);
      if (!vis0 && !vis1) continue;
      if (focusWay && vis0 && vis1) {
        g.strokeStyle = '#58ffcba6';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(u0, v0);
        g.lineTo(u1, v1);
        g.stroke();
      }
      const length = dist(u0 - u1, v0 - v1);
      if (length < 4 && !focusWay) continue;
      let a = Math.atan2(v1 - v0, u1 - u0);
      if (a > PI / 2) a -= PI;
      if (a < -PI / 2) a += PI;
      const count = Math.min(48, Math.ceil(len / Math.max(22, eye.d * 0.12)));
      for (let k = 0; k < count; k++) {
        const f = (k + 0.5) / count,
          x = ax + f * dx,
          z = az + f * dz;
        const [u, v, vis] = viewport(x, height(x, z) + 0.65, z);
        if (!vis || u < 15 || u > W - 15 || v < 85 || v > H - 46) continue;
        const center = dist((u - W / 2) / W, (v - H / 2) / H);
        const languagePenalty = ['kk', 'ru'].includes(lang) || streets[id].names[3] ? 0 : 0.8;
        const cost = (focusWay ? -20 : way.kind) + languagePenalty + center * 3 - Math.min(1.1, length / 145);
        candidates.push({ u, v, a, x, z, way, id, cost, focusWay, angle: Math.atan2(dx, -dz) });
      }
    }
  }
  candidates.sort((a, b) => a.cost - b.cost);
  for (const p of candidates) {
    const name = streetTitle(p.id);
    const localKey = streets[p.id].names[0]?.toLowerCase();
    if (seen.has(name.toLowerCase()) || (localKey && seen.has(localKey))) continue;
    const major = p.way.kind <= 2 || p.focusWay;
    const size = (mobile ? 11.5 : 13) + (major ? 1.5 : 0);
    g.font = (major ? '650 ' : '550 ') + size + 'px system-ui,sans-serif';
    p.w = g.measureText(name).width;
    const w = (Math.abs(cos(p.a)) * p.w) / 2 + 12,
      h = (Math.abs(sin(p.a)) * p.w) / 2 + 13;
    if (p.u - w < 4 || p.u + w > W - 4 || p.v - h < (mobile ? 98 : 80) || p.v + h > H - 24) continue;
    if (occupied.some(([x, y, r, b]) => x < p.u + w && r > p.u - w && y < p.v + h && b > p.v - h)) continue;
    occupied.push([p.u - w - 12, p.v - h - 9, p.u + w + 12, p.v + h + 9]);
    seen.add(name.toLowerCase());
    if (localKey) seen.add(localKey);
    labelHits.push(p);
    g.save();
    g.translate(p.u, p.v);
    g.rotate(p.a);
    g.lineWidth = 3.7;
    g.strokeStyle = '#0b1926ed';
    g.fillStyle = p.focusWay ? '#93f5d3' : major ? '#fff6cf' : '#ffffff';
    g.strokeText(name, 0, 0);
    g.fillText(name, 0, 0);
    g.restore();
    if (labelHits.length >= Math.max(5, (W * H) / 35500)) break;
  }
}
