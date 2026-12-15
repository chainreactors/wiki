// Chapter 04 · Guardian plan: a disciplined multi-agent patrol swarm orbits the open-source core
// while an outer hexagonal shield matrix closes in tile by tile — "inspect first, repair first".
import * as THREE from 'three';
import { obsidian, facetedShell, fresnelMaterial, swarmMaterial, hdr, RED, WARM, rand, clamp01 } from '../gl.js';

export function createGuardian(q) {
  const group = new THREE.Group();
  const timeMats = [];

  // Open-source core
  const core = facetedShell(new THREE.DodecahedronGeometry(1.7, 0), obsidian({ side: THREE.DoubleSide }), 0.86);
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 3), new THREE.MeshBasicMaterial({ color: hdr(RED, 1.1) }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.3, 40, 24), fresnelMaterial(RED, { power: 3.4, intensity: 0.16 }));
  const light = new THREE.PointLight(RED, 5, 8, 2);
  group.add(core, heart, halo, light);

  // Agent swarm with trails
  const agents = Math.round(260 * q), trail = 6, n = agents * trail;
  const orbit = new Float32Array(n * 4), jitter = new Float32Array(n * 3), phase = new Float32Array(n), tr = new Float32Array(n), hot = new Float32Array(n);
  const lanes = 7;
  for (let a = 0; a < agents; a++) {
    const lane = a % lanes;
    const r = 3.0 + lane * 0.42 + (rand() - 0.5) * 0.12;
    const inc = 0.35 + lane * 0.36;
    const node = lane * 0.9 + (rand() - 0.5) * 0.1;
    const sp = (lane % 2 ? -1 : 1) * (0.32 + rand() * 0.1) * (3.0 / r);
    const ph = rand() * Math.PI * 2;
    const jx = rand() - 0.5, jy = rand() - 0.5, jz = rand() - 0.5;
    const isHot = rand() < 0.12 ? 1 : 0;
    for (let k = 0; k < trail; k++) {
      const i = a * trail + k;
      orbit.set([r, inc, node, sp], i * 4);
      jitter.set([jx, jy, jz], i * 3);
      phase[i] = ph; tr[i] = k / trail; hot[i] = isHot;
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  sg.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4));
  sg.setAttribute('aJitter', new THREE.BufferAttribute(jitter, 3));
  sg.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  sg.setAttribute('aTrail', new THREE.BufferAttribute(tr, 1));
  sg.setAttribute('aHot', new THREE.BufferAttribute(hot, 1));
  const swarmMat = swarmMaterial();
  const swarm = new THREE.Points(sg, swarmMat);
  swarm.frustumCulled = false;
  group.add(swarm);
  timeMats.push(swarmMat);

  // Hexagonal shield matrix on a Fibonacci sphere
  const R = 6.4, tiles = Math.round(150 * Math.max(0.7, q));
  const hexShape = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; i ? hexShape.lineTo(Math.cos(a), Math.sin(a)) : hexShape.moveTo(Math.cos(a), Math.sin(a)); }
  const hexFill = new THREE.ShapeGeometry(hexShape);
  const hexEdge = new THREE.EdgesGeometry(hexFill);
  const tileSize = Math.sqrt(4 * Math.PI * R * R / tiles / 2.6) * 0.94;
  // Satin, no clearcoat: the back rim light would otherwise flare at grazing angles on the silhouette.
  const fillMat = obsidian({ transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.7, clearcoat: 0, envMapIntensity: 0.6, depthWrite: false });
  const fills = new THREE.InstancedMesh(hexFill, fillMat, tiles);
  const edgeGroup = new THREE.Group();
  const edgeMat = new THREE.LineBasicMaterial({ color: hdr(WARM, 0.6), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  const tileData = [];
  const up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < tiles; i++) {
    const y = 1 - (i + 0.5) / tiles * 2;
    const rr = Math.sqrt(1 - y * y);
    const th = i * Math.PI * (3 - Math.sqrt(5));
    const nrm = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, nrm);
    const delay = (1 - nrm.y) * 0.32 + rand() * 0.28; // closes from the pole down
    const e = new THREE.LineSegments(hexEdge, edgeMat);
    edgeGroup.add(e);
    tileData.push({ nrm, quat, delay, e, scatter: 3 + rand() * 6, spin: (rand() - 0.5) * 2 });
  }
  group.add(fills, edgeGroup);

  // Red scan latitude that sweeps the closed shield
  // 1px line loop (not a tube) so the edge-on silhouette never stacks into a hot spot.
  const scanPts = Array.from({ length: 256 }, (_, i) => { const a = i / 256 * Math.PI * 2; return new THREE.Vector3(Math.cos(a), Math.sin(a), 0); });
  const scan = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(scanPts), new THREE.LineBasicMaterial({ color: hdr(RED, 0.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scan.rotation.x = Math.PI / 2;
  group.add(scan);

  const m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), qq = new THREE.Quaternion(), twist = new THREE.Quaternion();
  function update(t, act) {
    core.rotation.set(t * 0.09, -t * 0.13, 0);
    core.userData.gap.value = 0.1 + Math.sin(t) * 0.04;
    heart.scale.setScalar(1 + Math.sin(t * 1.5) * 0.05);
    const order = clamp01(act * 1.25);
    swarmMat.uniforms.uOrder.value = order;
    const close = clamp01((act - 0.15) / 0.75);
    for (let i = 0; i < tiles; i++) {
      const d = tileData[i];
      const k = clamp01((close - d.delay) / 0.4);
      const e = k * k * (3 - 2 * k);
      const r = R + (1 - e) * d.scatter;
      p.copy(d.nrm).multiplyScalar(r);
      twist.setFromAxisAngle(d.nrm, (1 - e) * d.spin * 2);
      qq.copy(twist).multiply(d.quat);
      s.setScalar(tileSize * (0.35 + 0.65 * e));
      m.compose(p, qq, s);
      fills.setMatrixAt(i, m);
      d.e.matrix.copy(m); d.e.matrixAutoUpdate = false;
    }
    fills.instanceMatrix.needsUpdate = true;
    fillMat.opacity = 0.42 * close;
    edgeMat.opacity = 0.1 + 0.32 * close;
    const sy = Math.sin(t * 0.45) * R * 0.92;
    const sr = Math.sqrt(Math.max(0.01, R * R - sy * sy)) + 0.05;
    scan.position.y = sy;
    scan.scale.set(sr, sr, 1);
    scan.material.opacity = 0.4 * close;
    group.rotation.y = t * 0.05;
  }
  return { group, update, timeMats };
}
