'use strict';
// Camera, WebGL lifecycle, lake reflections and image export.
function resize() {
  const w = innerWidth,
    h = innerHeight;
  mobile = w < 740;
  zoomDPR =
    Math.min(
      quality === 2 ? 2.4 : quality === 1 ? 1.6 : 1,
      Math.max(quality === 2 ? 1.5 : 1, devicePixelRatio),
    ) * (quality === 0 ? 0.8 : 1);
  zoomDPR = Math.min(zoomDPR, Math.sqrt(9000000 / (w * h)));
  if (render) {
    render.setPixelRatio(zoomDPR);
    render.setSize(w, h, false);
  }
  camera.aspect = w / h;
  camera.fov = mobile && h > w ? 62 : 45;
  camera.updateProjectionMatrix();
  $('pix').textContent = Math.round(w * zoomDPR) + ' × ' + Math.round(h * zoomDPR);
  if (orthoMode) drawOrtho();
  flagDirty();
}
function cameraPose() {
  const a = eye.ang * DR,
    r = eye.yaw * DR,
    l = eye.d * cos(a);
  ref.set(eye.x, height(eye.x, eye.z) + eye.alt, eye.z);
  let sx = eye.x - sin(r) * l,
    sz = eye.z + cos(r) * l;
  let sy = Math.max(ref.y + eye.d * sin(a), height(sx, sz) + Math.max(6, Math.min(eye.d * 0.048, 90)));
  if (walk.active) {
    ref.y = walk.avatar.root.position.y + eye.alt;
    const reach = walkCameraDistance(r, l);
    sx = eye.x - sin(r) * reach;
    sz = eye.z + cos(r) * reach;
    sy = Math.max(ref.y + Math.sqrt(Math.max(0, eye.d ** 2 - reach ** 2)), height(sx, sz) + 0.7);
  }
  camera.position.set(sx, sy, sz);
  camera.up.set(0, 1, 0);
  camera.lookAt(ref);
  camera.near = walk.active ? 0.16 : clamp(eye.d * 0.00165, 0.55, 25);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  projected.setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
}
function snapShot() {
  if (orthoMode) {
    downloadCanvas($('uav'), 'Kazachka');
    return;
  }
  const dim = render.getDrawingBufferSize(new V2()),
    scale = Math.min(software ? 2 : 3.5, 3840 / Math.max(dim.x, dim.y));
  render.setSize(
    Math.round((dim.x * scale) / render.getPixelRatio()),
    Math.round((dim.y * scale) / render.getPixelRatio()),
    false,
  );
  render.render(scene, camera);
  let t = pixels(canvas.width, canvas.height),
    g = t.getContext('2d');
  g.drawImage(canvas, 0, 0);
  g.fillStyle = '#000a';
  g.fillRect(0, t.height - 38, t.width, 38);
  g.fillStyle = 'white';
  g.font = '16px sans-serif';
  g.fillText(
    'Almaty    © OpenStreetMap contributors    ·    Contains modified Copernicus Sentinel data 2025    ·    Copernicus WorldDEM-30',
    18,
    t.height - 13,
  );
  downloadCanvas(t, 'Almaty');
  resize();
}
function downloadCanvas(el, name) {
  el.toBlob((b) => {
    if (!b) {
      note('无法导出当前画面');
      return;
    }
    saveFile(b, name + '.png');
    note('画面已导出  ·  ' + el.width + ' × ' + el.height);
  }, 'image/png');
}
function saveFile(blob, name) {
  const a = document.createElement('a'),
    href = URL.createObjectURL(blob);
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
function animate(t) {
  const dt = Math.min(software ? 0.28 : 0.09, Math.max(0.00001, clock.getDelta()));
  requestAnimationFrame(animate);
  if (document.hidden || !started || orthoMode) return;
  age += dt;
  frameNo++;
  advance(dt, t);
  updateLight(dt);
  if (
    !dirty &&
    !fly &&
    !auto &&
    !hiPending &&
    lightCycle === mode &&
    t - lastRender <
      (software
        ? traffic.visible
          ? 220
          : 50000
        : walk.active
          ? 65
          : traffic.visible || U.mirrorValid.value
            ? 33
            : 116) &&
    !pendingCity &&
    !pendingGround
  )
    return;
  cameraPose();
  const distScene = lastCenter.distanceTo(camera.position);
  if (
    (dirty || pendingGround || pendingCity || distScene > 55 || t - lastLOD > 450) &&
    (t - lastLOD > 95 || frameNo === 1)
  ) {
    let had = pendingCity || pendingGround;
    pendingCity = syncCity(frameNo === 1);
    pendingGround = syncGround(frameNo === 1) > 0;
    if (had || pendingCity || pendingGround) syncEpoch++;
    lastLOD = t;
    lastCenter.copy(camera.position);
  }
  vehicles();
  hud(t);
  reflectLake();
  render.render(scene, camera);
  lastRender = t;
  dirty = 0;
}
// One mirrored view per camera pose at the lake. Feed a neutral sampler to the reflection pass.
const mirrorCam = new T.PerspectiveCamera(),
  mirrorCenter = new V3(),
  mirrorFallback = new T.Texture();
let mirrorRT,
  mirrorKey = '';
function reflectLake() {
  if (software) return;
  const cp = camera.position,
    dd = dist(cp.x - 3580, cp.z - 21520);
  if (
    U.photo.value ||
    dd > 5750 ||
    cp.y <= 2508.5 ||
    !projected.intersectsSphere(new T.Sphere(new V3(3580, 2508, 21520), 715))
  ) {
    U.mirrorValid.value = 0;
    return;
  }
  const key = [
    ...cp.toArray().map(Math.round),
    ...ref.toArray().map(Math.round),
    camera.aspect.toFixed(3),
    camera.fov,
    Math.round(lightCycle * 20),
    quality,
    !!layers.trees,
  ].join('/');
  if (key === mirrorKey) {
    U.mirrorValid.value = 1;
    return;
  }
  const width = [384, 768, 1152][quality],
    heightPx = Math.round(width / camera.aspect);
  if (!mirrorRT)
    mirrorRT = new T.WebGLRenderTarget(width, heightPx, {
      depthBuffer: true,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
  mirrorRT.setSize(width, Math.min(1512, heightPx));
  mirrorCam.position.copy(cp);
  mirrorCam.position.y = 5017 - cp.y;
  mirrorCenter.copy(ref);
  mirrorCenter.y = 5017 - ref.y;
  mirrorCam.up.set(0, -1, 0);
  mirrorCam.lookAt(mirrorCenter);
  mirrorCam.fov = camera.fov;
  mirrorCam.aspect = camera.aspect;
  mirrorCam.near = 1;
  mirrorCam.far = 68000;
  mirrorCam.updateProjectionMatrix();
  mirrorCam.updateMatrixWorld();
  U.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
  U.mirrorMap.value = mirrorFallback;
  U.mirrorValid.value = 0;
  U.reflecting.value = 1;
  const old = render.getRenderTarget();
  render.setRenderTarget(mirrorRT);
  render.render(scene, mirrorCam);
  render.setRenderTarget(old);
  U.mirrorMap.value = mirrorRT.texture;
  U.mirrorValid.value = 1;
  U.reflecting.value = 0;
  mirrorKey = key;
}

function initGL() {
  let context = canvas.getContext('webgl2', {
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    preserveDrawingBuffer: false,
  });
  render = context
    ? new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false })
    : softwareRenderer();
  resize();
  initShaders();
  terrain();
  cityRoot = new T.Group();
  scene.add(cityRoot);
  buildSpecial();
  initCars();
}
async function start() {
  try {
    pct(16, '正在读取卫星影像');
    await nextFrame();
    await loadSceneAssets();

    pct(38, '正在构建天山地形');
    await nextFrame();
    elevation();
    pct(59, '正在载入建筑和路网');
    await nextFrame();
    vectors();
    for (const filename of ['terrain.bin.gz', 'vectors.bin.gz', 'trees.bin.gz', 'streets.json.gz'])
      rawAssets.delete(filename);
    pct(81, '正在绘制市中心');
    await nextFrame();
    initGL();
    initUI();
    // Wait for localised landmark captions before measuring their screen space.
    await Promise.resolve();
    cameraPose();
    started = true;
    openLinkedScene();
    window.addEventListener('hashchange', openLinkedScene);
    animate(performance.now());
    pct(100, '阿拉木图');
    await nextFrame();
    $('loading').classList.add('fade');
    setTimeout(() => $('loading').remove(), 870);
  } catch (e) {
    console.error(e);
    $('status').textContent =
      location.protocol === 'file:' && !inlineAssets
        ? '请通过本地服务器打开网页，或使用离线版。'
        : e instanceof AssetError
          ? '数据未能加载，请检查网络后重试。'
          : '三维显示未启动。请用支持 WebGL 2 的浏览器打开。';
    $('retry').hidden = false;
    $('retry').onclick = () => location.reload();
  }
}
