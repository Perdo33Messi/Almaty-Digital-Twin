'use strict';
// Decode and georeference local orthophotos in browser memory.
let imported = null;
function importPanel() {
  const description = imported
    ? '<h3>当前叠加影像</h3><p id="filename"></p><p>原图 ' +
      f3(imported.rawW) +
      ' × ' +
      f3(imported.rawH) +
      ' px<br>原始像元 ' +
      imported.gsd.toPrecision(4) +
      ' m<br>三维纹理 ' +
      f3(imported.can.width) +
      ' × ' +
      f3(imported.can.height) +
      ' px</p><div class="toolsRow"><button class="solid" id="locateTif">定位影像</button><button class="solid" id="clearTif">移除影像</button></div>'
    : '';
  if (
    !panel(
      'import',
      '本地正射影像',
      description +
        '<p>可将阿拉木图的航测正射影像贴到三维地表。文件只在此页读取，刷新后恢复原图。只替换地表颜色，地形和建筑高度保持不变。</p><h3>GeoTIFF 要求</h3><p>北向上、WGS 84 / UTM 43N（EPSG:32643）、8 位 RGB 或 RGBA。单幅不超过 6,400 万像素，三维纹理长边最高 4,096 像素。</p><button class="solid" id="pickTif">选择 .tif 或 .tiff 文件</button><input type="file" id="tif" hidden accept=".tif,.tiff,image/tiff"><button class="solid" id="tryTif">试用内置山径影像</button><small id="progressTif"></small>',
    )
  )
    return;
  if (imported) {
    $('filename').textContent = imported.label;
    $('filename').style.overflowWrap = 'anywhere';
    $('locateTif').onclick = locateTif;
    $('clearTif').onclick = () => {
      removeImport();
      closePanel();
      note('已恢复原始影像');
    };
  }
  $('pickTif').onclick = () => $('tif').click();
  $('tif').onchange = (event) => {
    let file = event.target.files[0];
    if (file) loadTif(file);
  };
  $('tryTif').onclick = () => loadTif(null);
}
function removeImport() {
  if (U.customMap.value) U.customMap.value.dispose();
  U.ownPhoto.value = 0;
  U.customMap.value = null;
  imported = null;
  if (software) render.overlay(null);
  syncEpoch++;
  dirty = 1;
  $('attr').textContent = '© OpenStreetMap · Copernicus';
}
async function decodeTif(file) {
  const t = await GeoTIFF.fromArrayBuffer(await file.arrayBuffer()),
    img = await t.getImage(),
    keys = img.getGeoKeys();
  if (!keys || keys.ProjectedCSTypeGeoKey !== 32643) throw Error('需要 EPSG:32643 投影的 GeoTIFF。');
  const fd = img.getFileDirectory(),
    mat = fd.ModelTransformation;
  if (mat && (mat[1] || mat[4])) throw Error('请使用已纠正为北向上的影像。');
  const [sx, sy] = img.getResolution();
  if (!(sx > 0 && sy < 0)) throw Error('当前仅支持北向上的正射影像。');
  const [a, b, c, d] = img.getBoundingBox(),
    x = a - 658000,
    z = 4790000 - d,
    w = c - a,
    h = d - b;
  if (
    ![x, z, w, h].every(Number.isFinite) ||
    !(w > 0 && h > 0) ||
    Math.abs(x + w / 2) > 19200 ||
    z + h / 2 < -13800 ||
    z + h / 2 > 32200
  )
    throw Error('影像中心超出可探索范围。');
  const rawW = img.getWidth(),
    rawH = img.getHeight(),
    spp = img.getSamplesPerPixel();
  if (rawW * rawH > 64000000 || file.size > 256000000)
    throw Error('影像过大，请先裁切到 6,400 万像素和 256 MB 以内。');
  if (![3, 4].includes(spp) || fd.BitsPerSample[0] !== 8 || ![2, 6].includes(fd.PhotometricInterpretation))
    throw Error('请使用 8 位的彩色正射影像。');
  let ratio = Math.min(4096 / Math.max(rawW, rawH), 1),
    dw = Math.max(1, Math.round(rawW * ratio)),
    dh = Math.max(1, Math.round(rawH * ratio));
  let A = await img.readRGB({
    width: dw,
    height: dh,
    interleave: true,
    enableAlpha: true,
    resampleMethod: 'nearest',
  });
  let can = pixels(dw, dh),
    g = can.getContext('2d'),
    frame = g.createImageData(dw, dh),
    v = A.length / (dw * dh),
    noData = img.getGDALNoData();
  if (v !== 3 && v !== 4) throw Error('未能识别 RGB 通道。');
  for (let i = 0, j = 0; i < A.length; i += v, j += 4) {
    frame.data[j] = A[i];
    frame.data[j + 1] = A[i + 1];
    frame.data[j + 2] = A[i + 2];
    frame.data[j + 3] =
      v === 4
        ? A[i + 3]
        : noData !== null && A[i] === noData && A[i + 1] === noData && A[i + 2] === noData
          ? 0
          : 255;
  }
  g.putImageData(frame, 0, 0);
  return { x, z, w, h, rawW, rawH, gsd: sx, can, label: file.name, local: true };
}
async function loadTif(file) {
  let status = $('progressTif'),
    btn = $('pickTif'),
    demo = $('tryTif');
  btn.disabled = demo.disabled = true;
  status.textContent = '正在读取影像…';
  try {
    let data;
    if (file) data = await decodeTif(file);
    else {
      if (!orthoSource) orthoSource = await textureImage(orthoAsset);
      let can = pixels(4096, 3037),
        g = can.getContext('2d');
      g.drawImage(orthoSource, 0, 0, 4096, 3037);
      let pixels1 = g.getImageData(0, 0, 4096, 3037),
        v = pixels1.data;
      for (let i = 0; i < v.length; i += 4) if (v[i] + v[i + 1] + v[i + 2] < 33) v[i + 3] = 0;
      g.putImageData(pixels1, 0, 0);
      data = {
        x: ox0,
        z: oz0,
        w: 7500 * gsd,
        h: 5560 * gsd,
        gsd,
        rawW: 7500,
        rawH: 5560,
        can,
        label: 'Kazachka · KazAlpineClub',
      };
    }
    if (!status.isConnected || currentPanel !== 'import') return;
    removeImport();
    imported = data;
    U.rect.value.set(data.x, data.z, data.w, data.h);
    U.customMap.value = tex(data.can);
    U.ownPhoto.value = 1;
    if (software) render.overlay(data);
    syncEpoch++;
    locateTif();
  } catch (err) {
    status.textContent = '未能导入。' + String(err.message).slice(0, 128);
  } finally {
    btn.disabled = demo.disabled = false;
  }
}
function locateTif() {
  closePanel();
  interrupt();
  clearMeasure();
  let p = imported;
  if (!p) return;
  mode = 0;
  document
    .querySelectorAll('[data-mode]')
    .forEach((m) => m.classList.toggle('accent', m.dataset.mode === '0'));
  viewMode = 1;
  U.photo.value = 1;
  U.source.value = 0;
  pendingCity = pendingGround = true;
  flushDetails();
  $('legend').hidden = true;
  $('attr').textContent = p.local ? '本地影像 · Copernicus' : '© KazAlpineClub · Copernicus';
  navs.forEach((n) => n.classList.remove('chosen'));
  selected = -1;
  Object.assign(target, {
    x: p.x + p.w / 2,
    z: p.z + p.h / 2,
    alt: 0,
    ang: 68,
    yaw: eye.yaw,
    d: clamp(Math.max(p.h, p.w / camera.aspect) * 1.58, 42, 17700),
  });
  Object.assign(eye, target);
  flat = false;
  $('topBtn').innerText = '2D';
  flagDirty();
  note('已定位正射影像 · 可旋转查看地形', 2000);
}
