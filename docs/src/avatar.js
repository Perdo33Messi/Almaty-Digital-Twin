'use strict';

// Original articulated hiker. Local metres, +Y up, -Z forward. All clothing,
// face and equipment share one indexed mesh and one joint palette.
function createAlmatyExplorer(T) {
  const root = new T.Group();
  root.name = 'Almaty · Trail walker';
  const pelvis = new T.Object3D(),
    bones = [pelvis];
  const xyz = [],
    joints = [],
    colors = [],
    faces = [];
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos;
  const mix = (a, b, k) => a + (b - a) * k;
  const limit = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => {
    const p = limit((x - a) / (b - a));
    return p * p * (3 - 2 * p);
  };
  const joint = (parent, x, y, z) => {
    const b = new T.Object3D();
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  };
  const body = joint(pelvis, 0, 0.076, 0);
  const head = joint(body, 0, 0.484, 0);
  const thigh = 0.431,
    calf = 0.427,
    ankle = 0.086;
  const sides = [-1, 1].map((sign) => {
    const hip = joint(pelvis, sign * 0.089, 0, 0),
      knee = joint(hip, 0, -thigh, 0);
    const boot = joint(knee, 0, -calf, 0),
      arm = joint(body, sign * 0.219, 0.407, 0);
    const elbow = joint(arm, 0, -0.294, 0);
    return { sign, hip, knee, boot, arm, elbow };
  });

  const saffron = 0xffae32,
    amber = 0xe87e21,
    rust = 0xa64522,
    light = 0xffd365;
  const navy = 0x172433,
    slate = 0x344656,
    denim = 0x426073,
    graphite = 0x1c2f3e;
  const teal = 0x14515b,
    dark = 0x0d3540,
    aqua = 0x4db8ad,
    cream = 0xffedd0;
  const skin = 0xc6805d,
    hand = 0xe39a70,
    hair = 0x342322,
    cap = 0xd84b29;
  function point(b, c, x, y, z) {
    xyz.push(x, y, z);
    joints.push(bones.indexOf(b));
    colors.push((c >> 16) & 255, (c >> 8) & 255, c & 255);
  }
  function quad(a, b, c, d) {
    faces.push(a, b, c, a, c, d);
  }

  // Rows run bottom-to-top: y, x centre, z centre, x radius, z radius.
  function shape(b, c, rows, n = 12, round = 1) {
    const start = joints.length;
    const sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), round);
    for (let j = 0; j < rows.length; j++) {
      const [y, x, z, rx, rz] = rows[j];
      for (let i = 0; i < n; i++) {
        const u = (tau * i) / n;
        point(b, c, x + rx * sq(sin(u)), y, z + rz * sq(cos(u)));
        if (j) {
          const a = start + (j - 1) * n + i,
            d = start + (j - 1) * n + ((i + 1) % n);
          quad(a, d, d + n, a + n);
        }
      }
    }
    // Separate cap rings to keep sharp rims.
    for (const j of [0, rows.length - 1]) {
      const base = joints.length;
      for (let i = 0; i < n; i++) {
        const k = 3 * (start + j * n + i);
        point(b, c, xyz[k], xyz[k + 1], xyz[k + 2]);
      }
      for (let i = 1; i < n - 1; i++) {
        if (j) faces.push(base, base + i, base + i + 1);
        else faces.push(base, base + i + 1, base + i);
      }
    }
  }
  function oval(b, c, x, y, z, rx, ry, rz, n = 10) {
    const rows = [];
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6 - 0.5) * Math.PI,
        f = Math.max(0.008, cos(t));
      rows.push([y + ry * sin(t), x, z, f * rx, f * rz]);
    }
    shape(b, c, rows, n);
  }
  function panel(b, c, x, y, z, w, h, d) {
    const a = w * 0.5,
      s = h * 0.5,
      l = d * 0.5,
      bevel = Math.min(0.014, a * 0.32, s * 0.38, l * 0.35);
    shape(
      b,
      c,
      [
        [y - s, x, z, a - bevel, l - bevel],
        [y - s + bevel, x, z, a, l],
        [y + s - bevel, x, z, a, l],
        [y + s, x, z, a - bevel, l - bevel],
      ],
      12,
      0.32,
    );
  }
  // Sewn edging, straps and cords, with an optional elliptical cross-section.
  function cord(b, c, path, r, depth = r) {
    const axis = path.map((p) => new T.Vector3(...p)),
      n = 8;
    const ref =
      Math.abs(axis[0].x - axis[axis.length - 1].x) > 0.05 &&
      Math.abs(axis[0].y - axis[axis.length - 1].y) < 0.04
        ? new T.Vector3(0, 1, 0)
        : new T.Vector3(1, 0, 0);
    const k = joints.length;
    for (let j = 0; j < axis.length; j++) {
      const f = axis[Math.min(j + 1, axis.length - 1)]
        .clone()
        .sub(axis[Math.max(0, j - 1)])
        .normalize();
      const side = ref.clone().cross(f).normalize(),
        across = f.clone().cross(side).normalize();
      for (let i = 0; i < n; i++) {
        const v = axis[j]
          .clone()
          .addScaledVector(side, cos((tau * i) / n) * depth)
          .addScaledVector(across, sin((tau * i) / n) * r);
        point(b, c, v.x, v.y, v.z);
        if (j) {
          const a = k + (j - 1) * n + i,
            d = k + (j - 1) * n + ((i + 1) % n);
          quad(a, d, d + n, a + n);
        }
      }
    }
  }
  function patch(b, c, a, d, e) {
    const n = joints.length;
    for (const p of [a, d, e]) point(b, c, ...p);
    faces.push(n, n + 1, n + 2);
  }

  // Soft shell, gussets, raised collar, folded hood and zipper.
  shape(
    pelvis,
    slate,
    [
      [-0.072, 0, 0.004, 0.135, 0.079],
      [-0.034, 0, 0.004, 0.164, 0.109],
      [0.015, 0, 0, 0.15, 0.096],
      [0.095, 0, 0, 0.134, 0.078],
    ],
    16,
    0.79,
  );
  shape(
    body,
    amber,
    [
      [-0.054, 0, 0, 0.171, 0.12],
      [-0.041, 0, 0, 0.179, 0.125],
      [-0.018, 0, 0, 0.18, 0.122],
    ],
    20,
    0.8,
  );
  shape(
    body,
    saffron,
    [
      [-0.032, 0, 0, 0.17, 0.112],
      [0.014, 0, 0, 0.18, 0.119],
      [0.109, 0, 0, 0.163, 0.105],
      [0.248, 0, -0.005, 0.184, 0.124],
      [0.359, 0, -0.011, 0.203, 0.131],
      [0.414, 0, -0.003, 0.211, 0.114],
      [0.451, 0, 0.002, 0.166, 0.092],
      [0.475, 0, 0, 0.093, 0.085],
    ],
    20,
    0.86,
  );
  shape(
    body,
    amber,
    [
      [0.371, 0, 0.022, 0.106, 0.117],
      [0.408, 0, 0.029, 0.15, 0.139],
      [0.461, 0, 0.014, 0.147, 0.128],
      [0.491, 0, 0, 0.118, 0.11],
      [0.5, 0, 0, 0.092, 0.091],
    ],
    18,
  );
  shape(
    body,
    light,
    [
      [0.464, 0, 0, 0.115, 0.106],
      [0.485, 0, 0, 0.128, 0.114],
      [0.496, 0, 0, 0.119, 0.102],
    ],
    16,
  );
  shape(
    body,
    navy,
    [
      [0.466, 0, 0, 0.079, 0.075],
      [0.507, 0, 0, 0.077, 0.071],
    ],
    16,
  );
  shape(
    body,
    skin,
    [
      [0.48, 0, 0, 0.058, 0.059],
      [0.575, 0, -0.006, 0.063, 0.065],
    ],
    12,
  );
  cord(
    body,
    rust,
    [
      [0, -0.029, -0.114],
      [0, 0.014, -0.121],
      [0, 0.109, -0.107],
      [0, 0.248, -0.132],
      [0, 0.359, -0.146],
      [0, 0.415, -0.119],
      [0, 0.47, -0.102],
    ],
    0.006,
    0.004,
  );
  panel(body, navy, 0, 0.407, -0.125, 0.013, 0.035, 0.011);

  // Face and cap.
  shape(
    head,
    hand,
    [
      [0.031, 0, -0.037, 0.051, 0.066],
      [0.05, 0, -0.029, 0.079, 0.084],
      [0.1, 0, -0.018, 0.101, 0.101],
      [0.158, 0, -0.007, 0.105, 0.109],
      [0.211, 0, 0, 0.091, 0.094],
      [0.23, 0, 0, 0.035, 0.035],
    ],
    18,
    0.88,
  );
  oval(head, skin, 0, 0.1, -0.119, 0.014, 0.019, 0.014);
  oval(head, hair, 0, 0.14, 0.046, 0.112, 0.109, 0.082, 16);
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.103, 0.108, -0.005, 0.018, 0.029, 0.018);
    oval(head, hair, s * 0.093, 0.148, -0.022, 0.015, 0.043, 0.039);
    oval(head, hair, s * 0.039, 0.124, -0.115, 0.008, 0.011, 0.005);
    oval(head, cream, s * 0.038, 0.128, -0.12, 0.0022, 0.003, 0.0022, 6);
    cord(
      head,
      hair,
      [
        [s * 0.017, 0.145, -0.119],
        [s * 0.039, 0.146, -0.115],
        [s * 0.059, 0.142, -0.107],
      ],
      0.0034,
    );
    cord(
      head,
      0x8f4738,
      [
        [0, 0.076, -0.117],
        [s * 0.016, 0.078, -0.115],
        [s * 0.029, 0.083, -0.114],
      ],
      0.002,
    );
  }
  shape(
    head,
    cap,
    [
      [0.16, 0, 0.001, 0.115, 0.132],
      [0.191, 0, 0.003, 0.116, 0.134],
      [0.236, 0, 0.005, 0.1, 0.115],
      [0.261, 0, 0.006, 0.065, 0.078],
      [0.275, 0, 0.006, 0.012, 0.015],
    ],
    20,
  );
  shape(
    head,
    rust,
    [
      [0.158, 0, 0.001, 0.115, 0.133],
      [0.172, 0, 0.001, 0.118, 0.135],
    ],
    20,
  );
  oval(head, cap, 0, 0.175, -0.124, 0.112, 0.012, 0.087, 20);
  oval(head, rust, 0, 0.274, 0.006, 0.012, 0.007, 0.012, 8);
  panel(head, navy, 0, 0.174, 0.131, 0.081, 0.022, 0.011);
  panel(head, cream, 0.018, 0.174, 0.138, 0.015, 0.021, 0.005);
  patch(head, cream, [-0.032, 0.195, -0.133], [0, 0.231, -0.122], [0.016, 0.195, -0.133]);

  // Pack with a top roll, contrast piping and a sewn mountain emblem.
  panel(body, dark, 0, 0.234, 0.151, 0.326, 0.413, 0.153);
  panel(body, teal, 0, 0.235, 0.196, 0.3, 0.357, 0.125);
  panel(body, navy, 0, 0.36, 0.2, 0.319, 0.073, 0.136);
  panel(body, teal, 0, 0.39, 0.194, 0.327, 0.085, 0.152);
  panel(body, graphite, 0, 0.085, 0.178, 0.311, 0.09, 0.173);
  panel(body, dark, 0, 0.207, 0.263, 0.254, 0.195, 0.056);
  panel(body, 0x206875, 0, 0.205, 0.271, 0.238, 0.176, 0.057);
  panel(body, aqua, 0, 0.272, 0.301, 0.185, 0.006, 0.006);
  panel(body, light, -0.081, 0.259, 0.305, 0.011, 0.026, 0.006);
  patch(body, cream, [-0.062, 0.173, 0.3], [0.003, 0.173, 0.3], [-0.03, 0.217, 0.3]);
  patch(body, cream, [-0.025, 0.173, 0.301], [0.063, 0.173, 0.301], [0.018, 0.235, 0.301]);
  patch(body, teal, [-0.006, 0.172, 0.302], [0.047, 0.172, 0.302], [0.017, 0.203, 0.302]);
  cord(
    body,
    graphite,
    [
      [-0.054, 0.423, 0.186],
      [-0.046, 0.451, 0.189],
      [0, 0.463, 0.19],
      [0.046, 0.451, 0.189],
      [0.054, 0.423, 0.186],
    ],
    0.009,
  );
  for (const s of [-1, 1]) {
    cord(
      body,
      graphite,
      [
        [s * 0.151, 0.114, -0.061],
        [s * 0.154, 0.228, -0.1],
        [s * 0.129, 0.34, -0.125],
        [s * 0.128, 0.432, -0.083],
        [s * 0.131, 0.465, -0.031],
        [s * 0.128, 0.465, 0.036],
        [s * 0.132, 0.426, 0.095],
        [s * 0.134, 0.368, 0.132],
      ],
      0.027,
      0.013,
    );
    panel(body, navy, s * 0.092, 0.359, 0.271, 0.035, 0.093, 0.021);
    panel(body, slate, s * 0.092, 0.339, 0.283, 0.042, 0.033, 0.016);
    panel(body, light, s * 0.092, 0.34, 0.292, 0.023, 0.009, 0.007);
    panel(body, navy, s * 0.143, 0.161, 0.255, 0.018, 0.168, 0.023);
    cord(
      body,
      amber,
      [
        [s * 0.164, 0.092, -0.056],
        [s * 0.107, 0.162, -0.101],
      ],
      0.006,
    );
    panel(body, graphite, s * 0.152, 0.204, 0.185, 0.063, 0.184, 0.098);
    shape(
      body,
      s === 1 ? aqua : 0xb88050,
      [
        [0.162, s * 0.167, 0.189, 0.035, 0.039],
        [0.279, s * 0.167, 0.189, 0.034, 0.037],
        [0.291, s * 0.167, 0.189, 0.022, 0.024],
      ],
      10,
    );
    shape(
      body,
      cream,
      [
        [0.29, s * 0.167, 0.189, 0.023, 0.024],
        [0.312, s * 0.167, 0.189, 0.022, 0.024],
      ],
      10,
    );
    panel(body, teal, s * 0.169, 0.158, 0.193, 0.071, 0.12, 0.102);
    panel(body, navy, s * 0.167, 0.211, 0.193, 0.077, 0.017, 0.108);
  }
  panel(body, navy, 0, 0.322, -0.139, 0.263, 0.017, 0.012);
  panel(body, slate, 0.044, 0.322, -0.148, 0.039, 0.026, 0.014);

  for (const { sign: s, arm, elbow, hip, knee, boot } of sides) {
    shape(arm, saffron, [
      [-0.318, 0, 0, 0.054, 0.061],
      [-0.281, 0, 0.004, 0.068, 0.07],
      [-0.228, 0, 0, 0.062, 0.072],
      [-0.095, 0, 0, 0.072, 0.082],
      [-0.028, 0, 0, 0.078, 0.088],
      [0.024, -s * 0.008, 0, 0.063, 0.07],
      [0.047, -s * 0.019, 0, 0.027, 0.033],
    ]);
    shape(arm, amber, [
      [-0.111, 0, 0, 0.074, 0.084],
      [-0.088, 0, 0, 0.075, 0.085],
    ]);
    if (s < 0) panel(arm, teal, -0.072, -0.148, 0, 0.009, 0.049, 0.05);
    shape(elbow, amber, [
      [-0.07, 0, 0, 0.066, 0.069],
      [-0.026, 0, 0.002, 0.069, 0.072],
      [0.015, 0, 0.002, 0.067, 0.066],
      [0.045, 0, 0.002, 0.05, 0.051],
      [0.062, 0, 0.002, 0.025, 0.026],
    ]);
    shape(elbow, saffron, [
      [-0.228, 0, 0, 0.052, 0.057],
      [-0.19, 0, -0.002, 0.056, 0.059],
      [-0.123, 0, -0.008, 0.061, 0.061],
      [-0.039, 0, -0.009, 0.064, 0.067],
    ]);
    shape(elbow, navy, [
      [-0.264, 0, 0, 0.043, 0.043],
      [-0.224, 0, 0, 0.05, 0.052],
    ]);
    oval(elbow, hand, 0, -0.321, 0, 0.036, 0.076, 0.045);
    oval(elbow, skin, -s * 0.021, -0.313, -0.031, 0.022, 0.044, 0.025);
    if (s > 0) panel(elbow, teal, 0.041, -0.248, 0, 0.012, 0.035, 0.042);

    shape(
      hip,
      slate,
      [
        [-0.456, 0, 0, 0.061, 0.066],
        [-0.393, 0, 0, 0.069, 0.077],
        [-0.242, 0, 0.003, 0.085, 0.097],
        [-0.094, 0, 0.001, 0.091, 0.105],
        [-0.03, 0, 0, 0.091, 0.102],
        [0.016, 0, 0, 0.076, 0.076],
        [0.044, 0, 0, 0.049, 0.052],
      ],
      14,
      0.85,
    );
    panel(hip, graphite, s * 0.077, -0.194, 0.006, 0.033, 0.149, 0.122);
    panel(hip, denim, s * 0.089, -0.143, 0.007, 0.014, 0.045, 0.124);
    shape(
      hip,
      graphite,
      [
        [-0.441, 0, 0, 0.071, 0.08],
        [-0.37, 0, 0, 0.074, 0.083],
      ],
      14,
      0.85,
    );
    oval(knee, graphite, 0, 0.001, -0.002, 0.071, 0.07, 0.08);
    shape(knee, slate, [
      [-0.423, 0, 0, 0.044, 0.051],
      [-0.339, 0, 0.001, 0.052, 0.054],
      [-0.198, 0, 0.009, 0.06, 0.068],
      [-0.116, 0, 0.011, 0.065, 0.071],
      [-0.037, 0, 0, 0.06, 0.066],
      [0.013, 0, 0, 0.055, 0.065],
    ]);
    shape(knee, navy, [
      [-0.392, 0, 0, 0.052, 0.057],
      [-0.352, 0, 0, 0.054, 0.061],
    ]);

    shape(
      boot,
      navy,
      [
        [-ankle, 0, -0.041, 0.054, 0.133],
        [-0.071, 0, -0.046, 0.063, 0.144],
        [-0.058, 0, -0.046, 0.064, 0.143],
      ],
      14,
      0.6,
    );
    shape(
      boot,
      cream,
      [
        [-0.064, 0, -0.046, 0.063, 0.144],
        [-0.045, 0, -0.046, 0.063, 0.143],
      ],
      14,
      0.6,
    );
    shape(
      boot,
      0x714638,
      [
        [-0.049, 0, -0.044, 0.061, 0.14],
        [-0.026, 0, -0.042, 0.062, 0.133],
        [-0.01, 0, -0.018, 0.058, 0.113],
        [0.019, 0, 0.001, 0.056, 0.084],
        [0.05, 0, 0.004, 0.055, 0.069],
      ],
      14,
      0.67,
    );
    shape(boot, graphite, [
      [0.026, 0, 0.004, 0.057, 0.079],
      [0.052, 0, 0.004, 0.055, 0.07],
    ]);
    oval(boot, graphite, 0, -0.034, -0.137, 0.055, 0.02, 0.046);
    panel(boot, amber, 0, -0.014, 0.088, 0.029, 0.052, 0.014);
    for (let i = 0; i < 3; i++)
      panel(boot, light, 0, -0.009 + i * 0.012, -0.124 + i * 0.016, 0.071, 0.008, 0.011);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('bone', new T.Uint8BufferAttribute(joints, 1));
  geo.setAttribute('paint', new T.Uint8BufferAttribute(colors, 3, true));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0.91, 0), 1.21);
  const nightU = { value: 0 },
    footU = sides.map(() => new T.Vector3());
  const material = new T.ShaderMaterial({
    uniforms: { rig: { value: bones.map((b) => b.matrixWorld) }, night: nightU },
    vertexShader: `
      attribute float bone;
      attribute vec3 paint;
      uniform mat4 rig[${bones.length}];
      varying vec3 rgb, N, eyeDir;
      varying float h;
      void main(){
        mat4 pose=rig[int(bone)];
        vec4 p=pose*vec4(position,1.);
        vec4 wp=modelMatrix*p;
        eyeDir=cameraPosition-wp.xyz;
        h=p.y;
        N=mat3(modelMatrix)*mat3(pose)*normal;
        rgb=paint;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 rgb,N,eyeDir;
      varying float h;
      uniform float night;
      void main(){
        vec3 n=normalize(N),v=normalize(eyeDir);
        vec3 sun=normalize(vec3(.76,.86,-.46));
        float l=max(0.,dot(sun,n));
        float edge=pow(max(0.,1.-abs(dot(v,n))),3.);
        vec3 soft=vec3(.66,.71,.79)+n.y*.135;
        vec3 c=rgb*(soft+l*vec3(.48,.394,.282));
        c+=edge*vec3(.08,.108,.10);
        c*=.65+.35*smoothstep(.0,.23,h);
        c*=mix(vec3(1.),vec3(.53,.62,.78),night);
        c+=night*(.16+.32*edge)*rgb*max(0.,n.y);
        gl_FragColor=vec4(c,1.);
      }`,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Explorer';
  root.add(mesh);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.65, 2.1),
    new T.ShaderMaterial({
      uniforms: { foot: { value: footU } },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `varying vec2 p;
      void main(){ p=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 p;
      uniform vec3 foot[2];
      void main(){
        vec2 d=p*vec2(3.6,2.6);
        float a=.31*exp(-dot(d,d));
        for(int i=0;i<2;++i) {
          vec2 r=(p-foot[i].xz)*vec2(12.,6.);
          a+=.54*exp(-dot(r,r)-foot[i].y*13.);
        }
        gl_FragColor=vec4(.029,.057,.075,min(.78,a));
      }`,
    }),
  );
  shadow.name = 'Foot shadows';
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.022;
  root.add(shadow);

  let phase = 0.25,
    velocity = 0;
  function update(dt, speed, time, night = 0) {
    nightU.value = limit(night);
    velocity += (Math.min(6, Math.max(0, speed)) - velocity) * (1 - Math.exp(-dt * 16));
    const moving = smooth(0.016, 0.82, velocity),
      run = smooth(1.82, 3.5, velocity);
    const stance = mix(0.56, 0.33, run);
    const rate = Math.max(0.68 + 0.244 * velocity, (velocity * stance) / 0.804);
    phase = (phase + dt * rate * smooth(0.01, 0.42, velocity)) % 1;
    const span = (velocity * stance) / (2 * rate),
      wave = tau * phase;
    const breath = sin(2.7 * time) * (1 - moving);
    const lean = sin(wave) * moving;
    const sway = 0.024 * lean * (1 - run * 0.48);
    const bob = mix(-0.022 * cos(2 * wave - 0.27), 0.045 * cos(2 * wave + 0.95), run);
    const high = 0.939 + 0.0015 * breath + moving * (bob - 0.036 - 0.029 * run);
    for (const side of sides) {
      const cycle = (phase + (side.sign < 0 ? 0.5 : 0)) % 1;
      const f = limit(cycle / stance),
        q = limit((cycle - stance) / (1 - stance));
      // The sole stays planted for the stance interval, then rolls off the
      // toe. A cubic return preserves the foot's velocity at both contacts.
      const travel =
        cycle < stance
          ? span * (2 * f - 1)
          : span * (1 - 2 * smooth(0, 1, q)) + ((velocity * (1 - stance)) / rate) * q * (1 - q) * (1 - 2 * q);
      const angle =
        moving *
        (0.18 * (1 - smooth(0, 0.22, f)) -
          (0.44 + 0.41 * run) * smooth(0.68, 1, f) -
          (0.17 + 0.36 * run) * sin(Math.PI * q) +
          (0.62 + 0.41 * run) * smooth(0.24, 0.79, q));
      const lift = (0.062 + 0.203 * run) * sin(Math.PI * q) ** 2 * moving;
      const heel = ankle * cos(angle) + Math.max(0.091 * sin(angle), -0.171 * sin(angle));
      const x = side.sign * (0.095 - 0.015 * run);
      const dx = x - sway - side.sign * 0.089;
      const y = heel + lift;
      // Ease the last centimetres of leg extension so the hip never snaps
      // downward when a long stride reaches the limit of the knee.
      const reach = Math.sqrt(Math.max(0.002, (thigh + calf - 0.002) ** 2 - dx * dx - (high - y) ** 2));
      const stride = travel + 0.024 * moving + side.sign * 0.028 * (1 - moving);
      const extent = Math.abs(stride),
        ease = 0.048;
      const z =
        Math.sign(stride) *
        (Math.min(extent, reach) - Math.max(0, ease - Math.abs(reach - extent)) ** 2 / (4 * ease));
      Object.assign(side, { dx, x, y, z, angle, lift });
    }
    pelvis.position.set(sway, high, 0);
    const swing = cos(wave + tau * (0.25 - 0.5 * stance)) * moving;
    body.rotation.set(-0.031 - 0.142 * run - 0.016 * breath, -0.131 * swing, -0.042 * lean, 'YXZ');
    head.rotation.set(
      0.019 + 0.082 * run + 0.017 * breath + 0.007 * moving * sin(wave * 2),
      0.085 * swing + 0.04 * sin(time * 1.23) * (1 - moving),
      0.03 * lean,
    );
    for (let i = 0; i < 2; i++) {
      const { sign: s, hip, knee, boot, arm, elbow, dx, x, y, z, angle, lift } = sides[i];
      const d = Math.hypot(high - y, dx),
        reach = Math.hypot(d, z);
      const bend = -Math.acos(
        Math.min(1, Math.max(-1, (reach * reach - thigh * thigh - calf * calf) / (2 * thigh * calf))),
      );
      const hipAngle = Math.atan2(-z, d) + Math.atan2(-calf * sin(bend), thigh + calf * cos(bend));
      const roll = Math.atan2(dx, high - y);
      hip.rotation.set(hipAngle, 0, roll, 'ZXY');
      knee.rotation.x = bend;
      boot.rotation.set(angle - hipAngle - bend, -s * 0.068, -roll, 'XYZ');
      const elbowBend = 0.19 + 0.21 * moving + 0.71 * run - 0.07 * s * swing;
      arm.rotation.set(
        -0.11 - 0.078 * moving - 0.225 * run - (0.38 + 0.42 * run) * s * swing,
        s * (0.13 + 0.09 * run),
        s * (0.092 + 0.046 * moving + 0.014 * breath),
        'ZXY',
      );
      elbow.rotation.x = elbowBend;
      footU[i].set(x, lift, z - 0.047);
    }
    pelvis.updateMatrixWorld(true);
    api.frame++;
  }

  // The optional software renderer expects the same interleaved format as
  // city buildings. Allocate once, then pose each vertex into world space.
  let proxy, poses;
  const pt = new T.Vector3(),
    normal = new T.Vector3();
  function softwareMesh() {
    if (!proxy) {
      const g = new T.BufferGeometry();
      const b = new T.InterleavedBuffer(new Float32Array(joints.length * 13), 13);
      g.setAttribute('position', new T.InterleavedBufferAttribute(b, 3, 0));
      g.setIndex(geo.index);
      g.boundingSphere = geo.boundingSphere;
      proxy = new T.Mesh(g, material);
      poses = bones.map(() => new T.Matrix4());
    }
    root.updateMatrixWorld(true);
    proxy.matrixWorld.copy(root.matrixWorld);
    for (let i = 0; i < bones.length; i++) poses[i].multiplyMatrices(root.matrixWorld, bones[i].matrixWorld);
    const ar = proxy.geometry.attributes.position.data.array,
      nor = geo.attributes.normal.array;
    for (let j = 0; j < joints.length; j++) {
      const m = poses[joints[j]],
        off = j * 13;
      pt.fromArray(xyz, j * 3)
        .applyMatrix4(m)
        .toArray(ar, off);
      normal
        .fromArray(nor, j * 3)
        .transformDirection(m)
        .toArray(ar, off + 3);
      ar[off + 8] = 6.03;
      ar[off + 9] = 3;
      for (let k = 0; k < 3; k++) ar[off + 10 + k] = colors[j * 3 + k] / 255;
    }
    return proxy;
  }
  const api = { root, update, softwareMesh, frame: 0 };
  update(0, 0, 0, 0);
  return api;
}
