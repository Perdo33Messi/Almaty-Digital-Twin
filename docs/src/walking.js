'use strict';
// All positions are in the same metre grid as the map. The camera keeps the
// user's heading while the character turns independently into each step.
const walk = {
  active: false,
  avatar: null,
  before: null,
  heading: 0,
  speed: 0,
  joyX: 0,
  joyY: 0,
  padId: null,
  lastX: Infinity,
  lastZ: Infinity,
  reach: 0,
};

function spawnPoint(preferred) {
  const x = preferred?.x ?? eye.x,
    z = preferred?.z ?? eye.z;
  const locations = preferred ? [preferred] : [];
  if (!preferred) {
    for (const road of nearbyWays(x, z, 480)) {
      const p = nearestOnWay(road, x, z);
      if (!p || p.d2 > 480 * 480) continue;
      p.cost = Math.sqrt(p.d2) + (p.id ? 0 : 85) + (road.kind >= 5 ? 4 : 0);
      locations.push(p);
    }
    locations.sort((a, b) => a.cost - b.cost);
  }
  for (const p of locations) {
    const a = p.angle;
    for (const shift of [0, 2, -2, 4, -4, 7, -7]) {
      const u = p.x + sin(a) * shift,
        v = p.z - cos(a) * shift;
      if (!walkBlocked(u, v, 0.65)) return { x: u, z: v };
    }
  }
  return !preferred && locations.length === 0 && !walkBlocked(x, z) ? { x, z } : null;
}

function startWalking(preferred) {
  if (walk.active || !started || orthoMode) return;
  const spot = spawnPoint(preferred);
  if (!spot) return note('此处无法落脚，请选择附近街道');
  interrupt();
  closePanel();
  clearMeasure();
  keys.clear();
  pointers.clear();
  walk.before = { eye: { ...eye }, flat, viewMode, layers: { ...layers } };
  if (!walk.avatar) {
    walk.avatar = createAlmatyExplorer(T);
    scene.add(walk.avatar.root);
  }
  walk.avatar.root.visible = true;
  walk.active = true;
  walk.heading = eye.yaw * DR;
  walk.speed = 0;
  walk.reach = 0;
  walk.lastX = Infinity;
  flat = false;
  viewMode = U.source.value = U.photo.value = 0;
  if (!layers.roads) flushDetails();
  layers.roads = layers.build = true;
  Object.assign(eye, spot, { d: mobile ? 5.3 : 6.8, alt: 1.52, ang: 13 });
  Object.assign(target, eye);
  stage.classList.add('walking');
  $('onFoot').hidden = false;
  $('walkBtn').blur();
  $('walkHelp').classList.remove('quiet');
  clearTimeout(walk.timer);
  walk.timer = setTimeout(() => $('walkHelp').classList.add('quiet'), 7600);
  pendingCity = pendingGround = true;
  walkStep(0);
  cameraPose();
  flagDirty();
}
function stopWalking() {
  if (!walk.active) return;
  const back = walk.before;
  releasePad();
  keys.clear();
  pointers.clear();
  closePanel();
  walk.active = false;
  U.streetCenter.value.z = 0;
  walk.avatar.root.visible = false;
  stage.classList.remove('walking');
  $('onFoot').hidden = true;
  flat = back.flat;
  viewMode = back.viewMode;
  U.source.value = +(viewMode === 2);
  U.photo.value = +(viewMode === 1);
  const { x, z, yaw } = eye;
  Object.assign(eye, back.eye);
  // Return to the map at the end of the walk, retaining manual rotations.
  Object.assign(eye, { x, z, yaw });
  Object.assign(target, eye);
  if (!back.layers.roads) flushDetails();
  Object.assign(layers, back.layers);
  pendingCity = pendingGround = true;
  flagDirty();
}
function updateAddress(force = false) {
  if (!force && dist(eye.x - walk.lastX, eye.z - walk.lastZ) < 1.7) return;
  walk.lastX = eye.x;
  walk.lastZ = eye.z;
  let near;
  for (const w of nearbyWays(eye.x, eye.z, 35)) {
    if (!w.streetId) continue;
    const p = nearestOnWay(w, eye.x, eye.z);
    if (p && (!near || p.d2 < near.d2)) near = p;
  }
  const txt = near && near.d2 <= (near.way.w / 2 + 12) ** 2 ? streetTitle(near.id) : coords(eye.x, eye.z);
  const el = $('streetHere');
  el.href = mapLink(eye.x, eye.z);
  if (el.children[1].textContent !== txt) el.children[1].textContent = txt;
}
// Shorten the boom as walls approach, then ease it back after a turn.
function walkCameraDistance(a, desired) {
  let reach = desired;
  for (let d = 0.3; d <= desired + 0.3; d += 0.3) {
    if (walkBlocked(eye.x - sin(a) * d, eye.z + cos(a) * d, 0.15)) {
      reach = Math.max(0.15, d - 0.32);
      break;
    }
  }
  walk.reach = walk.reach ? Math.min(reach, walk.reach + walk.dt * 7) : reach;
  walk.extending = walk.reach < reach - 0.01;
  return walk.reach;
}
function walkStep(dt) {
  walk.dt = dt;
  const key = (a, b) => Number(keys.has(a) || keys.has(b));
  const side = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + walk.joyX;
  const forward = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') + walk.joyY;
  const amount = dist(side, forward),
    running = key('ShiftLeft', 'ShiftRight') || dist(walk.joyX, walk.joyY) > 0.9;
  const change = 1 - Math.exp(-dt * 14);
  for (const k of ['ang', 'yaw', 'd']) {
    eye[k] = lerp(eye[k], target[k], change);
    if (Math.abs(eye[k] - target[k]) < 0.001) eye[k] = target[k];
  }
  const oldX = eye.x,
    oldZ = eye.z;
  walk.speed = lerp(walk.speed, Math.min(1, amount) * (running ? 4.7 : 1.78), change);
  if (amount > 0.03 && dt > 0) {
    const a = eye.yaw * DR + Math.atan2(side, forward);
    walk.heading += Math.atan2(sin(a - walk.heading), cos(a - walk.heading)) * change;
    const distance = walk.speed * dt,
      steps = Math.ceil(distance / 0.21);
    const dx = (sin(a) * distance) / steps,
      dz = (-cos(a) * distance) / steps;
    for (let n = 0; n < steps; n++) {
      if (!walkBlocked(eye.x + dx, eye.z + dz)) {
        eye.x += dx;
        eye.z += dz;
      } else if (!walkBlocked(eye.x + dx, eye.z)) eye.x += dx;
      else if (!walkBlocked(eye.x, eye.z + dz)) eye.z += dz;
    }
  }
  target.x = eye.x;
  target.z = eye.z;
  const { root } = walk.avatar;
  root.position.set(eye.x, walkFloor(eye.x, eye.z), eye.z);
  root.rotation.y = -walk.heading;
  walk.avatar.update(dt, dt ? dist(eye.x - oldX, eye.z - oldZ) / dt : 0, age, U.night.value);
  updateAddress();
  walkPavement();
  if (
    amount ||
    walk.speed > 0.01 ||
    Math.abs(eye.ang - target.ang) > 0.001 ||
    Math.abs(eye.yaw - target.yaw) > 0.001 ||
    Math.abs(eye.d - target.d) > 0.001 ||
    walk.extending
  )
    flagDirty();
}
function releasePad() {
  walk.padId = null;
  walk.joyX = walk.joyY = 0;
  $('pad').firstElementChild.style.transform = '';
}
function initExploration() {
  $('searchRoad').onclick = openRoadSearch;
  $('walkBtn').onclick = () => startWalking(currentPanel === 'street' ? selectedStreet : null);
  $('leaveWalk').onclick = stopWalking;
  const pad = $('pad');
  pad.onpointerdown = (e) => {
    if (walk.padId !== null) return;
    pad.setPointerCapture(e.pointerId);
    walk.padId = e.pointerId;
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (e.pointerId !== walk.padId) return;
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    const d = Math.max(r.width * 0.34, dist(x, y));
    walk.joyX = x / d;
    walk.joyY = -y / d;
    pad.firstElementChild.style.transform =
      'translate(' + walk.joyX * r.width * 0.28 + 'px,' + -walk.joyY * r.height * 0.28 + 'px)';
  };
  pad.onlostpointercapture =
    pad.onpointercancel =
    pad.onpointerup =
      (e) => {
        if (walk.padId === e.pointerId) releasePad();
      };
  window.addEventListener('almatylanguage', () => {
    if (walk.active) updateAddress(true);
    if (currentPanel === 'search') $('streetQuery').oninput();
    if (currentPanel === 'street') showStreetCard(selectedStreet);
    flagDirty();
  });
}

