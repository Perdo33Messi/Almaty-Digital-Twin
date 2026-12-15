'use strict';
// The offline builder supplies data URLs here. On Pages the browser caches each file separately.
const inlineAssets = window.ALMATY_ASSETS || null;
const rawAssets = new Map();
const assetUrl = (name) => (inlineAssets ? inlineAssets[name] : 'assets/' + name);
class AssetError extends Error {}

function textureImage(name) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    // A static host may redirect large images to a CDN. Keep them readable by Canvas and WebGL.
    if (!inlineAssets) image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new AssetError(name));
    image.src = assetUrl(name);
  });
}
async function readBinary(name) {
  if (inlineAssets) {
    const data = inlineAssets[name].split(',')[1];
    return Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  }
  const response = await fetch(assetUrl(name));
  if (!response.ok) throw new AssetError(name + ' HTTP ' + response.status);
  return new Uint8Array(await response.arrayBuffer());
}
function unpack(name) {
  const bytes = rawAssets.get(name);
  // Some static servers apply Content-Encoding: gzip to .gz files and the browser unpacks them first.
  return bytes[0] === 0x1f && bytes[1] === 0x8b ? fflate.gunzipSync(bytes) : bytes;
}

async function loadSceneAssets() {
  if (!inlineAssets && location.protocol === 'file:') throw new AssetError('HTTP required');
  let done = 0;
  const tracked = (promise) =>
    promise.then((value) => {
      $('prog').style.width = 16 + Math.round((22 * ++done) / (images.length + files.length)) + '%';
      return value;
    });
  const images = [imgSRC.sat, imgSRC.coarse, ...reliefSources];
  const files = ['terrain.bin.gz', 'vectors.bin.gz', 'trees.bin.gz', 'streets.json.gz', 'software.wasm'];
  try {
    const results = await Promise.all([
      ...images.map((name) => tracked(textureImage(name))),
      ...files.map((name) => tracked(readBinary(name)).then((bytes) => rawAssets.set(name, bytes))),
    ]);
    [sat, coarse, ...alpMaps] = results.slice(0, images.length);
    leaves = drawTreeAtlas();
    // Two locator views cut from the already loaded, north-up satellite texture.
    for (const place of [places[1], places[5]]) {
      const tile = pixels(240, 168);
      const g = tile.getContext('2d');
      g.filter = 'brightness(1.18) contrast(1.13) saturate(1.35)';
      g.drawImage(sat, (place.x + 20480) / 10 - 83, (place.z + 11240) / 10 - 58, 166, 116, 0, 0, 240, 168);
      g.filter = 'none';
      g.fillStyle = '#ceff77';
      g.strokeStyle = 'white';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(120, 84, 16, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(120, 84, 6, 0, Math.PI * 2);
      g.fill();
      navs[place.ix].style.setProperty('--pic', 'url(' + tile.toDataURL() + ')');
    }
  } catch (error) {
    throw new AssetError('Failed to load Almaty assets', { cause: error });
  }
}

// Both renderers sample four 256² sprites. Alpha cuts the silhouette, red
// carries crown illumination, and the renderer supplies species and tint.
function drawTreeAtlas() {
  const atlas = pixels(1024, 256);
  const ctx = atlas.getContext('2d');
  // Do not advance the map's random sequence when generating foliage.
  let state = 74011;
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
  const grays = Array.from({ length: 256 }, (_, v) => 'rgb(' + v + ',' + v + ',' + v + ')');
  function shade(value) {
    return grays[Math.max(0, Math.min(255, Math.round(value)))];
  }
  function branch(x, y, u, v, width, tone) {
    ctx.strokeStyle = shade(tone);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  function tuft(x, y, radius, tone) {
    // Draw the shaded centre first, followed by lit, broken leaf edges.
    ctx.fillStyle = shade(tone - 26);
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.79, 0, 2 * Math.PI);
    ctx.fill();
    for (let i = 0; i < 18; i++) {
      const a = random() * 2 * Math.PI;
      const r = radius * Math.sqrt(random());
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r;
      ctx.fillStyle = shade(tone - (dx + 2 * dy) * 13 / radius + random() * 53 - 26);
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, radius * (0.1 + random() * 0.26), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  function broadleaf(width, height, lean) {
    const clusters = [];
    const cy = 23 + height;
    for (let i = 0; i < 240; i++) {
      const a = i * 2.4;
      const r = Math.sqrt((i + random()) / 240);
      const dx = r * Math.cos(a);
      const dy = r * Math.sin(a);
      const depth = Math.sqrt(1 - r * r);
      const x = 128 + width * dx * (1 + 0.08 * Math.sin(a * 5)) + lean * dy;
      const y = cy + dy * height;
      const tone = 135 + 47 * depth - 52 * dy - 33 * dx + 36 * (random() - 0.5);
      clusters.push({ x, y, depth, tone });
      if (i % 17 === 0) branch(128, 213, x, y, 2 + 2 * random(), 79);
    }
    clusters.sort((a, b) => a.depth - b.depth);
    for (const c of clusters) tuft(c.x, c.y, 9 + 8 * random(), c.tone);
  }
  function spruce() {
    for (let tier = 19; tier >= 0; tier--) {
      const y = 12 + tier * 10;
      const span = 4 + 78 * Math.pow(tier / 19, 0.85);
      for (const side of [-1, 1]) {
        const length = span * (0.75 + 0.25 * random());
        for (let i = 10; i >= 0; i--) {
          const f = i / 10;
          const x = 128 + side * f * length;
          const end = y + f * (span * 0.25 + 4) + random() * 5;
          tuft(x, end, 5 + 7 * (1 - f) + 3 * random(), 198 - tier * 3 - side * 19 + random() * 22);
        }
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(i * 256, 0);
    ctx.beginPath();
    ctx.rect(5, 4, 246, 252);
    ctx.clip();
    branch(128, 256, 128, 85, 7, 66);
    branch(126, 256, 126, 85, 2, 113);
    if (i === 3) spruce();
    else broadleaf(...[[91, 92, 5], [84, 83, -9], [61, 94, 1]][i]);
    ctx.restore();
  }
  return atlas;
}
