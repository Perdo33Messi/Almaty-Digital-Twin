'use strict';
// Water geometry and flow along mapped streams.
// Flow coordinates follow the source waterways. Segment cuts keep road crossings visible.
// The bank profiles, ripples and white water are illustrative, without gauge data.
const waterChunks = new Map();
let streamMat;
const streamVert = `
attribute vec4 channel;
varying vec4 reach;
varying vec3 wp;
void main(){
 wp=position;reach=channel;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`;
const streamFrag = `
varying vec4 reach;
varying vec3 wp;
vec4 flowNoise(vec2 p){return texture2D(noiseMap,p/256.);}
void main(){
 vec3 E=cameraPosition-wp;
 float d=length(E); E/=max(.01,d);
 float halfWidth=reach.z;
 float margin=halfWidth-abs(reach.x);
 float urban=1.-smoothstep(1000.,1260.,wp.y);
 float t=uTime;
 float shallow=1.-smoothstep(.06,min(2.,.91*halfWidth),margin);
 float approach=1.-smoothstep(75.,450.,d);
 vec2 along=reach.xy;
 vec4 eddies=flowNoise(along*vec2(.83,.38)-vec2(0.,t*.23));
 vec2 drift=vec2(.12*sin(along.y*.63-t*1.1),-1.68*t);
 vec2 p=along+drift+(eddies.rg-.5)*.56;
 vec4 swash=flowNoise(p*vec2(2.6,1.7));
 vec4 ripple=flowNoise(p*vec2(4.7,8.5)+swash.xy*.77+vec2(.32,-1.6)*t);
 vec4 flecks=flowNoise((along+.73*drift)*vec2(17.,23.)+swash.rg*1.48);
 float boils=flowNoise(along*vec2(1.31,.65)).r;
 float busy=smoothstep(.51,.89,boils);
 vec2 tilt=(swash.rg-.5)*.23+(ripple.rg-.5)*.38+(flecks.rg-.5)*.2;
 tilt*=.84+busy*.43+shallow*.32;
 vec3 N=normalize(vec3(tilt.x,1.,tilt.y));
 vec3 R=reflect(-E,N);
 float fres=pow(1.-clamp(dot(E,N),0.,1.),4.);
 float cn=clamp(.27+shallow*.4+(eddies.z-.5)*.60+(swash.a-.5)*.33,0.,1.);
 vec3 bed=mix(vec3(.042,.267,.289),vec3(.27,.609,.604),cn);
 bed*=1.-shallow*.29;
 // Sky glare, darker riparian reflections, sun glitter and aerated riffles.
 vec3 reflected=mix(horizon,topcol,smoothstep(.0,.84,R.y)*.87);
 vec3 verdant=mix(vec3(.091,.186,.142),vec3(.23,.309,.198),eddies.g);
 float aperture=smoothstep(.01,.32,R.y-eddies.w*.22-shallow*.34);
 reflected=mix(verdant*tint,reflected,aperture);
 vec3 c=mix(bed*tint,reflected,clamp(.115+fres*.75+.082*(ripple.a-.5),0.,.85));
 float sun=max(dot(R,lightdir),0.);
 float warm=(1.-night)*(.45*pow(sun,33.)+2.1*pow(sun,238.));
 c+=warm*mix(vec3(1.,.98,.9),vec3(1.,.68,.34),dusk);
 float breakage=.35*swash.z+.34*ripple.z+.31*flecks.z;
 float foamy=smoothstep(.67,.89,breakage+.11*busy+.065*shallow);
 float rim=(1.-smoothstep(.03,.31,margin))*(.18+.6*flecks.b);
 c=mix(c,vec3(.89,.96,.96)*tint,min(1.,(foamy*.94+rim)*(.45+.55*approach)));
 vec3 faceNormal=normalize(cross(dFdx(wp),dFdy(wp)));
 float flowStep=fwidth(reach.y);
 if(reach.w>.5){
  // A low lip with slab joints at urban reaches, weathered gravel farther up.
  float off=-margin;
  vec2 uv=vec2(reach.y,off);
  float grain=flowNoise(uv*vec2(8.,10.)).r*.56+flowNoise(uv*39.).g*.44;
  float patina=flowNoise(uv*vec2(.56,1.8)).r;
  float grout=1.-smoothstep(.006,.021+min(flowStep*.18,.045),abs(fract(uv.x*.42+.5)-.5));
  float wetBase=1.-smoothstep(.06,.48,off+.075*(patina-.5));
  vec3 stone=mix(vec3(.32,.301,.247),vec3(.58,.55,.486),grain);
  stone*=.80+patina*.36;
  stone=mix(stone,stone*vec3(.45,.63,.58),wetBase);
  stone*=1.-grout*urban*.38*approach;
  float facing=clamp(dot(faceNormal,lightdir),0.,1.);
  c=stone*(.64+.55*facing)*tint;
 }
 if(grid>.5){
  float g=gridLine((wp.xz+vec2(658000.,-4790000.))/100.)*(1.-smoothstep(1200.,5000.,d));
  c=mix(c,vec3(.39,1.,.94),g*.72);
 }
 gl_FragColor=vec4(fogged(c,wp),1.);
}`;
// Subtract road corridors from one mapped water segment. The existing 960 m
// block index already includes a margin for line widths. Cuts are measured in
// metres along the segment so the flow texture keeps its phase across bridges.
function streamCrossings(x, z, endX, endZ, length) {
  const dx = (endX - x) / length, dz = (endZ - z) / length;
  const x0 = Math.min(x, endX), x1 = Math.max(x, endX);
  const z0 = Math.min(z, endZ), z1 = Math.max(z, endZ);
  const cuts = [];
  function add(lo, hi) {
    if (lo < length && hi > 0 && hi > lo) cuts.push([Math.max(0, lo), Math.min(length, hi)]);
  }
  // Intersect the segment with the rounded caps of a road stroke.
  function cap(ax, az, radius) {
    const side = ax * dz - az * dx;
    if (Math.abs(side) >= radius) return;
    const center = ax * dx + az * dz;
    const span = Math.sqrt(radius * radius - side * side);
    add(center - span, center + span);
  }
  for (let i = Math.floor(x0 / 960); i <= Math.floor(x1 / 960); i++) {
    for (let j = Math.floor(z0 / 960); j <= Math.floor(z1 / 960); j++) {
      const block = blocks.get(i * 1000 + j);
      if (!block) continue;
      for (const { kind, w, p } of block.ways) {
        if (!(kind <= 7 || kind === 9 || kind === 15) || w <= 0) continue;
        const r = 0.5 * w + (kind <= 3 ? 0.9 : kind <= 5 ? 0.45 : 0.15);
        for (let k = 2; k < p.length; k += 2) {
          const ax = p[k - 2], az = p[k - 1], bx = p[k], bz = p[k + 1];
          if (Math.max(ax, bx) < x0 - r || Math.min(ax, bx) > x1 + r ||
              Math.max(az, bz) < z0 - r || Math.min(az, bz) > z1 + r) continue;
          cap(ax - x, az - z, r);
          cap(bx - x, bz - z, r);
          // Clip against a rectangle in the road's local frame.
          const size = dist(bx - ax, bz - az);
          if (size < 0.001) continue;
          const ux = (bx - ax) / size, uz = (bz - az) / size;
          const u = (x - ax) * ux + (z - az) * uz, du = dx * ux + dz * uz;
          const v = (x - ax) * uz - (z - az) * ux, dv = dx * uz - dz * ux;
          let lo = 0, hi = length;
          if (Math.abs(du) < 1e-9) {
            if (u < 0 || u > size) continue;
          } else {
            const a = -u / du, b = (size - u) / du;
            lo = Math.max(lo, Math.min(a, b));
            hi = Math.min(hi, Math.max(a, b));
          }
          if (Math.abs(dv) < 1e-9) {
            if (Math.abs(v) > r) continue;
          } else {
            const a = (-r - v) / dv, b = (r - v) / dv;
            lo = Math.max(lo, Math.min(a, b));
            hi = Math.min(hi, Math.max(a, b));
          }
          add(lo, hi);
        }
      }
    }
  }
  return cuts.sort((a, b) => a[0] - b[0]);
}

