// Chapter 01 · Guardian core: inset obsidian icosahedron breathing around a signal-red heart,
// precision instrument rings and a slow orbit of obsidian shards.
import * as THREE from 'three';
import { obsidian, facetedShell, fresnelMaterial, hdr, RED, WARM, rand } from '../gl.js';

export function createHero(q) {
  const group = new THREE.Group();
  const spin = new THREE.Group();
  group.add(spin);

  const shell = facetedShell(new THREE.IcosahedronGeometry(2.35, 0), obsidian({ side: THREE.DoubleSide }), 0.9);
  spin.add(shell);

  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 3), new THREE.MeshBasicMaterial({ color: hdr(RED, 1.05) }));
  const heartHalo = new THREE.Mesh(new THREE.SphereGeometry(1.4, 48, 32), fresnelMaterial(RED, { power: 2.6, intensity: 0.3 }));
  const outerHalo = new THREE.Mesh(new THREE.SphereGeometry(3.1, 48, 32), fresnelMaterial(RED, { power: 5, intensity: 0.07 }));
  group.add(heart, heartHalo, outerHalo);

  const light = new THREE.PointLight(RED, 5, 7, 2);
  group.add(light);

  const lattice = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.45, 1)),
    new THREE.LineBasicMaterial({ color: WARM, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  group.add(lattice);

  // Instrument rings
  const rings = [];
  const ringDefs = [
    { r: 4.1, tilt: [1.2, 0.2, 0], color: hdr(WARM, 0.4), speed: 0.06 },
    { r: 4.8, tilt: [1.62, -0.35, 0.3], color: hdr(RED, 0.75), speed: -0.045 },
    { r: 5.6, tilt: [1.4, 0.5, -0.2], color: hdr(WARM, 0.3), speed: 0.03 },
  ];
  for (const d of ringDefs) {
    const pivot = new THREE.Group();
    pivot.rotation.set(...d.tilt);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.007, 6, 220), new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    pivot.add(ring);
    group.add(pivot);
    rings.push({ pivot, ring, speed: d.speed });
  }
  // Tick marks on the red ring (graduated like an instrument bezel)
  const tickCount = 120;
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.01, 0.01, 1), new THREE.MeshBasicMaterial({ color: hdr(WARM, 0.6), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), tickCount);
  const m = new THREE.Matrix4(), qt = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const len = i % 10 === 0 ? 0.32 : 0.12;
    p.set(Math.cos(a) * (4.8 + len / 2 + 0.06), Math.sin(a) * (4.8 + len / 2 + 0.06), 0);
    qt.setFromUnitVectors(zAxis, new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    s.set(1, 1, len);
    ticks.setMatrixAt(i, m.compose(p, qt, s));
  }
  rings[1].ring.add(ticks);

  // Orbiting obsidian shards
  const shardCount = Math.round(56 * q);
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.14, 0), obsidian({ roughness: 0.3 }), shardCount);
  const shardData = Array.from({ length: shardCount }, () => ({
    r: 6.4 + rand() * 3.2, a: rand() * Math.PI * 2, y: (rand() - 0.5) * 2.6, sp: 0.05 + rand() * 0.08, rot: rand() * 6, sc: 0.6 + rand() * 1.4,
  }));
  group.add(shards);

  const e = new THREE.Euler();
  function update(t, act) {
    spin.rotation.set(t * 0.07, t * 0.11, 0);
    shell.userData.gap.value = 0.14 + Math.sin(t * 0.8) * 0.06 + (1 - act) * 0.25;
    const pulse = 1 + Math.sin(t * 1.6) * 0.04;
    heart.scale.setScalar(pulse);
    light.intensity = 4.5 + Math.sin(t * 1.6) * 1.2;
    lattice.rotation.set(-t * 0.03, -t * 0.05, 0);
    for (const r of rings) r.ring.rotation.z = t * r.speed * 2;
    for (let i = 0; i < shardCount; i++) {
      const d = shardData[i];
      const a = d.a + t * d.sp;
      p.set(Math.cos(a) * d.r, d.y + Math.sin(t * 0.4 + d.rot) * 0.25, Math.sin(a) * d.r);
      qt.setFromEuler(e.set(t * 0.3 + d.rot, t * 0.5 + d.rot, 0));
      s.setScalar(d.sc);
      shards.setMatrixAt(i, m.compose(p, qt, s));
    }
    shards.instanceMatrix.needsUpdate = true;
  }
  return { group, update, timeMats: [] };
}
