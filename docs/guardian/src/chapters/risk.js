// Chapter 02 · Risk landscape: an obsidian infrastructure node array, release-pipeline topology
// routed through its channels, and three restrained red alert ripples (one per public incident).
import * as THREE from 'three';
import { glowPointsMaterial, rippleFloorMaterial, rippleAt, hdr, RED, WARM, rand } from '../gl.js';

const N = 11, S = 1.55, HALF = (N - 1) / 2;

export function createRisk(q) {
  const group = new THREE.Group();
  const timeMats = [];

  // Node pillars
  const count = N * N;
  const pillarGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x08080b, metalness: 0.75, roughness: 0.32, flatShading: true });
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, count);
  const caps = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    count,
  );
  const nodes = [];
  const m = new THREE.Matrix4(), qt = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i - HALF) * S, z = (j - HALF) * S;
    const dist = Math.hypot(i - HALF, j - HALF) / HALF;
    const h = 0.25 + Math.pow(rand(), 2) * 2.2 * (1.15 - dist * 0.6);
    const w = 0.5 + rand() * 0.18;
    const k = nodes.length;
    pillars.setMatrixAt(k, m.compose(p.set(x, 0, z), qt.identity(), sc.set(w, h, w)));
    caps.setMatrixAt(k, m.compose(p.set(x, h + 0.012, z), qt.identity(), sc.set(w * 0.92, 1, w * 0.92)));
    caps.setColorAt(k, new THREE.Color(0));
    nodes.push({ x, z, h, base: 0.03 + rand() * 0.05, flick: rand() * 10 });
  }
  group.add(pillars, caps);

  // Three incident epicentres (plane-local coords: world z = -y)
  const epi = [[-3, -2], [3, 2], [1, -4]].map(([i, j]) => ({ x: i * S, z: j * S }));
  const centers = epi.map(e => new THREE.Vector2(e.x, -e.z));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34).rotateX(0), rippleFloorMaterial(centers));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.005;
  group.add(floor);
  timeMats.push(floor.material);

  const beams = epi.map(e => {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 7, 6, 1, true).translate(0, 3.5, 0),
      new THREE.MeshBasicMaterial({ color: hdr(RED, 0.9), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    beam.position.set(e.x, 0, e.z);
    group.add(beam);
    return beam;
  });

  // Release-pipeline topology routed along channels between pillars
  const routes = [];
  const lineMat = new THREE.LineBasicMaterial({ color: hdr(WARM, 0.5), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const tamperMat = new THREE.LineBasicMaterial({ color: hdr(RED, 0.85), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  const ch = v => (v + 0.5) * S;
  const routeSpecs = [
    { from: [-5, -1], steps: 16, tampered: false },
    { from: [-5, 3], steps: 18, tampered: true },
    { from: [-2, -5], steps: 14, tampered: false },
    { from: [-5, -4], steps: 12, tampered: false },
  ];
  for (const r of routeSpecs) {
    let [cx, cz] = r.from;
    const pts = [new THREE.Vector3(ch(cx), 0.04, ch(cz))];
    for (let s = 0; s < r.steps; s++) {
      if (rand() < 0.62) cx = Math.min(4, cx + 1); else cz = Math.max(-5, Math.min(4, cz + (rand() < 0.5 ? 1 : -1)));
      pts.push(new THREE.Vector3(ch(cx), 0.04, ch(cz)));
    }
    const lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), r.tampered ? tamperMat : lineMat);
    group.add(line);
    routes.push({ pts, lens, total: lens[lens.length - 1], tampered: r.tampered });
  }

  // Packets flowing through the pipelines
  const perRoute = Math.max(4, Math.round(9 * q));
  const pc = routes.length * perRoute;
  const pPos = new Float32Array(pc * 3), pCol = new Float32Array(pc * 3), pScale = new Float32Array(pc).fill(1.4), pSeed = new Float32Array(pc);
  for (let i = 0; i < pc; i++) pSeed[i] = rand();
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pg.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3));
  pg.setAttribute('aScale', new THREE.BufferAttribute(pScale, 1));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
  const pMat = glowPointsMaterial({ size: 1.2, near: 80, far: 140 });
  const packets = new THREE.Points(pg, pMat);
  packets.frustumCulled = false;
  group.add(packets);
  timeMats.push(pMat);

  const tmp = new THREE.Vector3(), cc = new THREE.Color(), redHot = hdr(RED, 1.05), warmHot = hdr(WARM, 1.0);
  function along(route, d, out) {
    let i = 1;
    while (i < route.lens.length - 1 && route.lens[i] < d) i++;
    const t = (d - route.lens[i - 1]) / Math.max(1e-4, route.lens[i] - route.lens[i - 1]);
    return out.lerpVectors(route.pts[i - 1], route.pts[i], Math.min(1, Math.max(0, t)));
  }

  function update(t, act) {
    floor.material.uniforms.uAct.value = act;
    for (let k = 0; k < nodes.length; k++) {
      const n = nodes[k];
      const r = Math.min(1, rippleAt(n.x, -n.z, centers, t));
      const flick = n.base * (0.7 + 0.3 * Math.sin(t * 2 + n.flick));
      cc.setRGB(0.95 * flick, 0.92 * flick, 0.9 * flick).lerp(redHot, r * 0.5).multiplyScalar(act);
      caps.setColorAt(k, cc);
    }
    caps.instanceColor.needsUpdate = true;
    beams.forEach((b, i) => { b.material.opacity = act * (0.14 + 0.08 * Math.sin(t * 1.4 + i * 2.1)); });
    let k = 0;
    for (const route of routes) {
      for (let i = 0; i < perRoute; i++, k++) {
        const f = ((t * 0.06 + i / perRoute) % 1);
        along(route, f * route.total, tmp);
        pPos[k * 3] = tmp.x; pPos[k * 3 + 1] = tmp.y + 0.06; pPos[k * 3 + 2] = tmp.z;
        const col = route.tampered && f > 0.48 ? redHot : warmHot;
        const fade = Math.sin(Math.PI * f) * act;
        pCol[k * 3] = col.r * fade; pCol[k * 3 + 1] = col.g * fade; pCol[k * 3 + 2] = col.b * fade;
      }
    }
    pg.attributes.position.needsUpdate = true;
    pg.attributes.aColor.needsUpdate = true;
    lineMat.opacity = 0.22 * act; tamperMat.opacity = 0.4 * act;
    group.rotation.y = -0.5 + Math.sin(t * 0.05) * 0.08;
  }
  return { group, update, timeMats };
}