// A way may occur in several blocks. Use the shared decoded object only once.
function* mappedStreams() {
  const seen = new Set();
  for (const block of blocks.values()) {
    for (const way of block.ways) {
      if (way.kind !== 8 || way.w < 0.3 || seen.has(way)) continue;
      seen.add(way);
      const p = way.p;
      let run = 0, line = null;
      for (let i = 2; i < p.length; i += 2) {
        const x = p[i - 2], z = p[i - 1], endX = p[i], endZ = p[i + 1];
        const length = dist(endX - x, endZ - z);
        if (!length) continue;
        const dx = (endX - x) / length, dz = (endZ - z) / length;
        let cursor = 0;
        for (const [lo, hi] of streamCrossings(x, z, endX, endZ, length)) {
          if (hi <= cursor) continue;
          if (lo > cursor) {
            if (!line) line = [way.w, run + cursor, x + dx * cursor, z + dz * cursor];
            line.push(x + dx * lo, z + dz * lo);
          }
          if (line && run + lo - line[1] >= 0.45) yield line;
          line = null;
          cursor = hi;
        }
        if (cursor < length) {
          if (!line) line = [way.w, run + cursor, x + dx * cursor, z + dz * cursor];
          line.push(endX, endZ);
        }
        run += length;
      }
      if (line && run - line[1] >= 0.45) yield line;
    }
  }
}

