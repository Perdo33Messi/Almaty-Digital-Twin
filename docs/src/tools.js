'use strict';
// Map picking, measurement, data notes, layer controls and aerial view.
function pointerRay(cx, cy) {
  ray.setFromCamera(pointer.set((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2), camera);
  return ray;
}
function groundAt(x, y) {
  if (orthoMode) {
    let [u, w] = airPoint(x, y);
    return new V3(u, height(u, w), w);
  }
  let r = pointerRay(x, y).ray,
    o = r.origin,
    d = r.direction,
    p = new V3();
  let lo = 0;
  for (let k = 3; k < 52000; k += clamp(k * 0.017, 3, 94)) {
    r.at(k, p);
    if (p.y <= height(p.x, p.z)) {
      for (let n = 0; n < 16; n++) {
        let u = (lo + k) * 0.5;
        r.at(u, p);
        if (p.y > height(p.x, p.z)) lo = u;
        else k = u;
      }
      r.at(k, p);
      return Math.abs(p.x) > 38100 || p.z < -22900 || p.z > 53200 ? null : p;
    }
    lo = k;
  }
}
function viewport(x, y, z) {
  if (orthoMode)
    return [(x - ox) * orthoScale + innerWidth * 0.5, (z - oz) * orthoScale + innerHeight * 0.5, true];
  let u = new V3(x, y, z).project(camera);
  return [((u.x + 1) * innerWidth) / 2, ((1 - u.y) * innerHeight) / 2, u.z > -1 && u.z < 1];
}
function tap(x, y) {
  if (measureActive) {
    let p = groundAt(x, y);
    if (!p) return note('请点击地表选点');
    if (orthoMode && !inAir(p.x, p.z)) return note('请在航拍范围内选点');
    if (waypoints.length && p.distanceTo(waypoints.at(-1)) < 0.05) return;
    waypoints.push(p);
    drawMeasure();
    return;
  }
  if (orthoMode) return;
  if (currentPanel) closePanel();
  if (pickStreetLabel(x, y)) return;
  let candidates = [landmarks];
  for (let b of blocks.values()) if (b.mesh && b.mesh.visible) candidates.push(b.mesh);
  if (!layers.build || U.photo.value > 0.5) return;
  let hit = pointerRay(x, y).intersectObjects(candidates, false)[0];
  if (!hit) return;
  let g = groundAt(x, y);
  if (g && hit.distance > g.distanceTo(camera.position) + 3) return;
  let a = hit.object.userData.ranges.find((it) => it[0] > hit.faceIndex)?.[1];
  if (!a) return;
  interrupt();
  inspect(a);
}
function inspect(a) {
  let source = ['地图高度记录', '按楼层数换算', '按用途与面积估算'][(a.f >> 2) & 3];
  let k = ((a.f >> 2) & 3) === 0 ? '标注高度' : '估算高度';
  panel(
    'inspect',
    a.name || (a.f & 16 ? '建筑构件' : '建筑信息'),
    '<p class="numbers">' +
      coords(a.x, a.z) +
      '</p><hr><div class="line">' +
      k +
      '<b>' +
      a.h.toFixed(1) +
      ' m</b></div><div class="line">地面模型高程<b>约 ' +
      Math.round(height(a.x, a.z)) +
      ' m</b></div><div class="line">高度来源<b>' +
      source +
      '</b></div><p>高度以当地模型地面为基准。建筑构件可能只占整栋楼的一部分。</p><a href="https://www.openstreetmap.org/' +
      (a.node ? 'node' : 'way') +
      '/' +
      a.id +
      '" target="_blank" rel="noopener">查看 OSM 原始要素</a><button class="solid" id="focusB">围绕此处观察</button>',
  );
  $('focusB').onclick = () => {
    target.x = a.x;
    target.z = a.z;
    target.alt = a.h * 0.45;
    target.d = Math.max(130, a.h * 3.2);
    target.ang = flat ? 89.99 : 21;
    flagDirty();
  };
  if (a.p) {
    const ps = [];
    for (let i = 0; i <= a.p.length; i += 2)
      ps.push(new V3(a.p[i % a.p.length], height(a.x, a.z) + a.h + 0.65, a.p[(i + 1) % a.p.length]));
    inspectLine = new T.Line(
      new T.BufferGeometry().setFromPoints(ps),
      new T.LineBasicMaterial({ color: 0x93f5d3, depthTest: false }),
    );
    inspectLine.renderOrder = 9;
    scene.add(inspectLine);
    dirty = 1;
  }
}
function clearMeasure() {
  measureActive = false;
  waypoints = [];
  $('ruler').classList.remove('active');
  stage.classList.remove('measure');
  $('measureUI').hidden = true;
  $('route').innerHTML = '';
  $('dots').innerHTML = '';
  dirty = 1;
}
function ruler() {
  if (measureActive) return clearMeasure();
  closePanel();
  interrupt();
  measureActive = true;
  $('ruler').classList.add('active');
  stage.classList.add('measure');
  $('measureUI').hidden = false;
  drawMeasure();
}
function drawMeasure() {
  if (!measureActive) return;
  let total = 0,
    markup = '',
    points = '',
    nums = [];
  for (let i = 0; i < waypoints.length; i++) {
    let p = waypoints[i],
      v = viewport(p.x, p.y, p.z);
    if (i) {
      let b = waypoints[i - 1];
      total += dist(p.x - b.x, p.z - b.z);
    }
    if (v[2]) {
      points += v[0].toFixed(1) + ',' + v[1].toFixed(1) + ' ';
      markup += '<i class="mdot" style="top:' + v[1] + 'px;left:' + v[0] + 'px"></i>';
      if (i)
        markup +=
          '<div class="mdText" style="top:' +
          v[1] +
          'px;left:' +
          v[0] +
          'px">' +
          measureText(total) +
          '</div>';
    } else nums.push(i);
  }
  $('route').innerHTML = nums.length ? '' : '<polyline points="' + points + '"/>';
  $('dots').innerHTML = markup;
  let n = waypoints.length;
  $('distance').textContent =
    n < 1
      ? '点击地图选取起点'
      : n === 1
        ? coords(waypoints[0].x, waypoints[0].z)
        : '水平距离  ' + measureText(total);
  $('seg').textContent =
    n < 2
      ? n
        ? '继续点击添加测点'
        : orthoMode
          ? '按正射影像像素比例量算'
          : '按地表投影量算 · Esc 结束'
      : orthoMode
        ? n + ' 个测点 · 正射量算'
        : '首尾高差约 ' + Math.round(waypoints.at(-1).y - waypoints[0].y) + ' m · ' + n + ' 点';
  $('undoBtn').disabled = n === 0;
  $('geoBtn').disabled = n < 2;
}
function geoOut() {
  const coords = waypoints.map((p) => ll(p.x, p.z));
  const geo = {
    type: 'Feature',
    properties: {
      name: 'Almaty',
      base: orthoMode ? 'OpenAerialMap · KazAlpineClub CC BY 4.0' : 'OSM / Copernicus WorldDEM-30',
      measurement: 'approximate, horizontal grid distance',
      length_m: waypoints.reduce(
        (s, p, i) => s + (i ? dist(p.x - waypoints[i - 1].x, p.z - waypoints[i - 1].z) : 0),
        0,
      ),
    },
    geometry: { type: 'LineString', coordinates: coords },
  };
  saveFile(
    new Blob([JSON.stringify(geo, null, 2)], { type: 'application/geo+json' }),
    'Almaty-measurement.geojson',
  );
}
function closePanel() {
  $('panel').hidden = true;
  currentPanel = '';
  $('layerBtn').classList.remove('active');
  if (inspectLine) {
    scene.remove(inspectLine);
    inspectLine.geometry.dispose();
    inspectLine.material.dispose();
    inspectLine = null;
    dirty = 1;
  }
}
function panel(key, title, html) {
  if (currentPanel === key && key !== 'inspect') {
    closePanel();
    return false;
  }
  closePanel();
  currentPanel = key;
  const p = $('panel');
  p.innerHTML =
    '<div class="line"><h2>' +
    title +
    '</h2><button class="shut" aria-label="关闭" id="hidePanel">' +
    icon('close') +
    '</button></div>' +
    html;
  p.hidden = false;
  p.scrollTop = 0;
  $('hidePanel').onclick = closePanel;
  return true;
}
function panelLayers() {
  let snowHTML =
    software || viewMode === 1
      ? ''
      : '<hr><div class="line"><span>模拟雪线</span><span class="numbers" id="snowLevel">' +
        Math.round(U.snowline.value) +
        ' m</span></div><input id="snowSet" aria-label="模拟雪线" type="range" min="2400" max="4250" step="50" value="' +
        U.snowline.value +
        '"><small id="snowNote">拖动滑块改变山上积雪的范围。</small>';
  let rows = [
    ['build', '三维建筑'],
    ['trees', '树木'],
    ['roads', '道路与公园'],
    ['names', '街道名称'],
    ['cars', '模拟车流'],
    ['pins', '地标名称'],
    ['grid', '100 m 参考网格'],
  ];
  let pills = (key, names, index) =>
    '<div class="pick" id="' +
    key +
    '">' +
    names.map((s, i) => '<button class="' + (index === i ? 'on' : '') + '">' + s + '</button>').join('') +
    '</div>';
  if (
    !panel(
      'layers',
      '图层与画质',
      pills('styles', ['城市模型', '卫星影像', '楼高来源'], viewMode) +
        rows
          .map(
            ([id, s]) =>
              '<label>' +
              s +
              '<input type="checkbox" id="' +
              id +
              'Check" ' +
              (layers[id] ? 'checked' : '') +
              '></label>',
          )
          .join('') +
        '<hr><div class="line">画布尺寸<span class="numbers" id="resLabel">' +
        $('pix').textContent +
        '</span></div>' +
        pills('quality', ['流畅', '高清', '超清'], quality) +
        snowHTML +
        '<small>' +
        (software ? '兼容模式 · 交互时自动降低绘制分辨率' : 'WebGL 2 · 硬件加速模式') +
        '</small><button id="importBtn" class="solid">本地正射影像 · GeoTIFF</button><div class="toolsRow"><button id="how" class="solid">操作指南</button><button class="solid" id="sources">数据说明</button></div>',
    )
  )
    return;
  $('layerBtn').classList.add('active');
  if ($('snowSet'))
    $('snowSet').oninput = (e) => {
      U.snowline.value = +e.target.value;
      mirrorKey = '';
      $('snowLevel').textContent = e.target.value + ' m';
      flagDirty();
    };
  function bind(id, fn) {
    let nodes = Array.from($(id).children);
    nodes.forEach(
      (n, i) =>
        (n.onclick = () => {
          nodes.forEach((m) => m.classList.toggle('on', m === n));
          fn(i);
          flagDirty();
        }),
    );
  }
  bind('styles', (m) => {
    viewMode = m;
    if (m === 1) interrupt();
    U.photo.value = +(m === 1);
    U.source.value = +(m === 2);
    if (selected === -1 && m !== 1) selected = 5;
    if (m === 2) layers.build = $('buildCheck').checked = true;
    $('legend').hidden = m !== 2;
    flushDetails();
    pendingCity = true;
    closePanel();
    panelLayers();
  });
  bind('quality', (q) => {
    quality = q;
    resize();
    $('resLabel').textContent = $('pix').textContent;
    flushDetails();
    pendingCity = true;
  });
  for (let [id] of rows)
    $(id + 'Check').onchange = (e) => {
      layers[id] = e.target.checked;
      U.grid.value = +layers.grid;
      if (id === 'build' || id === 'trees' || id === 'roads' || id === 'cars') {
        if (viewMode === 1 && layers[id]) $('styles').children[0].click();
        if (viewMode === 2 && id === 'build' && !layers.build) $('styles').children[0].click();
        flushDetails();
        pendingCity = true;
      }
      flagDirty();
    };
  $('importBtn').onclick = importPanel;
  $('how').onclick = help;
  $('sources').onclick = info;
}
function help() {
  panel(
    'help',
    '飞行与探索',
    '<div class="line">步行模式<kbd>F / Esc</kbd></div><p>WASD / 方向键移动 · Shift 奔跑 · 拖动转向</p><hr><div class="line"><span>环绕 / 改变俯仰</span><kbd>左键拖动</kbd></div><div class="line">平移地图<kbd>右键拖动</kbd></div><div class="line">推近 / 拉远<kbd>滚轮或双指</kbd></div><div class="line">移动观察点<kbd>W A S D</kbd></div><div class="line">上升 / 下降<kbd>E / Q</kbd></div><div class="line">改变方向<kbd>方向键</kbd></div><div class="line">加速<kbd>Shift</kbd></div><div class="line">播放或暂停巡游<kbd>空格</kbd></div><div class="line">隐藏或显示界面<kbd>V</kbd></div><div class="line">选择景点<kbd>1 – 8</kbd></div><div class="line">恢复初始视角<kbd>R</kbd></div><p>在叶森泰河、大阿拉木图湖或天山视角，点击景点栏上方的按钮开始飞行。拖动地图或按 Esc 即可停止。</p><hr><p>单击建筑查看高度来源，双击地面飞到该处。单击小地图快速移动，点击下方坐标可输入经纬度，点击上方方位尺可转向正北。</p><p>手机上单指旋转，双指平移或缩放。进入航拍实景后，单指即可平移。</p><p>点击量尺逐点测量水平距离，可导出 WGS84 格式的 GeoJSON 折线。</p>',
  );
}
function info() {
  panel(
    'info',
    '数据与精度',
    '<h3>覆盖范围</h3><p>地形范围约 76.8 × 76.8 km。建筑集中在主城区，部分郊区和山区仅有地形与卫星影像。场景使用 WGS 84 / UTM 43N（EPSG:32643）米制坐标。小地图与方位尺以格网北为准。</p><h3>建筑与路网</h3><p>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>，ODbL 1.0。来源为 <a href="https://download.geofabrik.de/asia/kazakhstan.html" target="_blank" rel="noopener">Geofabrik</a> 2026-12-12 哈萨克斯坦数据。经裁选和简化，包含 ' +
      f3(meta.b) +
      ' 条建筑及构件记录，' +
      f3(meta.r) +
      ' 段道路与路径。</p><p>' +
      f3(meta.s[0]) +
      ' 条有高度标签，' +
      f3(meta.s[1]) +
      ' 条按楼层换算，' +
      f3(meta.s[2]) +
      ' 条基于用途与面积估算。立面、材质、树冠、光照、车辆及地标细部为模拟。部分地标用独立近似模型替换。</p><h3>地形和卫星影像</h3><p><a href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM" target="_blank" rel="noopener">Copernicus GLO-30</a> 数字表面模型，约 30 m 栅格，EGM2008 高程。市区经平滑处理。Sentinel-2C L2A 真彩色，2025-07-23，主区域源像元 10 m，外围缩采样至 30 m。视距与画质会影响显示细节。</p><p>湖岸依据卫星影像估算。山体光影、雪线、河宽、水面与流速均为视觉模拟，不代表实时水文或气象状况。动态水面需启用 WebGL 2。</p><h3>无人机正射影像</h3><p>© KazAlpineClub / Viktor Kho，2025-07-15，<a href="https://map.openaerialmap.org/#/76.973,43.1276,18" target="_blank" rel="noopener">OpenAerialMap</a>，<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>。保留原始采样间距约 1.36 cm/px，裁切、压缩为 7,500 × 5,560 像素，仅覆盖山径局部。黑色为无影像区域。</p><p><b>像元尺寸不代表定位精度。</b> 未做现场控制点或独立精度检核。量距采用投影平面，坐标与高程仅供探索和初步分析，不能用于工程放样、确权或导航。</p><small>Contains modified Copernicus Sentinel data 2025. Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</small><small>Three.js · proj4js · fflate · GeoTIFF.js</small>',
  );
}
let oldPlace = 0,
  preAir = null;
const ox0 = 2439.948995326413,
  oz0 = 13087.400980336084,
  gsd = 0.013611175153571548;
const airPoint = (x, y) => [
  ox + (x - innerWidth / 2) / orthoScale,
  oz + (y - innerHeight / 2) / orthoScale,
];
function fitAir() {
  orthoScale = orthoZoom * Math.max(innerWidth / 94, innerHeight / 57);
}
function inAir(x, z) {
  return x >= ox0 && x <= ox0 + 7500 * gsd && z >= oz0 && z <= oz0 + 5560 * gsd;
}
async function showOrtho() {
  oldPlace = selected < 0 ? 0 : selected;
  choose(5);
  orthoMode = true;
  stage.classList.add('ortho');
  $('uav').hidden = false;
  $('aerialTag').hidden = false;
  $('attr').textContent = '© KazAlpineClub · CC BY 4.0';
  $('aleg').textContent = '正射影像比例尺';
  $('uav').style.backgroundColor = '#17252a';
  ox = 2491;
  oz = 13128;
  orthoZoom = 1.3;
  if (!orthoSource) {
    note('载入 7,500 × 5,560 像素航拍影像', 1100);
    try {
      orthoSource = await textureImage(orthoAsset);
    } catch {
      if (orthoMode) closeOrtho();
      note('航拍图加载失败，请重试。');
      return;
    }
  }
  if (orthoMode) drawOrtho();
}
function closeOrtho() {
  orthoMode = false;
  stage.classList.remove('ortho');
  $('uav').hidden = true;
  $('aerialTag').hidden = true;
  $('attr').innerHTML = imported
    ? imported.local
      ? '本地影像 · Copernicus'
      : '© KazAlpineClub · Copernicus'
    : '<a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer" target="_blank">© OpenStreetMap</a> · Copernicus';
  $('aleg').textContent = '镜头海拔';
  choose(oldPlace);
  clearMeasure();
  previousMap = '';
  dirty = 1;
}
function drawOrtho() {
  if (!orthoMode || !orthoSource) return;
  fitAir();
  ox = clamp(ox, 2450, 2526);
  oz = clamp(oz, 13100, 13155);
  let c = $('uav'),
    s = zoomDPR,
    w = innerWidth,
    h = innerHeight;
  if (c.width !== Math.round(w * s) || c.height !== Math.round(h * s)) {
    c.width = Math.round(w * s);
    c.height = Math.round(h * s);
  }
  let g = c.getContext('2d');
  g.setTransform(s, 0, 0, s, 0, 0);
  g.fillStyle = '#17252a';
  g.fillRect(0, 0, w, h);
  g.drawImage(
    orthoSource,
    (ox0 - ox) * orthoScale + w / 2,
    (oz0 - oz) * orthoScale + h / 2,
    7500 * gsd * orthoScale,
    5560 * gsd * orthoScale,
  );
  if (layers.grid) {
    g.strokeStyle = '#a8fed759';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 2440; x < 2544; x += 5) {
      let a = (x - ox) * orthoScale + w / 2;
      g.moveTo(a, 0);
      g.lineTo(a, h);
    }
    for (let z = 13085; z < 13165; z += 5) {
      let a = (z - oz) * orthoScale + h / 2;
      g.moveTo(0, a);
      g.lineTo(w, a);
    }
    g.stroke();
  }
  if (layers.grid) {
    g.fillStyle = '#fff';
    g.font = '13px sans-serif';
    g.fillText('5 m', 16, 93);
  }
  drawMeasure();
  miniMap();
  let value = nice(90 / orthoScale);
  $('elev').textContent = value;
  $('aleg').innerHTML =
    '<div style="margin-left:auto;width:' +
    value * orthoScale +
    'px;height:7px;border:solid #fff;border-width:0 1px 1px"></div>';
  $('coord').textContent = coords(ox, oz);
}
