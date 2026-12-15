'use strict';
// Flight paths, keyboard movement and smooth camera transitions.
const icon = (i) => '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#' + i + '"/></svg>';
let orthoMode = false,
  orthoSource = null,
  orthoZoom = 1,
  ox = 2491,
  oz = 13125,
  orthoScale = 1,
  inspectLine,
  viewMode = 0,
  waypoints = [],
  lineLabels = [],
  pointers = new Map(),
  keys = new Set(),
  previousMap = '',
  lastCompass = -90,
  pinNodes = [],
  currentPanel = '',
  tourNext = 0,
  tourIndex = 0,
  lastHUD = -1000;
const navs = Array.from(document.querySelectorAll('.loc')),
  mini = $('mini'),
  hcan = $('headscale');
let mono = (v, k = 5) => v.toFixed(k),
  coords = (x, z) => {
    let [lon, lat] = ll(x, z);
    return mono(lat) + '° N  ' + mono(lon) + '° E';
  };
const riverPath = [
  [-2162.4, 671.6],
  [-2156.2, 714.7],
  [-2150.7, 737.4],
  [-2142.7, 757.4],
  [-2130.7, 780.8],
  [-2096.7, 839.3],
  [-2083.9, 873.9],
  [-2075.7, 909.8],
  [-2063.4, 982.2],
  [-2057.3, 1012.1],
  [-2052.1, 1044.3],
  [-2048.3, 1071.2],
  [-2033.5, 1184.7],
  [-2033.5, 1196.4],
  [-2036.0, 1214.1],
  [-2044.5, 1253.7],
  [-2056.6, 1307.5],
  [-2058.4, 1320.0],
  [-2058.9, 1333.4],
  [-2056.7, 1401.2],
  [-2053.5, 1507.2],
  [-2048.9, 1625.5],
  [-2046.8, 1657.7],
  [-2043.1, 1673.2],
  [-2034.1, 1692.5],
  [-2016.4, 1723.6],
  [-2004.6, 1741.8],
  [-1996.5, 1751.5],
  [-1907.4, 1842.6],
  [-1884.2, 1865.2],
  [-1870.7, 1879.2],
  [-1860.9, 1891.8],
  [-1808.0, 1964.1],
  [-1789.1, 1996.7],
  [-1771.8, 2035.7],
  [-1725.1, 2153.6],
  [-1675.3, 2256.4],
  [-1666.3, 2271.6],
  [-1657.8, 2280.3],
  [-1510.0, 2393.5],
  [-1440.1, 2478.5],
  [-1422.4, 2501.5],
  [-1375.2, 2576.4],
  [-1365.0, 2591.6],
  [-1354.3, 2608.2],
  [-1338.2, 2632.1],
  [-1310.9, 2675.8],
  [-1272.1, 2733.4],
  [-1211.3, 2830.8],
  [-1194.6, 2847.4],
  [-1176.2, 2865.1],
  [-1142.4, 2896.0],
  [-1119.4, 2922.4],
  [-1071.8, 2970.2],
  [-1032.6, 3010.8],
  [-1024.9, 3024.9],
  [-1017.3, 3040.2],
  [-997.4, 3059.5],
  [-988.7, 3064.9],
  [-887.7, 3112.4],
  [-660.4, 3206.4],
  [-607.2, 3230.1],
  [-520.6, 3271.3],
  [-455.4, 3307.6],
  [-385.4, 3354.4],
  [-348.7, 3378.5],
  [-297.4, 3416.2],
];
const shoreCurve = new T.CatmullRomCurve3(
  riverPath.map(([x, z]) => new V3(x, 0, z)),
  false,
  'centripetal',
);
shoreCurve.arcLengthDivisions = 1200;
const lengthRiver = shoreCurve.getLength();
let cruise = null,
  knownAction = '';
