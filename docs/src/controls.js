'use strict';
// Compass, inset map, place labels, pointer gestures and keyboard shortcuts.
function nice(m) {
  let r = 10 ** Math.floor(Math.log10(m));
  return m / r >= 5 ? 5 * r : m / r >= 2 ? 2 * r : r;
}
function compass() {
  if (Math.abs(lastCompass - eye.yaw) < 0.07 && Math.round(lastCompass) === Math.round(eye.yaw)) return;
  lastCompass = eye.yaw;
  let g = hcan.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 420, 56);
  let yaw = ((eye.yaw % 360) + 360) % 360;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = Math.ceil((yaw - 60) / 5) * 5; i <= yaw + 60; i += 5) {
    let degree = (i + 360) % 360,
      x = 210 + (i - yaw) * 3.7,
      maj = degree % 15 === 0,
      dir = degree % 45 === 0;
    g.globalAlpha = clamp((208 - Math.abs(x - 210)) / 54, 0, 1);
    g.fillStyle = '#fff';
    g.fillRect(x, 25, dir ? 1.6 : 1, dir ? 10 : maj ? 7 : 4);
    if (maj && Math.abs(x - 210) > 39) {
      g.font = dir ? 'bold 14px Arial' : '12px Arial';
      g.fillText(dir ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][degree / 45] : degree, x, 14);
    }
  }
  g.globalAlpha = 1;
  g.fillStyle = '#93f5d3';
  g.beginPath();
  g.moveTo(205, 36);
  g.lineTo(215, 36);
  g.lineTo(210, 28);
  g.fill();
  g.font = 'bold 17px Arial';
  g.fillStyle = '#fff';
  g.fillText((Math.round(yaw) % 360 === 0 ? 'N  ' : '') + (Math.round(yaw) % 360) + '°', 210, 13);
}
let mapSpan = 2500;
function miniMap() {
  let x = orthoMode ? ox : eye.x,
    z = orthoMode ? oz : eye.z,
    w = mini.width,
    h = mini.height;
  let span = orthoMode ? 120 : walk.active ? 310 : clamp(eye.d * 2.65, 1450, 22000),
    code = [Math.round(x), Math.round(z), Math.round(eye.yaw), Math.round(span), orthoMode, orthoZoom].join(
      '/',
    );
  if (previousMap === code) return;
  previousMap = code;
  mapSpan = span;
  let g = mini.getContext('2d'),
    s = w / span;
  g.resetTransform();
  g.fillStyle = '#1a2a31';
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.scale(s, s);
  g.translate(-x, -z);
  if (orthoMode) g.drawImage(orthoSource, ox0, oz0, gsd * 7500, gsd * 5560);
  else {
    g.globalAlpha = 0.49;
    g.drawImage(coarse, -38400, -23040, 76800, 76800);
    g.drawImage(sat, -20480, -11240, 40960, 40960);
    g.globalAlpha = 1;
    g.fillStyle = '#0d232e80';
    g.fillRect(x - span, z - span, span * 2, span * 2);
    if (span < 9800) {
      let used = new Set();
      for (let b of blocks.values())
        if (Math.abs(b.cx - x) < span * 0.5 + 590 && Math.abs(b.cz - z) < span * 0.32 + 570) {
          for (let r of b.ways) {
            if (used.has(r) || (r.kind > 4 && r.kind !== 12 && r.kind !== 11 && r.kind !== 8)) continue;
            if (span > 5100 && r.kind >= 4 && r.kind !== 11) continue;
            used.add(r);
            let p = r.p;
            g.beginPath();
            g.moveTo(p[0], p[1]);
            for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
            if (r.kind >= 11) {
              g.fillStyle = r.kind === 11 ? '#356578' : '#305649b3';
              g.fill();
            } else {
              g.lineWidth = (r.kind <= 2 ? 3.9 : r.kind === 3 ? 2.2 : 1.35) / s;
              g.strokeStyle = r.kind <= 2 ? '#c8d4d2a3' : r.kind === 8 ? '#54879a' : '#93a6ad91';
              g.stroke();
            }
          }
        }
    }
  }
  g.restore();
  if (orthoMode) {
    g.strokeStyle = '#94fbde';
    g.lineWidth = 2;
    let a = (innerWidth / orthoScale) * s,
      b = (innerHeight / orthoScale) * s;
    g.strokeRect(w / 2 - a / 2, h / 2 - b / 2, a, b);
  } else {
    g.translate(w / 2, h / 2);
    g.rotate(eye.yaw * DR);
    let grad = g.createRadialGradient(0, 0, 8, 0, 0, 113);
    grad.addColorStop(0, '#bbffedb0');
    grad.addColorStop(1, '#93f5d300');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 113, -2.3, -0.84);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#172713';
    g.fillStyle = '#93f5d3';
    g.beginPath();
    g.moveTo(0, -22);
    g.lineTo(15, 16);
    g.lineTo(0, 10);
    g.lineTo(-15, 16);
    g.closePath();
    g.fill();
    g.stroke();
  }
  let meters = nice(span * 0.35);
  $('scale').textContent = meters >= 1000 ? meters / 1000 + ' km' : meters + ' m';
  $('scale').style.width = (meters / span) * mini.clientWidth + 'px';
}
function hud(t) {
  compass();
  drawMeasure();
  miniMap();
  cruiseLabel();
  $('elev').textContent = f3(camera.position.y);
  $('coord').textContent = coords(eye.x, eye.z);
  let used = [],
    W = innerWidth,
    H = innerHeight;
  let order = anchors
    .map(([id, h], i) => ({ id, h, i }))
    .sort(
      (a, b) => +(places[b.id].ix === places[selected]?.ix) - +(places[a.id].ix === places[selected]?.ix),
    );
  for (let { id, h, i } of order) {
    let p = places[id],
      x = p.x,
      z = p.z,
      active =
        p.ix === places[selected]?.ix &&
        (selected === id || (selected === 0 && id === 6) || (selected === 3 && id === 3)),
      d = dist(x - camera.position.x, z - camera.position.z),
      [sx, sy, vis] = viewport(x, height(x, z) + h, z),
      el = pinNodes[i],
      w = el.offsetWidth || 106;
    vis =
      vis &&
      !walk.active &&
      selected !== -1 &&
      layers.pins &&
      !measureActive &&
      sx > w / 2 + 8 &&
      sx < W - w / 2 - 8 &&
      sy > 121 &&
      sy < H - 130 &&
      d < Math.max(6200, eye.d * 2.1);
    if ((id === 4 || id === 8) && selected === id && d < 5500) vis = false;
    if ((id === 10 && (d < 180 || d > 2400)) || (id === 8 && d > 7800)) vis = false;
    if (vis && d > 650)
      for (let j = 1; j < 12; j++) {
        let r = j / 12;
        if (
          height(lerp(camera.position.x, x, r), lerp(camera.position.z, z, r)) >
          lerp(camera.position.y, height(x, z) + h, r) + 17
        ) {
          vis = false;
          break;
        }
      }
    if (vis && used.some(([a, b, c]) => Math.abs(sx - a) < (c + w) / 2 + 14 && Math.abs(sy - b) < 66))
      vis = false;
    if (
      vis &&
      ((sx < 296 && sy < 156) ||
        (sx > W - 300 && sy < 158) ||
        (Math.abs(sx - W / 2) < 238 && sy < 151) ||
        (sx > W - 138 && Math.abs(sy - H / 2) < 230) ||
        (sx < 245 && sy > H - 196))
    )
      vis = false;
    if (vis) {
      used.push([sx, sy, w]);
      el.style.left = sx + 'px';
      el.style.top = sy + 'px';
      el.classList.toggle('on', active);
    }
    el.style.visibility = vis ? 'visible' : 'hidden';
  }
  drawStreetNames(t, used);
}
function input(c) {
  let down = 0,
    prev = null,
    traveled = 0,
    lastTap = 0,
    lx = 0,
    ly = 0;
  function pen(e) {
    return { x: e.clientX, y: e.clientY };
  }
  function pinch() {
    let [a, b] = Array.from(pointers.values());
    return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, l: dist(a.x - b.x, a.y - b.y) };
  }
  c.oncontextmenu = (e) => e.preventDefault();
  c.onpointerdown = (e) => {
    interrupt();
    c.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, pen(e));
    down = e.button;
    traveled = pointers.size > 1 ? 20 : 0;
    prev = pointers.size === 2 ? pinch() : pen(e);
  };
  c.onpointermove = (e) => {
    if (!pointers.has(e.pointerId) || !prev) return;
    pointers.set(e.pointerId, pen(e));
    let cur = pointers.size >= 2 ? pinch() : pen(e),
      dx = cur.x - prev.x,
      dy = cur.y - prev.y;
    traveled += dist(dx, dy);
    if (cur.l && prev.l) zoom(clamp(prev.l / cur.l, 0.65, 1.6), cur.x, cur.y);
    if (walk.active) {
      target.yaw -= dx * 0.31;
      target.ang = clamp(target.ang + dy * 0.19, 2, 57);
    } else if (orthoMode) {
      ox -= dx / orthoScale;
      oz -= dy / orthoScale;
      drawOrtho();
    } else if (down !== 0 || e.shiftKey || flat || pointers.size >= 2) {
      let sc = (2 * Math.tan(camera.fov * DR * 0.5) * eye.d) / innerHeight;
      translate(-dx * sc, (dy * sc) / Math.max(0.34, sin(eye.ang * DR)));
    } else {
      target.yaw -= dx * 0.235;
      target.ang = clamp(target.ang + dy * 0.16, 1.75, 89.99);
    }
    prev = cur;
    flagDirty();
  };
  c.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    prev = Array.from(pointers.values())[0] || null;
    if (!walk.active && e.button === 0 && traveled < 6 && !pointers.size) {
      let t = performance.now(),
        x = e.clientX,
        y = e.clientY;
      if (t - lastTap < 370 && dist(x - lx, y - ly) < 15 && !measureActive) {
        closePanel();
        if (orthoMode) zoom(0.58, x, y);
        else {
          let p = groundAt(x, y);
          if (p) {
            target.x = p.x;
            target.z = p.z;
            target.d = Math.max(64, eye.d * 0.53);
            target.alt = 0;
          }
        }
        lastTap = 0;
      } else {
        tap(x, y);
        lastTap = t;
        lx = x;
        ly = y;
      }
    }
  };
  c.onpointercancel = () => {
    pointers.clear();
    prev = null;
  };
  c.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 15 : 1) * 0.0015, -0.55, 0.55)), e.clientX, e.clientY);
  };
}
function positionPanel() {
  let x = orthoMode ? ox : eye.x,
    z = orthoMode ? oz : eye.z,
    [lon, lat] = ll(x, z);
  if (
    !panel(
      'position',
      '坐标定位',
      '<p>当前观察中心 · WGS 84</p><label>纬度 N<input class="numField" id="lat" type="number" step="any" value="' +
        lat.toFixed(6) +
        '"></label><label>经度 E<input class="numField" id="lon" type="number" step="any" value="' +
        lon.toFixed(6) +
        '"></label><button class="solid" id="jump">飞到此处</button><hr><h3>当前中心 · UTM 43N</h3><p class="numbers">E  ' +
        (x + 658000).toFixed(1) +
        ' m<br>N  ' +
        (4790000 - z).toFixed(1) +
        ' m</p><p>地面模型高程约 ' +
        Math.round(height(x, z)) +
        ' m。坐标显示位数仅供定位，精度取决于底图与地形数据。</p><small id="pointMsg"></small>',
    )
  )
    return;
  $('jump').onclick = () => {
    let lon = $('lon').valueAsNumber,
      lat = $('lat').valueAsNumber;
    if (!(lon > 76 && lon < 78 && lat > 42 && lat < 44)) {
      $('pointMsg').textContent = '请输入阿拉木图附近的经纬度。';
      return;
    }
    let [e, n] = utm.forward([lon, lat]),
      x = e - 658000,
      z = 4790000 - n;
    if (Math.abs(x) > 19200 || z < -13800 || z > 32200) {
      $('pointMsg').textContent = '这组坐标在可探索区域以外。';
      return;
    }
    interrupt();
    closePanel();
    clearMeasure();
    if (orthoMode && inAir(x, z)) {
      ox = x;
      oz = z;
      drawOrtho();
      return;
    }
    if (orthoMode) closeOrtho();
    flat = true;
    $('topBtn').innerText = '3D';
    navs.forEach((b) => b.classList.remove('chosen'));
    selected = -2;
    Object.assign(target, { x, z, alt: 0, ang: 89.99, yaw: eye.yaw, d: 530 });
    Object.assign(eye, target);
    dirty = 1;
    pendingCity = pendingGround = true;
    note(coords(x, z));
  };
}

