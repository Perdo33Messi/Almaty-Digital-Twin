'use strict';
// Optional WebAssembly rasterizer for browsers without WebGL 2.
let software = false,
  softLast = null,
  hiPending = 0;
function softwareRenderer() {
  software = true;
  const code = rawAssets.get('software.wasm'),
    mod = new WebAssembly.Module(code),
    r = new WebAssembly.Instance(mod).exports;
  const mem = r.memory.buffer,
    entries = new Float32Array(mem, r.addr(5), 180000 * 13),
    idx = new Uint32Array(mem, r.addr(6), 180000 * 3),
    params = new Float32Array(mem, r.addr(7), 32);
  let ctx = canvas.getContext('2d', { alpha: false }),
    density = 1,
    pendingShot = false;
  function bytes(img) {
    if (img.dataArr) return img.dataArr;
    let tmp = img.getContext ? img : pixels(img.width, img.height),
      g = tmp.getContext('2d', { willReadFrequently: true });
    if (tmp !== img) g.drawImage(img, 0, 0);
    let a = g.getImageData(0, 0, img.width, img.height).data;
    if (tmp === img) img.dataArr = a;
    return a;
  }
  function transfer(img, slot) {
    new Uint8ClampedArray(mem, r.addr(slot), img.width * img.height * 4).set(bytes(img));
  }
  transfer(sat, 1);
  transfer(coarse, 2);
  transfer(leaves, 4);
  let lastFrame = null,
    im = null,
    prevCache = '';
  function show(s, c) {
    let speed =
      fly ||
      auto ||
      pointers.size ||
      keys.size || (walk.active && walk.speed > 0.05) ||
      ['ang', 'yaw', 'x', 'z', 'd', 'alt'].some((k) => Math.abs(eye[k] - target[k]) > 0.08);
    let cap = speed ? [515, 724, 880][quality] : [1040, 1650, 2580][quality];
    let f = Math.min(
      1,
      cap / Math.max(canvas.width, canvas.height),
      Math.sqrt(8280000 / (canvas.width * canvas.height)),
    );
    let w = Math.round(canvas.width * f),
      h = Math.round(canvas.height * f);
    const coeffs = c.matrixWorldInverse.elements;
    let cacheKey = [
      w,
      h,
      coeffs.join(','),
      U.night.value,
      U.dusk.value,
      U.grid.value,
      U.photo.value,
      U.source.value,
      syncEpoch,
      walk.active ? walk.avatar.frame : 0,
      layers.trees,
      layers.build,
      layers.roads,
      quality,
      U.ownPhoto.value,
      !!speed,
    ].join(':');
    if (cacheKey !== prevCache) {
      params.set(coeffs);
      params.set(c.position.toArray(), 12);
      for (let [m, k] of [
        [16, 'tint'],
        [19, 'lightdir'],
        [22, 'topcol'],
        [25, 'horizon'],
      ])
        params.set(U[k].value.toArray(), m);
      r.start(
        w,
        h,
        (h * 0.5) / Math.tan(c.fov * 0.5 * DR),
        U.dusk.value,
        U.night.value,
        U.source.value,
        U.grid.value,
        U.photo.value,
        +!!speed,
      );
      let draw = (item, type) => {
        if (!item || !item.visible || !projected.intersectsObject(item)) return;
        let g = item.geometry,
          p = g.attributes.position,
          n = p.count,
          ar = g.index.array;
        if (n > 180000 || ar.length > 540000) return;
        let size = 0,
          b = item.userData.b;
        if (type) entries.set(p.data.array);
        else {
          if (!g.interlaced) {
            let buffer = (g.interlaced = new Float32Array(n * 6)),
              v = p.array,
              l = g.attributes.normal.array;
            for (let i = 0, j = 0; i < v.length; i += 3) {
              buffer[j++] = v[i];
              buffer[j++] = v[i + 1];
              buffer[j++] = v[i + 2];
              buffer[j++] = l[i];
              buffer[j++] = l[i + 1];
              buffer[j++] = l[i + 2];
            }
          }
          entries.set(g.interlaced);
          if (b?.mat) {
            size = b.res;
            transfer(b.mat.uniforms.detail.value.image, 3);
          }
        }
        idx.set(ar);
        r.mesh(n, ar.length, type, size, b?.x || 0, b?.z || 0);
      };
      for (let tile of worldTiles) if (tile.group) for (let child of tile.group.children) draw(child, 0);
      draw(landmarks, 1);
      for (let b of blocks.values()) {
        if (!b.mesh?.visible) continue;
        if (speed && dist(b.cx - camera.position.x, b.cz - camera.position.z) > 2880) continue;
        draw(b.mesh, 1);
      }
      for (let b of blocks.values()) {
        if (speed && dist(b.cx - camera.position.x, b.cz - camera.position.z) > 1650) continue;
        if (!b.grove?.visible || !projected.intersectsObject(b.grove)) continue;
        const a = b.grove.geometry.attributes,
          src = a.instance.array,
          rand = a.entropy.array;
        if (!b.grove.prep) {
          let list = (b.grove.prep = new Float32Array(rand.length * 5));
          for (let j = 0, k = 0; j < src.length; j += 4) {
            list[k++] = src[j];
            list[k++] = src[j + 1];
            list[k++] = src[j + 2];
            list[k++] = src[j + 3];
            list[k++] = rand[j / 4];
          }
        }
        entries.set(b.grove.prep);
        r.trees(rand.length);
      }
      if (walk.active) draw(walk.avatar.softwareMesh(), 1);
      if (!lastFrame || lastFrame.width !== w || lastFrame.height !== h) {
        lastFrame = pixels(w, h);
        im = lastFrame.getContext('2d').createImageData(w, h);
      }
      im.data.set(new Uint8ClampedArray(mem, r.addr(0), w * h * 4));
      prevCache = cacheKey;
    }
    let temp = lastFrame.getContext('2d');
    temp.putImageData(im, 0, 0);
    if (traffic.visible)
      for (let i = 0; i < cars.length; i++) {
        let mm = carMesh.instanceMatrix.array,
          k = i * 16,
          pos = new V3(mm[k + 12], mm[k + 13], mm[k + 14]),
          depth = pos
            .clone()
            .sub(c.position)
            .applyMatrix3(new T.Matrix3().setFromMatrix4(c.matrixWorldInverse));
        pos.project(c);
        let u = (pos.x + 1) * w * 0.5,
          v = (1 - pos.y) * h * 0.5;
        if (u < 0 || u >= w || v < 0 || v >= h || pos.z >= 1 || pos.z <= -1 || depth.z >= -1) continue;
        let scale = Math.max(0.66, h / -depth.z);
        temp.fillStyle =
          U.night.value > 0.42 ? '#ffe9ad' : ['#eae6de', '#262832', '#cbd1d2', '#a64738'][i % 4];
        temp.fillRect(u, v, scale * 2, scale * 1.21);
      }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lastFrame, 0, 0, canvas.width, canvas.height);
    hiPending = +!!speed;
  }
  return {
    overlay(d) {
      if (!d) {
        r.overlay(0, 0, 0, 0, 1, 1);
        return;
      }
      transfer(d.can, 8);
      r.overlay(d.can.width, d.can.height, d.x, d.z, d.w, d.h);
    },
    capabilities: {
      getMaxAnisotropy() {
        return 1;
      },
    },
    setPixelRatio(d) {
      density = d;
    },
    getPixelRatio() {
      return density;
    },
    setSize(w, h) {
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
    },
    getDrawingBufferSize(v) {
      return v.set(canvas.width, canvas.height);
    },
    render: show,
  };
}