const showFlight = $('showFlight');
function cruiseLabel() {
  const key =
    selected +
    ':' +
    !!cruise +
    ':' +
    !!fly +
    ':' +
    !!auto +
    ':' +
    measureActive +
    ':' +
    flat +
    ':' +
    !!currentPanel +
    ':' +
    viewMode;
  if (key === knownAction) return;
  knownAction = key;
  showFlight.hidden = !!(
    fly ||
    auto ||
    measureActive ||
    flat ||
    currentPanel ||
    ![10, 4, 8].includes(selected) ||
    viewMode === 1
  );
  if (showFlight.hidden) return;
  showFlight.innerHTML =
    icon(cruise ? 'pause' : selected === 10 ? 'flight' : 'orbit') +
    (cruise ? '结束飞行' : selected === 10 ? '沿河飞行' : selected === 4 ? '环湖飞行' : '环绕雪峰');
  showFlight.classList.toggle('playing', !!cruise);
}
function riverCamera(s) {
  const at = (d) => shoreCurve.getPointAt(clamp(d / lengthRiver, 0, 1));
  const a = at(s),
    b = at(s + 62),
    ahead = at(s + 108),
    turn = b.clone().sub(a).normalize().dot(ahead.clone().sub(b).normalize());
  const distance = dist(b.x - a.x, b.z - a.z);
  const t = clamp((s - 110) / 500, 0, 1);
  const alt = 4 + 3.7 * Math.min(1, (1 - turn) * 15) + 1.5 * sin(t * PI);
  return {
    x: b.x,
    z: b.z,
    yaw: Math.atan2(b.x - a.x, a.z - b.z) / DR,
    d: Math.sqrt(distance * distance + 19 * 19),
    alt,
    ang: Math.atan2(19, distance) / DR,
  };
}
function flightStep(dt) {
  if (!cruise || fly) return;
  if (cruise.kind === 'river') {
    cruise.s += dt * 29;
    if (cruise.s >= lengthRiver - 112) {
      cruise = null;
      dirty = 1;
      return;
    }
    const q = riverCamera(cruise.s);
    q.yaw = eye.yaw + (((q.yaw - eye.yaw + 540) % 360) - 180);
    Object.assign(target, q);
  } else {
    target.yaw += dt * (selected === 4 ? 5.4 : 3.7);
    target.ang = (selected === 4 ? 13 : 8) + 4.5 * sin((age - cruise.start) * 0.12);
  }
  dirty = 1;
}
showFlight.onclick = () => {
  if (cruise) {
    interrupt();
    return;
  }
  if (selected === 10) {
    interrupt();
    let p = riverCamera(210);
    p.yaw = eye.yaw + (((p.yaw - eye.yaw + 540) % 360) - 180);
    fly = { s: { ...eye }, e: p, t: performance.now(), ms: 2600, lift: 350 };
    Object.assign(target, p);
    cruise = { kind: 'river', s: 210 };
  } else {
    const i = selected;
    go(i);
    fly.e.ang = i === 4 ? 13 : 8;
    fly.e.d = i === 4 ? 1340 : 3720;
    fly.e.yaw = eye.yaw;
    fly.ms = 1100;
    cruise = { kind: 'orbit', start: age };
  }
  dirty = 1;
  cruiseLabel();
};
function toggleUI() {
  const bare = stage.classList.toggle('bare');
  $('restoreUI').hidden = !bare;
  if (bare) {
    clearMeasure();
    closePanel();
  }
  $('bareBtn').setAttribute('aria-pressed', String(bare));
  flagDirty();
}
$('bareBtn').onclick = toggleUI;
$('restoreUI').onclick = toggleUI;

function choose(i) {
  if (i === -1) {
    selected = -1;
    navs.forEach((n) => n.classList.remove('chosen'));
    return;
  }
  selected = i;
  navs.forEach((b, j) => b.classList.toggle('chosen', j === places[i].ix));
  if (navs[places[i].ix])
    navs[places[i].ix].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}