// Repaint only after crossing a 16 m boundary. Keep enough overlap for the
// camera and use the same road centrelines as the large-scale map.
function walkPavement() {
  if (software) return;
  const x = Math.round(eye.x / 16) * 16,
    z = Math.round(eye.z / 16) * 16;
  const center = U.streetCenter.value;
  if (center.z && center.x === x && center.y === z) return;
  center.set(x, z, 1);
  const res = mobile ? 1024 : 1536;
  if (!U.streetMap.value) U.streetMap.value = tex(pixels(res));
  const tile = U.streetMap.value,
    g = tile.image.getContext('2d');
  g.resetTransform();
  g.clearRect(0, 0, tile.image.width, tile.image.height);
  const s = tile.image.width / 96;
  g.setTransform(s, 0, 0, s, s * (48 - x), s * (48 - z));
  g.lineJoin = 'round';
  const roads = [];
  for (const road of nearbyWays(x, z, 72)) {
    const nearest = nearestOnWay(road, x, z);
    if (!nearest || nearest.d2 > (70 + road.w) ** 2) continue;
    const path = new Path2D(),
      p = road.p;
    path.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]);
    roads.push({ path, w: road.w, kind: road.kind });
  }
  roads.sort((a, b) => b.kind - a.kind);
  const paint = (path, width, color) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke(path);
  };
  g.lineCap = 'round';
  for (const { path, w, kind } of roads)
    if (kind < 6) {
      paint(path, w + (kind < 4 ? 4.3 : 2.1), '#b6b0a4');
      paint(path, w + 0.38, '#dbd6cd');
    }
  for (const { path, w, kind } of roads)
    paint(path, w, kind < 4 ? '#60626a' : kind < 6 ? '#777678' : '#c2b7a3');
  g.lineCap = 'butt';
  g.setLineDash([3, 5]);
  for (const { path, w, kind } of roads) if (kind < 4 && w >= 5) paint(path, 0.15, '#eee8d9');
  g.setLineDash([]);
  tile.needsUpdate = true;
}
