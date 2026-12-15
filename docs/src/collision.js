'use strict';
// Near the player, surface() uses the same DEM triangles as height(). Streets
// are painted on that mesh. Leave a small clearance for the soles on slopes.
function walkFloor(x, z) {
  return height(x, z) + 0.025;
}

const walkBlocked = (() => {
  let cx = Infinity,
    cz = Infinity,
    range = 0,
    shore;
  const solid = [],
    water = [],
    roads = [];

  // Use the shader's shoreline mask. Big Almaty Lake is absent from the
  // small, urban water polygons. Read the local image only on the first visit.
  function inLake(x, z) {
    if (Math.abs(x - 3570) >= 1249 || Math.abs(z - 21610) >= 1249) return false;
    const image = alpMaps[2],
      w = image.width,
      h = image.height;
    if (!shore) {
      const g = pixels(w, h).getContext('2d');
      g.drawImage(image, 0, 0);
      shore = g.getImageData(0, 0, w, h).data;
    }
    const i = Math.floor(((x - 2320) * w) / 2500);
    const j = Math.floor(((z - 20360) * h) / 2500);
    return shore[4 * (j * w + i)] >= 128;
  }

  // Keep one moving neighbourhood. Houses are indexed by centre, so include
  // neighbouring blocks. Ways are already indexed by their padded extents.
  function rebuild(x, z, radius) {
    cx = x;
    cz = z;
    range = 48 + radius;
    solid.length = water.length = roads.length = 0;
    const seen = new Set();
    function include(list, p, pad) {
      let l = Infinity,
        r = -Infinity,
        t = Infinity,
        b = -Infinity;
      for (let i = 0; i < p.length; i += 2) {
        l = Math.min(l, p[i]);
        r = Math.max(r, p[i]);
        t = Math.min(t, p[i + 1]);
        b = Math.max(b, p[i + 1]);
      }
      if (l > x + range + pad || r < x - range - pad || t > z + range + pad || b < z - range - pad) return;
      list.push({ p, l, r, t, b, pad });
    }
    const left = Math.floor((x - range) / 960),
      right = Math.floor((x + range) / 960);
    const top = Math.floor((z - range) / 960),
      bottom = Math.floor((z + range) / 960);
    for (let i = left - 1; i <= right + 1; i++)
      for (let j = top - 1; j <= bottom + 1; j++) {
        const block = blocks.get(i * 1000 + j);
        if (!block) continue;
        for (const h of block.houses) if (h.base < 2) include(solid, h.p, 0);
        if (i < left || i > right || j < top || j > bottom) continue;
        for (const way of block.ways) {
          if (seen.has(way)) continue;
          seen.add(way);
          const { kind, w, p } = way;
          if (kind === 11) include(water, p, 0);
          else if (kind === 8 && w >= 0.3) include(water, p, w / 2);
          else if ((kind <= 7 || kind === 15) && w > 0)
            include(roads, p, w / 2 + (kind <= 3 ? 0.9 : kind <= 5 ? 0.45 : 0.15));
        }
      }
  }

  // A circle can overlap a wall even if its centre is outside the footprint.
  // For open strokes, test edge distances only and skip the closing segment.
  function hits(list, x, z, radius) {
    for (const { p, l, r, t, b, pad } of list) {
      const d = pad + radius;
      if (x < l - d || x > r + d || z < t - d || z > b + d) continue;
      let inside = false;
      for (let i = pad ? 2 : 0, j = pad ? 0 : p.length - 2; i < p.length; j = i, i += 2) {
        const ax = p[j],
          az = p[j + 1],
          dx = p[i] - ax,
          dz = p[i + 1] - az;
        if (!pad && az > z !== p[i + 1] > z && x < ax + (dx * (z - az)) / dz) inside = !inside;
        const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        if ((x - ax - u * dx) ** 2 + (z - az - u * dz) ** 2 <= d * d) return true;
      }
      if (inside) return true;
    }
    return false;
  }

  return function walkBlocked(x, z, radius = 0.34) {
    if (!Number.isFinite(x + z) || Math.abs(x) > 19200 || z < -13800 || z > 32200) return true;
    // The custom tower and monument have wider bases than their OSM footprints.
    if (dist(x - 2489.3, z - 1891.1) < 13 + radius || dist(x + 45.1, z - 855.4) < 14 + radius || inLake(x, z))
      return true;
    if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) + radius > range) rebuild(x, z, radius);
    return hits(solid, x, z, radius) || (hits(water, x, z, radius) && !hits(roads, x, z, 0));
  };
})();