function north() {
  if (orthoMode) return;
  interrupt();
  target.yaw = Math.round(eye.yaw / 360) * 360;
  dirty = 1;
}
function setAuto(s) {
  cruise = null;
  auto = s;
  $('picon').innerHTML = icon(auto ? 'pause' : 'play');
  $('ptitle').textContent = auto ? '暂停' : '巡游';
  $('tour').setAttribute('aria-label', auto ? '暂停巡游' : '开启巡游');
  if (s) {
    tourIndex = 0;
    go(0, true);
    tourNext = performance.now() + 7100;
  }
}
function interrupt() {
  cruise = null;
  if (auto) setAuto(false);
  if (fly) {
    fly = null;
    Object.assign(target, eye);
  }
  dirty = 1;
}
function go(i, byTour = false, reset = false) {
  if (walk.active) stopWalking();
  if (!byTour) interrupt();
  if (selected === -1 && viewMode === 1) {
    viewMode = 0;
    U.photo.value = 0;
    pendingCity = pendingGround = true;
  }
  if (orthoMode) closeOrtho();
  if (i === 10 && !layers.roads) {
    layers.roads = true;
    flushDetails();
  }
  if ([4, 8, 10].includes(i) && viewMode === 1) {
    viewMode = 0;
    U.photo.value = U.source.value = 0;
    pendingCity = pendingGround = true;
  }
  clearMeasure();
  closePanel();
  if (i === 5) {
    showOrtho();
    return;
  }
  if (flat) {
    flat = false;
    $('topBtn').innerText = '2D';
  }
  choose(i);
  let p = { ...places[i] };
  if (!byTour && !reset) p.yaw = eye.yaw;
  p.yaw = eye.yaw + (((((p.yaw - eye.yaw) % 360) + 540) % 360) - 180);
  let l = dist(p.x - eye.x, p.z - eye.z);
  fly = {
    s: { ...eye },
    e: p,
    t: performance.now(),
    ms: byTour ? 4500 : clamp(1150 + l * 0.079, 1200, 3400),
    lift: Math.min(l * 0.27, 5080),
  };
  Object.assign(target, p);
  flagDirty();
}
function advance(dt, t) {
  if (walk.active) return walkStep(dt);
  flightStep(dt);
  if (auto && t >= tourNext) {
    const seq = [0, 2, 1, 10, 3, 9, 4, 8];
    tourIndex = (tourIndex + 1) % seq.length;
    go(seq[tourIndex], true);
    tourNext = t + 9700;
  }
  if (fly) {
    let v = clamp((t - fly.t) / fly.ms, 0, 1),
      u = v * v * (3 - 2 * v),
      a = sin(u * PI);
    for (let k of ['x', 'z', 'd', 'yaw', 'ang', 'alt']) eye[k] = lerp(fly.s[k], fly.e[k], u);
    eye.d += fly.lift * a;
    eye.ang += Math.max(0, 48 - eye.ang) * a * clamp(fly.lift / 900, 0, 1);
    dirty = 1;
    if (v === 1) {
      fly = null;
      Object.assign(target, eye);
    }
  } else if (auto) {
    target.yaw += 3.65 * dt;
    dirty = 1;
  }
  if (keys.size) {
    let k = (n) => (keys.has(n) ? 1 : 0);
    let speed = dt * clamp(eye.d * 0.51, 32, 2600) * (k('ShiftLeft') || k('ShiftRight') ? 2.6 : 1);
    translate((k('KeyD') - k('KeyA')) * speed, (k('KeyW') - k('KeyS')) * speed);
    target.yaw += (k('ArrowRight') - k('ArrowLeft')) * dt * 57;
    if (!flat) target.ang += (k('ArrowDown') - k('ArrowUp')) * dt * 35;
    target.alt += (k('KeyE') - k('KeyQ')) * speed * 0.52;
  }
  target.d = clamp(target.d, 38, 18500);
  target.alt = clamp(target.alt, -8, 5300);
  target.ang = clamp(target.ang, 1.75, 89.99);
  target.x = clamp(target.x, -19200, 19200);
  target.z = clamp(target.z, -13800, 32200);
  if (!fly)
    for (let k of ['x', 'z', 'd', 'yaw', 'ang', 'alt']) {
      let delta = target[k] - eye[k];
      if (Math.abs(delta) > 0.001) {
        eye[k] += delta * (1 - Math.exp(-dt * 10));
        dirty = 1;
      } else eye[k] = target[k];
    }
}
function translate(u, v) {
  let a = target.yaw * DR;
  target.x += u * cos(a) + v * sin(a);
  target.z += u * sin(a) - v * cos(a);
  flagDirty();
}
function zoom(f, cx = innerWidth * 0.5, cy = innerHeight * 0.5) {
  interrupt();
  if (walk.active) {
    target.d = clamp(target.d * f, 4.2, 13);
    return;
  }
  if (orthoMode) {
    let [ax, az] = airPoint(cx, cy);
    orthoZoom = clamp(orthoZoom / f, 0.6, 28);
    fitAir();
    let [bx, bz] = airPoint(cx, cy);
    ox += ax - bx;
    oz += az - bz;
    drawOrtho();
  } else {
    if (f < 1 && flat) {
      let g = groundAt(cx, cy);
      if (g) {
        target.x = lerp(target.x, g.x, 1 - f);
        target.z = lerp(target.z, g.z, 1 - f);
      }
    }
    target.d = clamp(target.d * f, 38, 18500);
    target.alt *= clamp(f, 0.6, 1);
  }
}
function setFlat() {
  interrupt();
  if (flat) {
    flat = false;
    target.ang = prevAngle;
    $('topBtn').innerText = '2D';
  } else {
    flat = true;
    prevAngle = eye.ang;
    target.ang = 89.99;
    target.alt = 0;
    target.d = Math.max(445, eye.d);
    $('topBtn').innerText = '3D';
  }
}