function initStreams() {
  streamMat = shader(streamVert, streamFrag, {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -3,
  });
  for (const points of mappedStreams()) {
    const hw = points[0] * 0.5;
    let run = points[1],
      prev = null;
    for (let i = 2; i < points.length; i += 2) {
      let x = points[i],
        z = points[i + 1],
        prevX = x - points[i - 2],
        prevZ = z - points[i - 1],
        x2 = points[i + 2] - x,
        z2 = points[i + 3] - z;
      let back = i > 2 ? dist(prevX, prevZ) : 0,
        fore = i + 2 < points.length ? dist(x2, z2) : 0;
      if (!back && !fore) continue;
      if (back) {
        prevX /= back;
        prevZ /= back;
        run += back;
      }
      if (fore) {
        x2 /= fore;
        z2 /= fore;
      }
      if (!fore) {
        x2 = prevX;
        z2 = prevZ;
      }
      if (!back) {
        prevX = x2;
        prevZ = z2;
      }
      let scale = 1 / Math.max(0.88, 1 + prevX * x2 + prevZ * z2);
      let node = [x, z, -(prevZ + z2) * scale, (prevX + x2) * scale, run];
      if (prev && back > 0.015) {
        const cx = Math.floor((x + prev[0]) / 1920) * 960 + 480,
          cz = Math.floor((z + prev[1]) / 1920) * 960 + 480,
          key = byKey(cx, cz);
        if (!waterChunks.has(key)) waterChunks.set(key, { cx, cz, lines: [], mesh: null });
        waterChunks.get(key).lines.push([prev, node, hw]);
      }
      prev = node;
    }
  }
}
function streamGeometry(chunk, bankDetail) {
  const pos = [],
    profile = [],
    idx = [];
  // Split every profile face on all three sets of DEM triangle edges. Each face
  // then follows exactly the same piecewise planar surface as the terrain.
  function cut(face, axis, half, bank) {
    if (face.length < 3) return;
    if (axis === 3) {
      const base = pos.length / 3;
      for (let a of face) {
        pos.push(a[0], height(a[0], a[1]) + a[4] + 0.027, a[1]);
        profile.push(a[2], a[3], half, bank);
      }
      for (let j = 1; j < face.length - 1; j++) idx.push(base, base + j, base + j + 1);
      return;
    }
    let low = Infinity,
      high = -Infinity;
    for (let v of face) {
      const at = axis === 2 ? v[0] + v[1] : v[axis];
      low = Math.min(low, at);
      high = Math.max(high, at);
    }
    const mid = 30 * Math.round((low + high) / 60);
    if (mid <= low + 0.00001 || mid >= high - 0.00001) {
      cut(face, axis + 1, half, bank);
      return;
    }
    let part1 = [],
      part2 = [],
      a = face[face.length - 1],
      da = (axis === 2 ? a[0] + a[1] : a[axis]) - mid;
    for (let b of face) {
      let db = (axis === 2 ? b[0] + b[1] : b[axis]) - mid;
      if (da * db < 0) {
        const f = da / (da - db),
          bridge = a.map((v, j) => v + (b[j] - v) * f);
        part1.push(bridge);
        part2.push(bridge);
      }
      if (db <= 0) part1.push(b);
      if (db >= 0) part2.push(b);
      a = b;
      da = db;
    }
    cut(part1, axis, half, bank);
    cut(part2, axis, half, bank);
  }
  function corner(n, off, h) {
    return [n[0] + n[2] * off, n[1] + n[3] * off, off, n[4], h];
  }
  for (let [a, b, hw] of chunk.lines) {
    let ledge = Math.min(0.82, hw * 0.32),
      rise = Math.min(0.57, hw * 0.24);
    function strip(u, v, y, y2, bank) {
      cut([corner(a, u, y), corner(b, u, y), corner(b, v, y2), corner(a, v, y2)], 0, hw, bank);
    }
    strip(-hw, hw, 0, 0, 0);
    if (bankDetail)
      for (const side of [-1, 1]) {
        strip(side * hw, side * (hw + ledge * 0.63), 0, rise, 1);
        strip(side * (hw + ledge * 0.63), side * (hw + ledge), rise, rise, 1);
        strip(side * (hw + ledge), side * (hw + ledge * 1.45), rise, -0.04, 1);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('channel', new T.Float32BufferAttribute(profile, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, streamMat);
  mesh.renderOrder = -6;
  scene.add(mesh);
  return mesh;
}
function syncStreams() {
  if (software) return;
  if (!streamMat) initStreams();
  for (let chunk of waterChunks.values()) {
    const dx = chunk.cx - camera.position.x,
      dz = chunk.cz - camera.position.z;
    const d2 = dx * dx + dz * dz;
    let active = layers.roads && U.photo.value < 0.5 && eye.d < 5600 && d2 < 2820 * 2820;
    const banks = d2 < (chunk.banks ? 1420 * 1420 : 1160 * 1160);
    if (active && (!chunk.mesh || banks !== chunk.banks)) {
      if (chunk.mesh) {
        scene.remove(chunk.mesh);
        chunk.mesh.geometry.dispose();
      }
      chunk.banks = banks;
      chunk.mesh = streamGeometry(chunk, banks);
    }
    if (chunk.mesh) {
      chunk.mesh.visible = active;
      if (d2 > 4500 * 4500) {
        scene.remove(chunk.mesh);
        chunk.mesh.geometry.dispose();
        chunk.mesh = null;
      }
    }
  }
}
