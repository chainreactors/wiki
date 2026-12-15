// Chapter 05 · Finale: a quiet horizon star-ring and the faintest red afterglow — a clean stage
// for the application desk and the site footer.
import * as THREE from 'three';
import { glowPointsMaterial, afterglowMaterial, hdr, RED, WARM, rand, gauss } from '../gl.js';

export function createHorizon(q) {
  const group = new THREE.Group();
  const spin = new THREE.Group();
  group.add(spin);
  const timeMats = [];

  const n = Math.round(5200 * q);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), scale = new Float32Array(n), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const band = rand() < 0.75;
    const r = band ? 26 + gauss() * 1.6 : 18 + rand() * 22;
    pos.set([Math.cos(a) * r, gauss() * (band ? 0.25 : 0.9), Math.sin(a) * r], i * 3);
    const red = r < 25.5 && rand() < 0.35;
    const c = red ? hdr(RED, 0.85) : hdr(WARM, 0.35 + rand() * 0.6);
    col.set([c.r, c.g, c.b], i * 3);
    scale[i] = 0.5 + Math.pow(rand(), 3) * 2;
    seed[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = glowPointsMaterial({ size: 1.5, drift: 0.15, near: 90, far: 140 });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  spin.add(pts);
  timeMats.push(mat);

  const arcs = [
    new THREE.Mesh(new THREE.TorusGeometry(26, 0.02, 6, 400), new THREE.MeshBasicMaterial({ color: hdr(WARM, 0.5), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })),
    new THREE.Mesh(new THREE.TorusGeometry(23.4, 0.014, 6, 400), new THREE.MeshBasicMaterial({ color: hdr(RED, 0.8), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })),
  ];
  for (const a of arcs) { a.rotation.x = Math.PI / 2; spin.add(a); }

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(140, 40), afterglowMaterial());
  glow.position.set(0, 2, -34);
  group.add(glow);
  timeMats.push(glow.material);

  function update(t, act) {
    spin.rotation.y = t * 0.012;
    glow.material.uniforms.uAct.value = act;
    arcs[0].material.opacity = 0.5 * act;
    arcs[1].material.opacity = 0.42 * act;
    mat.uniforms.uOpacity.value = act;
  }
  return { group, update, timeMats };
}
