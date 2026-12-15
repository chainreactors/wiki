/* Five live product studies. One shared WebGL context renders into the cards'
   2D canvases, so the overview never opens five full product applications. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const GROUPS = 16;
  const STRIDE = 11;
  const RED = [1, .055, .035], HOT = [1, .42, .2];
  const METAL = [.065, .075, .095], SILVER = [.52, .59, .68];
  const GOLD = [.86, .47, .12], BRONZE = [.12, .065, .025];
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const noGL = new URLSearchParams(location.search).has('nogl');
  const mix = (a, b, t) => a + (b - a) * t;
  const fract = x => x - Math.floor(x);

  function matrix(out, at, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1) {
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    out.set([
      c * e * scale, (a * f + b * e * d) * scale, (b * f - a * e * d) * scale, 0,
      -c * f * scale, (a * e - b * f * d) * scale, (b * e + a * f * d) * scale, 0,
      d * scale, -b * c * scale, a * c * scale, 0, x, y, z, 1,
    ], at * 16);
  }

  function camera(out, eye, target, aspect, fov) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz); zx /= len; zy /= len; zz /= len;
    len = Math.hypot(zz, zx);
    const xx = zz / len, xz = -zx / len;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    const view = [xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0,
      -(xx * eye[0] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1];
    // Keep the model's vertical framing as cards change from portrait to wide.
    const f = 1 / Math.tan(fov * Math.PI / 360), near = .1, far = 60;
    for (let col = 0; col < 4; col++) {
      const i = col * 4;
      out[i] = f / aspect * view[i];
      out[i + 1] = f * view[i + 1];
      out[i + 2] = (far + near) / (near - far) * view[i + 2] + 2 * far * near / (near - far) * view[i + 3];
      out[i + 3] = -view[i + 2];
    }
  }

  class Geometry {
    constructor() { this.faces = []; this.lines = []; this.points = []; }
    vertex(list, p, n, color, group, glow) { list.push(...p, ...n, ...color, group, glow); }
    line(a, b, color = RED, group = 0) {
      this.vertex(this.lines, a, [0, 1, 0], color, group, 0);
      this.vertex(this.lines, b, [0, 1, 0], color, group, 0);
    }
    point(p, color = RED, size = 12, group = 0) { this.vertex(this.points, p, [0, 1, 0], color, group, size); }
    triangle(a, b, c, color, group = 0, glow = 0) {
      const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...n) || 1;
      for (const p of [a, b, c]) this.vertex(this.faces, p, n.map(x => x / length), color, group, glow);
    }
    box(x, y, z, w, h, d, color = METAL, group = 0, edge = null, glow = 0) {
      const p = [];
      for (let k = 0; k < 8; k++) p.push([x + ((k & 1) ? w : -w) / 2, y + ((k & 2) ? h : -h) / 2, z + ((k & 4) ? d : -d) / 2]);
      for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) {
        this.triangle(p[a], p[b], p[c], color, group, glow);
        this.triangle(p[a], p[c], p[d], color, group, glow);
      }
      if (edge) for (let k = 0; k < 8; k++) for (const bit of [1, 2, 4]) if (!(k & bit)) this.line(p[k], p[k | bit], edge, group);
    }
    octa(p, radius, color = METAL, group = 0, edge = RED) {
      const points = [[radius, 0, 0], [0, 0, radius], [-radius, 0, 0], [0, 0, -radius]].map(v => v.map((x, k) => x + p[k]));
      const top = [p[0], p[1] + radius, p[2]], bottom = [p[0], p[1] - radius, p[2]];
      for (let i = 0; i < 4; i++) {
        const a = points[i], b = points[(i + 1) % 4];
        this.triangle(top, a, b, color, group);
        this.triangle(bottom, b, a, color, group);
        if (edge) { this.line(top, a, edge, group); this.line(bottom, a, edge, group); this.line(a, b, edge, group); }
      }
    }
    tube(a, b, radius, color = METAL, group = 0, edge = null) {
      const v = b.map((x, i) => x - a[i]), length = Math.hypot(...v);
      const dir = v.map(x => x / length);
      const side = Math.abs(dir[1]) < .9 ? [-dir[2], 0, dir[0]] : [0, -dir[2], dir[1]];
      const sl = Math.hypot(...side); for (let k = 0; k < 3; k++) side[k] /= sl;
      const up = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]];
      const ring = (p, angle) => p.map((x, i) => x + radius * (side[i] * Math.cos(angle) + up[i] * Math.sin(angle)));
      for (let k = 0; k < 6; k++) {
        const a1 = ring(a, k * TAU / 6), a2 = ring(a, (k + 1) * TAU / 6), b1 = ring(b, k * TAU / 6), b2 = ring(b, (k + 1) * TAU / 6);
        this.triangle(a1, a2, b1, color, group); this.triangle(a2, b2, b1, color, group);
        if (edge && k % 2 === 0) this.line(a1, b1, edge, group);
      }
    }
    ring(radius, color, group = 0, plane = 'xz', center = [0, 0, 0], start = 0, end = TAU, thickness = 0) {
      const p = t => {
        const a = Math.cos(t) * radius, b = Math.sin(t) * radius;
        return (plane === 'xy' ? [a, b, 0] : plane === 'yz' ? [0, a, b] : [a, 0, b]).map((x, i) => x + center[i]);
      };
      const steps = Math.ceil((end - start) * 12);
      for (let k = 0; k < steps; k++) {
        const a = p(mix(start, end, k / steps)), b = p(mix(start, end, (k + 1) / steps));
        if (thickness) this.tube(a, b, thickness, METAL, group, color);
        else this.line(a, b, color, group);
      }
    }
    grid(color = [.055, .065, .08], y = -1.35, span = 5) {
      for (let k = -span; k <= span; k++) {
        this.line([k, y, -span], [k, y, span], color);
        this.line([-span, y, k], [span, y, k], color);
      }
    }
    dust(color = [.25, .28, .34], count = 70) {
      for (let k = 0; k < count; k++) this.point([(fract(Math.sin(k * 127.1 + 2) * 43758.5453) - .5) * 12,
        (fract(Math.sin(k * 311.7 + 8) * 43758.5453) - .4) * 5,
        (fract(Math.sin(k * 74.7 + 1) * 43758.5453) - .5) * 9], color, 1.8);
    }
  }

  // Packets are actual geometry travelling through each model, with a soft halo.
  function packet(g, group, color = RED, size = .055) {
    g.octa([0, 0, 0], size, color, group, color);
    g.point([0, 0, 0], color, 17, group);
  }
  function along(out, group, route, t) {
    const at = fract(t) * (route.length - 1), i = Math.min(route.length - 2, Math.floor(at)), f = at - i;
    matrix(out, group, ...route[i].map((x, k) => mix(x, route[i + 1][k], f)));
  }

  function breach() {
    const g = new Geometry();
    g.grid(); g.dust();
    const route = [[-4, -.15, .05], [-2.2, .25, -.15], [0, -.15, .18], [2.2, .25, -.1], [3.8, .05, 0]];
    for (let k = 0; k < 3; k++) {
      const group = k + 1;
      // Open, segmented armour rings make each penetrated layer readable.
      for (let j = 0; j < 12; j++) {
        const a = j * TAU / 12 + .04, b = (j + 1) * TAU / 12 - .04;
        g.ring(1.12, j % 3 === 0 ? HOT : [.3, .07, .045], group, 'yz', [0, 0, 0], a, b, .08);
      }
      g.ring(1.36, [.24, .27, .31], group, 'yz', [0, 0, 0], .25, TAU - .25);
      for (let j = 0; j < 6; j++) {
        const a = j * TAU / 6;
        g.box(0, Math.cos(a) * 1.24, Math.sin(a) * 1.24, .18, .12, .12, METAL, group, RED);
      }
      g.box((k - 1) * 2.2, -1.27, 0, 1.25, .12, 2.8, [.025, .03, .04], 0, [.09, .1, .13]);
    }
    for (let k = 0; k < route.length - 1; k++) g.line(route[k], route[k + 1], [.5, .09, .045]);
    for (const p of route.slice(1, -1)) { g.octa(p, .13, METAL, 0, HOT); g.point(p, RED, 10); }
    g.octa([0, 0, 0], .33, [.15, .035, .02], 4, HOT);
    g.ring(.5, RED, 4, 'yz');
    g.point([3.8, .05, 0], HOT, 24);
    for (let k = 0; k < 4; k++) packet(g, k + 8, k === 3 ? HOT : RED);
    return { g, eye: [5.5, 3.8, 10], target: [0, -.05, 0], fov: 22, tint: RED,
      update(t, m) {
        for (let k = 0; k < 3; k++) matrix(m, k + 1, (k - 1) * 2.2, 0, 0, t * (.22 + k * .035) * (k === 1 ? -1 : 1));
        matrix(m, 4, 3.8, .05, 0, t * .4, t * .6);
        for (let k = 0; k < 4; k++) along(m, k + 8, route, t / 5.4 + k / 4);
      } };
  }

  function command() {
    const g = new Geometry(), terminals = [];
    g.grid([.065, .035, .04]); g.dust();
    g.ring(2.9, [.25, .035, .025], 0, 'xz', [0, -1.15, 0]);
    g.ring(1.45, [.3, .035, .025], 2, 'xz');
    g.ring(1.2, RED, 3, 'xy', [0, 0, 0], .2, TAU - .35);
    g.octa([0, 0, 0], .7, [.095, .025, .025], 1, RED);
    g.octa([0, 0, 0], .25, HOT, 1, HOT); g.point([0, 0, 0], RED, 35, 1);
    for (let k = 0; k < 18; k++) {
      const a = k * TAU / 18, p = [Math.cos(a) * 2.7, -.8 + (k % 3) * .36, Math.sin(a) * 2.7];
      terminals.push(p);
      g.box(...p, .42, .56, .26, [.035, .04, .05], 0, [.28, .045, .035]);
      for (let n = 0; n < 3; n++) g.box(p[0], p[1] - .16 + n * .16, p[2] + .14, .29, .035, .025, k % 4 === 0 ? HOT : RED, 0, null, .7);
      const relay = [p[0] * .55, .25, p[2] * .55];
      g.line(p, relay, [.22, .025, .025]); g.line(relay, [0, .3, 0], [.32, .04, .025]);
      g.point(p, k % 4 === 0 ? HOT : RED, k % 4 === 0 ? 9 : 5);
    }
    for (let k = 0; k < 8; k++) packet(g, k + 5, k % 3 === 0 ? HOT : RED, .045);
    return { g, eye: [6.5, 5.7, 8.5], target: [0, -.15, 0], fov: 25, tint: RED,
      update(t, m) {
        matrix(m, 1, 0, .35 + Math.sin(t * .8) * .08, 0, .2, t * .38);
        matrix(m, 2, 0, .35, 0, .2, t * .23, .25);
        matrix(m, 3, 0, .35, 0, -.25, -t * .3, .45);
        for (let k = 0; k < 8; k++) {
          const p = terminals[(k * 2 + Math.floor(t / 5) * 3) % terminals.length];
          along(m, k + 5, [p, [p[0] * .55, .25, p[2] * .55], [0, .35, 0]], t / 2.6 + k / 8);
        }
      } };
  }

  function contain() {
    const g = new Geometry();
    g.dust([.2, .25, .32], 45);
    g.box(0, -.65, 0, 8, .12, 4.6, [.018, .025, .038], 0, [.19, .23, .3]);
    for (let k = 0; k < 6; k++) {
      const x = (k % 3 - 1) * 2.7, z = k < 3 ? -1.5 : 1.5;
      g.box(x, -.45, z, 1.05, .2, .68, METAL, 0, [.22, .27, .33]);
      for (let n = 0; n < 7; n++) for (const side of [-1, 1]) g.box(x - .42 + n * .14, -.5, z + side * .4, .045, .04, .18, SILVER);
      g.line([x, -.55, z], [x, -.55, z * .38], [.32, .4, .5]);
      g.line([x, -.55, z * .38], [.4, -.55, z * .38], [.32, .4, .5]);
    }
    g.box(.4, -.32, 0, 1.3, .26, 1.2, [.085, .095, .12], 0, SILVER);
    g.ring(.95, SILVER, 1, 'yz', [0, 0, 0], 0, TAU, .055);
    g.ring(1.1, [.32, .37, .45], 1, 'yz', [0, 0, 0], .12, TAU - .12);
    for (const z of [-.55, .55]) {
      g.line([-3.7, -.12, z], [3.7, -.12, z], z < 0 ? [.45, .06, .055] : [.6, .65, .72]);
      g.box(.4, .2, z, .08, 1.15, .07, z < 0 ? RED : SILVER, 1, null, .3);
    }
    // The red route ends at a closed gate; the trusted route crosses it.
    g.line([.3, -.12, -.8], [.3, .55, -.3], RED, 1);
    g.line([.3, -.12, -.3], [.3, .55, -.8], RED, 1);
    g.point([.15, -.12, -.55], RED, 22, 2);
    for (let k = 0; k < 4; k++) packet(g, k + 5, k < 2 ? RED : SILVER);
    return { g, eye: [6.6, 6.5, 9.5], target: [0, -.05, 0], fov: 24, tint: [.4, .5, .7],
      update(t, m) {
        matrix(m, 1, .4, .15, 0, Math.sin(t * .7) * .05);
        const pulse = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 6);
        matrix(m, 2, 0, 0, 0, 0, 0, 0, .7 + pulse * .55);
        for (let k = 0; k < 4; k++) {
          const f = fract(t / 3 + k * .5), blocked = k < 2;
          matrix(m, k + 5, blocked ? mix(-3.7, .18, Math.min(1, f * 1.3)) : mix(-3.7, 3.7, f), -.12, blocked ? -.55 : .55,
            0, t, 0, blocked && f > .77 ? Math.max(.01, 1 - (f - .77) / .23) : 1);
        }
      } };
  }

  function knowledge() {
    const g = new Geometry(), shelves = [];
    g.grid([.1, .065, .025], -1.3, 5); g.dust([.5, .3, .1], 80);
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
      const x = side * 2.35, z = (k - 1.5) * 1.35;
      shelves.push([x, .15 + (k % 3) * .4, z]);
      for (const dz of [-.56, .56]) g.box(x, .15, z + dz, .5, 2.8, .06, BRONZE, 0, [.3, .18, .05]);
      for (let level = 0; level < 5; level++) {
        const y = -1.18 + level * .64;
        g.box(x, y, z, .55, .06, 1.18, BRONZE, 0, GOLD);
        if (level === 4) continue;
        for (let book = 0; book < 7; book++) {
          const h = .3 + fract((book + k * 3) * .618) * .22;
          g.box(x - side * .035, y + h / 2 + .035, z - .46 + book * .145, .34, h, .085,
            book % 3 === 0 ? [.24, .1, .026] : [.08, .065, .04], 0, [.4, .23, .075]);
        }
      }
      g.line([x, -.8, z], [0, -.8, z], [.22, .12, .04]);
      g.line([0, -.8, z], [0, .1, 0], [.3, .16, .05]);
    }
    g.octa([0, 0, 0], .58, [.14, .09, .035], 1, GOLD); g.point([0, 0, 0], GOLD, 24, 1);
    for (let k = 0; k < 4; k++) {
      g.box(0, 0, 0, 1.35 - k * .16, .065, 1.35 - k * .16, [.08, .06, .035], k + 2, GOLD);
      g.ring(.85 + k * .13, [.28, .17, .055], k + 2, 'xz');
    }
    for (let k = 0; k < 6; k++) packet(g, k + 8, GOLD, .035);
    return { g, eye: [7.4, 4.7, 10], target: [0, .15, 0], fov: 22, tint: GOLD,
      update(t, m) {
        matrix(m, 1, 0, .5 + Math.sin(t * .8) * .09, 0, .1, t * .35);
        for (let k = 0; k < 4; k++) matrix(m, k + 2, 0, -.75 + k * .28 + Math.sin(t + k) * .045, 0, 0, Math.sin(t * .4 + k * .5) * .16);
        for (let k = 0; k < 6; k++) {
          const p = shelves[(k + Math.floor(t / 6)) % shelves.length];
          along(m, k + 8, [p, [p[0] * .5, p[1] + .35, p[2] * .6], [0, .5, 0]], t / 4 + k / 6);
        }
      } };
  }

  function surface() {
    const g = new Geometry(), nodes = [];
    g.dust([.5, .55, .62], 140);
    const radius = 1.65;
    for (let j = 1; j < 9; j++) {
      const phi = j * Math.PI / 9;
      g.ring(Math.sin(phi) * radius, [.2, .25, .32], 1, 'xz', [0, Math.cos(phi) * radius, 0]);
    }
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 10;
      for (let k = 0; k < 72; k++) {
        const p = t => [Math.cos(t) * Math.cos(a) * radius, Math.sin(t) * radius, Math.cos(t) * Math.sin(a) * radius];
        g.line(p(k * TAU / 72), p((k + 1) * TAU / 72), [.25, .3, .38], 1);
      }
    }
    for (let k = 0; k < 90; k++) {
      const y = 1 - (k + .5) * 2 / 90, a = k * 2.399963, r = Math.sqrt(1 - y * y);
      const p = [Math.cos(a) * r * radius, y * radius, Math.sin(a) * r * radius];
      nodes.push(p); g.point(p, k % 11 === 0 ? RED : SILVER, k % 11 === 0 ? 12 : 4, 1);
      if (k > 4 && k % 2 === 0) g.line(nodes[k - 5], p, k % 11 === 0 ? [.5, .045, .035] : [.14, .18, .24], 1);
    }
    g.ring(2.3, [.35, .39, .45], 2, 'xz');
    g.ring(2.65, [.2, .23, .3], 3, 'xz', [0, 0, 0], .3, TAU - .3);
    g.ring(1.7, RED, 4, 'xy', [0, 0, 0], -.45, .9);
    for (let k = 0; k < 5; k++) packet(g, k + 8, k % 2 ? SILVER : RED, .04);
    return { g, eye: [6, 3.5, 9], target: [0, 0, 0], fov: 23, tint: [.35, .45, .65],
      update(t, m) {
        matrix(m, 1, 0, 0, 0, .12, t * .14, -.12);
        matrix(m, 2, 0, 0, 0, .52, -.3, .28);
        matrix(m, 3, 0, 0, 0, -.6, .25, -.5);
        matrix(m, 4, 0, 0, 0, .2, t * .65);
        for (let k = 0; k < 5; k++) {
          const a = t * (.24 + k * .025) + k * TAU / 5, r = k % 2 ? 2.65 : 2.3;
          matrix(m, k + 8, Math.cos(a) * r, Math.sin(a) * .75, Math.sin(a) * r * .8);
        }
      } };
  }

  const vertexSource = `
    attribute vec3 aPosition, aNormal, aColor;
    attribute float aGroup, aGlow;
    uniform mat4 uVP, uWorld, uGroups[16];
    uniform vec3 uTint;
    uniform mediump float uMode;
    uniform float uScale, uIntensity;
    varying vec3 vColor;
    void main() {
      mat4 model = uWorld * uGroups[int(aGroup)];
      vec4 p = model * vec4(aPosition, 1.0);
      gl_Position = uVP * p;
      if (uMode < 0.5) {
        vec3 n = normalize(mat3(model) * aNormal);
        float light = .24 + .72 * max(dot(n, normalize(vec3(-.6, 1.0, 1.2))), 0.0);
        float rim = pow(1.0 - abs(n.z), 3.0) * .12;
        vec3 bounce = uTint * .055 / (1.0 + dot(p.xyz, p.xyz) * .12);
        vColor = sqrt(max(aColor * (light + rim + aGlow) + bounce, vec3(0.0)));
      } else vColor = aColor * uIntensity;
      gl_PointSize = clamp(aGlow * uScale * 10.0 / max(2.0, gl_Position.w), 1.0, 64.0);
    }`;
  const fragmentSource = `
    precision mediump float;
    uniform float uMode;
    varying vec3 vColor;
    void main() {
      if (uMode > 1.5) {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = dot(p, p);
        if (d > 1.0) discard;
        float glow = exp(-d * 5.5) * .7 + exp(-d * 42.0) * .8;
        gl_FragColor = vec4(vColor, glow);
      } else gl_FragColor = vec4(vColor, uMode > .5 ? .68 : 1.0);
    }`;

  class Renderer {
    constructor() {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 960; this.canvas.height = 450;
      this.gl = this.canvas.getContext('webgl', { alpha: false, antialias: true, stencil: false, powerPreference: 'low-power' });
      if (!this.gl) throw new Error('WebGL unavailable');
      this.models = new Map();
      this.matrices = new Float32Array(16 * GROUPS);
      this.world = new Float32Array(16); this.vp = new Float32Array(16);
      this.init();
    }
    init() {
      const gl = this.gl;
      const shader = (type, source) => {
        const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const vs = shader(gl.VERTEX_SHADER, vertexSource), fs = shader(gl.FRAGMENT_SHADER, fragmentSource);
      this.program = gl.createProgram(); gl.attachShader(this.program, vs); gl.attachShader(this.program, fs); gl.linkProgram(this.program);
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.program));
      this.attrs = ['aPosition', 'aNormal', 'aColor', 'aGroup', 'aGlow'].map(key => gl.getAttribLocation(this.program, key));
      this.u = Object.fromEntries(['VP', 'World', 'Groups[0]', 'Tint', 'Mode', 'Scale', 'Intensity'].map(key => [key, gl.getUniformLocation(this.program, 'u' + key)]));
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.clearColor(.021, .024, .031, 1);
      this.models.clear();
    }
    model(id) {
      if (this.models.has(id)) return this.models.get(id);
      const model = ({ cairn: breach, iom: command, cyberguard: contain, cyberhub: knowledge, collider: surface })[id]?.();
      if (!model) return null;
      model.buffers = ['faces', 'lines', 'points'].map(key => {
        const data = new Float32Array(model.g[key]), buffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer); this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
        return { buffer, count: data.length / STRIDE };
      });
      delete model.g;
      this.models.set(id, model); return model;
    }
    draw(view, time) {
      const gl = this.gl, model = this.model(view.id);
      if (!model) return;
      const { width, height } = view.canvas;
      for (let k = 0; k < GROUPS; k++) this.matrices.set(identity, k * 16);
      model.update(time, this.matrices);
      matrix(this.world, 0, 0, 0, 0, 0, Math.sin(time * .16) * .1);
      camera(this.vp, model.eye, model.target, width / height, model.fov);
      gl.viewport(0, 0, width, height); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.program);
      gl.uniformMatrix4fv(this.u.VP, false, this.vp); gl.uniformMatrix4fv(this.u.World, false, this.world);
      gl.uniformMatrix4fv(this.u['Groups[0]'], false, this.matrices); gl.uniform3fv(this.u.Tint, model.tint);
      gl.uniform1f(this.u.Scale, height / 220); gl.uniform1f(this.u.Intensity, 1.15);
      for (let k = 0; k < 3; k++) {
        const { buffer, count } = model.buffers[k];
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        for (let a = 0; a < this.attrs.length; a++) {
          gl.enableVertexAttribArray(this.attrs[a]);
          gl.vertexAttribPointer(this.attrs[a], a < 3 ? 3 : 1, gl.FLOAT, false, STRIDE * 4, [0, 12, 24, 36, 40][a]);
        }
        gl.uniform1f(this.u.Mode, k);
        if (k) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); }
        gl.drawArrays([gl.TRIANGLES, gl.LINES, gl.POINTS][k], 0, count);
      }
      // Copy immediately: preserveDrawingBuffer is unnecessary and costs memory.
      view.ctx.drawImage(this.canvas, 0, this.canvas.height - height, width, height, 0, 0, width, height);
    }
  }

  let views = [], section = null, button = null, renderer = null;
  let raf = 0, last = 0, paintedAt = 0, time = 1.4, paused = false, failed = false, lost = false;
  function syncButton() {
    if (!button) return;
    button.hidden = noGL || reduced.matches || failed || lost || !renderer;
    button.setAttribute('aria-pressed', String(paused));
    const rl = document.documentElement.lang || '';
    button.textContent = rl.startsWith('zh') ? (paused ? '播放动效' : '暂停动效') : rl.startsWith('ja') ? (paused ? 'モーション再生' : 'モーション一時停止') : (paused ? 'Play motion' : 'Pause motion');
  }
  new MutationObserver(syncButton).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
  function fallback() {
    stop(); for (const view of views) view.media.classList.remove('is-live'); syncButton();
  }
  function ensureRenderer() {
    if (renderer) return true;
    try {
      renderer = new Renderer();
      renderer.canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lost = true; fallback(); });
      renderer.canvas.addEventListener('webglcontextrestored', () => {
        try { renderer.init(); lost = false; for (const v of views) v.dirty = true; syncButton(); schedule(); }
        catch { failed = true; fallback(); }
      });
      syncButton(); return true;
    } catch (error) {
      failed = true; syncButton(); console.warn('[product previews]', error.message); return false;
    }
  }
  function schedule() {
    if (noGL || reduced.matches || document.hidden || failed || lost || !views.some(v => v.visible && (!paused || v.dirty))) { stop(); return; }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (noGL || reduced.matches || document.hidden || failed || lost) { stop(); return; }
    if (now - paintedAt < 1000 / 30) { schedule(); return; }
    const visible = views.filter(v => v.visible && v.canvas.width > 0 && v.canvas.height > 0);
    if (!visible.length || !ensureRenderer()) { stop(); return; }
    if (!paused && last) time += Math.min(.1, (now - last) / 1000);
    last = now; paintedAt = now;
    try {
      for (const view of visible) if (!paused || view.dirty) {
        renderer.draw(view, time); view.dirty = false; view.frames++;
        view.media.classList.add('is-live');
      }
    } catch (error) { failed = true; console.warn('[product previews]', error.message); fallback(); return; }
    schedule();
  }
  const resize = 'ResizeObserver' in window ? new ResizeObserver(entries => {
    for (const entry of entries) {
      const view = views.find(v => v.media === entry.target);
      if (!view) continue;
      size(view, entry.contentRect.width, entry.contentRect.height);
    }
    schedule();
  }) : null;
  const intersection = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const view = views.find(v => v.media === entry.target);
      if (view) view.visible = entry.isIntersecting;
    }
    schedule();
  }, { threshold: 0 }) : null;
  function size(view, width, height) {
    const scale = Math.min(devicePixelRatio || 1, 1.5, 960 / Math.max(1, width), 450 / Math.max(1, height));
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    if (view.canvas.width !== w || view.canvas.height !== h) { view.canvas.width = w; view.canvas.height = h; view.dirty = true; }
  }
  function toggle() { paused = !paused; last = 0; syncButton(); schedule(); }
  function mount(element) {
    stop(); resize?.disconnect(); intersection?.disconnect(); views = []; section = element;
    if (!section) return;
    const nextButton = section.querySelector('.product-motion-toggle');
    if (nextButton !== button) { button?.removeEventListener('click', toggle); button = nextButton; button?.addEventListener('click', toggle); }
    for (const card of section.querySelectorAll('.xcard')) {
      const media = card.querySelector('.product-media'), canvas = card.querySelector('.product-preview');
      const ctx = canvas?.getContext('2d', { alpha: false });
      if (!media || !ctx) continue;
      const rect = media.getBoundingClientRect();
      const view = { id: card.dataset.product, media, canvas, ctx, dirty: true, frames: 0, visible: !intersection && rect.bottom > 0 && rect.top < innerHeight };
      views.push(view); size(view, media.clientWidth, media.clientHeight);
      resize?.observe(media); intersection?.observe(media);
    }
    syncButton(); schedule();
  }
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => { if (reduced.matches) fallback(); else schedule(); syncButton(); });
  addEventListener('pagehide', stop);
  addEventListener('pageshow', schedule);
  if (!resize || !intersection) addEventListener('resize', () => mount(section));
  if (!intersection) addEventListener('scroll', () => {
    for (const view of views) { const rect = view.media.getBoundingClientRect(); view.visible = rect.bottom > 0 && rect.top < innerHeight; }
    schedule();
  }, { passive: true });
  window.ReactorProductPreviews = { mount };
  if (new URLSearchParams(location.search).has('debug')) window.__productPreviews = {
    get state() { return { time, paused, running: !!raf, failed, lost, models: renderer?.models.size || 0,
      views: views.map(v => ({ id: v.id, visible: v.visible, frames: v.frames, width: v.canvas.width, height: v.canvas.height })) }; },
  };
})();