function initUI() {
  initExploration();
  $('coord').onclick = positionPanel;
  document.querySelectorAll('[data-icon]').forEach((n) => {
    n.innerHTML = icon(n.dataset.icon);
    n.title = window.almatySourceAttribute(n, 'aria-label') || '';
  });
  for (let [id, h] of anchors) {
    let el = document.createElement('button');
    el.className = 'poi';
    el.innerHTML =
      '<span class="tag">' +
      icon(id === 4 || id === 3 || id === 8 ? 'height' : 'pin') +
      places[id].name +
      '</span><i class="stem"></i><i class="bead"></i>';
    el.onclick = () => go(id);
    $('markers').appendChild(el);
    pinNodes.push(el);
  }
  navs.forEach((n, i) => (n.onclick = () => go(sceneIds[i])));
  $('tour').onclick = () => {
    if (auto) {
      interrupt();
      return;
    }
    setAuto(true);
  };
  $('resetBtn').onclick = () => go(0, false, true);
  $('topBtn').onclick = setFlat;
  $('direction').onclick = north;
  $('layerBtn').onclick = panelLayers;
  $('helpBtn').onclick = help;
  $('dataBtn').onclick = info;
  $('ruler').onclick = ruler;
  $('stopMeasure').onclick = clearMeasure;
  $('undoBtn').onclick = () => {
    waypoints.pop();
    drawMeasure();
  };
  $('geoBtn').onclick = geoOut;
  $('zin').onclick = () => zoom(0.69);
  $('zout').onclick = () => zoom(1 / 0.69);
  $('ret').onclick = closeOrtho;
  $('capture').onclick = snapShot;
  $('fullBtn').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      note('当前浏览器不支持页面全屏，请用浏览器全屏模式。');
    }
  };
  document.onfullscreenchange = () => {
    $('fullBtn').innerHTML = icon(document.fullscreenElement ? 'out' : 'full');
    resize();
  };
  document.querySelectorAll('[data-mode]').forEach(
    (n) =>
      (n.onclick = () => {
        mode = +n.dataset.mode;
        document.querySelectorAll('[data-mode]').forEach((m) => m.classList.toggle('accent', n === m));
        flagDirty();
      }),
  );
  mini.onclick = (e) => {
    let r = mini.getBoundingClientRect(),
      dx = ((e.clientX - r.left - r.width * 0.5) * mapSpan) / r.width,
      dz = ((e.clientY - r.top - r.height * 0.5) * mapSpan) / r.width;
    if (orthoMode) {
      ox += dx;
      oz += dz;
      drawOrtho();
    } else {
      interrupt();
      target.x += dx;
      target.z += dz;
      target.alt = 0;
    }
  };
  input(canvas);
  input($('uav'));
  window.addEventListener('resize', resize);
  window.addEventListener('blur', () => {
    keys.clear();
    pointers.clear();
    releasePad();
  });
  document.onkeydown = (e) => {
    if (
      e.target.tagName === 'SELECT' ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      (e.target.tagName === 'INPUT' && e.code !== 'Escape')
    )
      return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyV' && !e.repeat) {
      toggleUI();
      return;
    }
    if (stage.classList.contains('bare') && ['Escape', 'KeyM'].includes(e.code)) {
      toggleUI();
      if (e.code === 'Escape') return;
    }
    if (e.code === 'KeyF' && !e.repeat && !orthoMode) {
      if (walk.active) stopWalking();
      else startWalking(currentPanel === 'street' ? selectedStreet : null);
      return;
    }
    if (walk.active) {
      if (e.code === 'Escape') {
        if (currentPanel) closePanel();
        else stopWalking();
      } else if (/^(Key[WASD]|Arrow.*|Shift.*)$/.test(e.code)) {
        keys.add(e.code);
      } else if (e.code === 'KeyR') north();
      return;
    }
    if (e.code === 'Escape') {
      if (currentPanel) closePanel();
      else if (measureActive) clearMeasure();
      else if (orthoMode) closeOrtho();
      else interrupt();
      return;
    }
    if (e.code === 'Space' && !e.repeat) return $('tour').click();
    if (e.code === 'KeyR') return go(0, false, true);
    if (e.code === 'KeyM' && !e.repeat) return ruler();
    if (e.key === '+' || e.key === '=') zoom(0.85);
    if (e.key === '-') zoom(1 / 0.85);
    if (/^Digit[1-8]$/.test(e.code) && !e.repeat) return navs[Number(e.code.at(-1)) - 1].click();
    if (!orthoMode && /^(Key[WASDEQ]|Arrow.*|Shift.*)$/.test(e.code)) {
      interrupt();
      keys.add(e.code);
    }
  };
  document.onkeyup = (e) => keys.delete(e.code);
}
