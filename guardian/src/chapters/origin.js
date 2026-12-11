// Chapter 03 · Origin star map: Cairn (2026.04) as the bright red core, glowing filaments reaching
// the independently developed community frameworks, inside a sparse constellation.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { glowPointsMaterial, fresnelMaterial, labelSprite, obsidian, hdr, RED, WARM, rand, gauss } from '../gl.js';

const LABELS = {
  zh: { cairn: '2026.04 · 链式反应开源', eco: '社区 · 第三方独立开发' },
  en: { cairn: '2026.04 · OPEN-SOURCED', eco: 'COMMUNITY · 3RD PARTY' },
  ja: { cairn: '2026.04 · オープンソース公開', eco: 'コミュニティ · 第三者独立開発' },
};

export function createOrigin(q) {
  const group = new THREE.Group();
  const timeMats = [], lineMats = [];

  // Cairn core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), obsidian());
  const coreGlow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), new THREE.MeshBasicMaterial({ color: hdr(RED, 1.3) }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 40, 24), fresnelMaterial(RED, { power: 3.4, intensity: 0.18 }));
  const coreLight = new THREE.PointLight(RED, 6, 8, 2);
  group.add(core, coreGlow, halo, coreLight);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.006, 6, 160), new THREE.MeshBasicMaterial({ color: hdr(RED, 0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  orbit.rotation.x = 1.25;
  group.add(orbit);

  const cairnLabel = labelSprite('CAIRN', LABELS.zh.cairn, { accent: true, scale: 1.05 });
  cairnLabel.position.set(1.35, 1.25, 0);
  group.add(cairnLabel);

  // Community nodes (third-party, independently developed)
  const eco = [
    { name: 'ARTEX', pos: new THREE.Vector3(-5.6, 3.2, -2.5) },
    { name: 'VULNFLOW IOT', pos: new THREE.Vector3(4.4, 3.0, -3.2) },
    { name: 'WORKERANT', pos: new THREE.Vector3(0.8, -4.4, -1.2) },
  ];
  const labels = [cairnLabel];
  const pulses = [];
  for (const [idx, e] of eco.entries()) {
    const node = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), obsidian());
    node.position.copy(e.pos);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: hdr(WARM, 1.4) }));
    dot.position.copy(e.pos);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.635, 64), new THREE.MeshBasicMaterial({ color: hdr(WARM, 0.8), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.position.copy(e.pos);
    group.add(node, dot, ring);
    e.ring = ring; e.node = node;
    const label = labelSprite(e.name, LABELS.zh.eco, { scale: 0.82 });
    label.position.copy(e.pos).add(new THREE.Vector3(0.75, 0.55, 0));
    group.add(label);
    labels.push(label);

    // Filament: quadratic arc from Cairn to node
    const mid = e.pos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 1.2 - idx * 0.4, 1.4));
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), mid, e.pos);
    const pts = curve.getPoints(64);
    const lg = new LineGeometry();
    lg.setPositions(pts.flatMap(v => [v.x, v.y, v.z]));
    const lm = new LineMaterial({ color: hdr(RED, 0.8), linewidth: 1.4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    lineMats.push(lm);
    const line = new Line2(lg, lm);
    line.computeLineDistances();
    group.add(line);
    e.curve = curve; e.line = lm;
    pulses.push(curve);
  }

  // Sparse constellation + nearest-neighbour links
  const starN = Math.round(160 * q);
  const stars = [];
  for (let i = 0; i < starN; i++) {
    stars.push(new THREE.Vector3(gauss() * 16, gauss() * 9, gauss() * 9 - 2));
  }
  const sPos = new Float32Array(starN * 3), sCol = new Float32Array(starN * 3), sScale = new Float32Array(starN), sSeed = new Float32Array(starN);
  stars.forEach((s, i) => {
    sPos.set([s.x, s.y, s.z], i * 3);
    const c = rand() < 0.08 ? hdr(RED, 0.95) : hdr(WARM, 0.6 + rand() * 0.6);
    sCol.set([c.r, c.g, c.b], i * 3);
    sScale[i] = 0.8 + rand() * 1.6; sSeed[i] = rand();
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sg.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));
  sg.setAttribute('aScale', new THREE.BufferAttribute(sScale, 1));
  sg.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));
  const sMat = glowPointsMaterial({ size: 2.2, drift: 0.25, near: 70, far: 120 });
  const starPts = new THREE.Points(sg, sMat);
  starPts.frustumCulled = false;
  group.add(starPts);
  timeMats.push(sMat);

  const seg = [];
  stars.forEach((s, i) => {
    const near = stars.map((o, j) => [j, o.distanceToSquared(s)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 2);
    for (const [j, d2] of near) if (j > i && d2 < 30) seg.push(s.x, s.y, s.z, stars[j].x, stars[j].y, stars[j].z);
  });
  const web = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)),
    new THREE.LineBasicMaterial({ color: WARM, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  group.add(web);

  // Travelling pulses along filaments
  const per = 3, pc = pulses.length * per;
  const pPos = new Float32Array(pc * 3), pCol = new Float32Array(pc * 3), pScale = new Float32Array(pc).fill(2.2), pSeed = new Float32Array(pc);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pg.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3));
  pg.setAttribute('aScale', new THREE.BufferAttribute(pScale, 1));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
  const pMat = glowPointsMaterial({ size: 1.4, near: 70, far: 120 });
  const pulsePts = new THREE.Points(pg, pMat);
  pulsePts.frustumCulled = false;
  group.add(pulsePts);
  timeMats.push(pMat);

  const v = new THREE.Vector3(), hot = hdr(RED, 1.2);
  function update(t, act, camera) {
    core.rotation.set(t * 0.2, t * 0.3, 0);
    coreGlow.scale.setScalar(1 + Math.sin(t * 1.8) * 0.08);
    orbit.rotation.z = t * 0.25;
    group.rotation.y = Math.sin(t * 0.07) * 0.12;
    // filaments grow in with act (staggered), reaching out from Cairn
    eco.forEach((e, i) => {
      const grow = Math.min(1, Math.max(0, act * 1.6 - i * 0.18));
      e.line.opacity = 0.6 * grow;
      e.ring.lookAt(camera.position);
      e.ring.scale.setScalar(1 + Math.sin(t * 1.2 + i) * 0.06);
      e.ring.material.opacity = 0.6 * grow;
      e.node.rotation.set(t * 0.3 + i, t * 0.2, 0);
    });
    labels.forEach((l, i) => { l.material.opacity = Math.min(1, Math.max(0, act * 1.5 - (i ? 0.25 + i * 0.1 : 0))) * 0.95; });
    web.material.opacity = 0.07 * act;
    let k = 0;
    pulses.forEach((curve, i) => {
      for (let j = 0; j < per; j++, k++) {
        const f = (t * 0.22 + j / per + i * 0.17) % 1;
        curve.getPoint(f, v);
        pPos.set([v.x, v.y, v.z], k * 3);
        const a = Math.sin(Math.PI * f) * act;
        pCol.set([hot.r * a, hot.g * a, hot.b * a], k * 3);
      }
    });
    pg.attributes.position.needsUpdate = true;
    pg.attributes.aColor.needsUpdate = true;
  }
  function setLang(lang) {
    const t = LABELS[lang] || LABELS.zh;
    labels.forEach((l, i) => l.userData.setSub(i ? t.eco : t.cairn));
  }
  return { group, update, timeMats, lineMats, setLang };
}
