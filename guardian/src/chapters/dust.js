// Global stardust corridor spanning every chapter: warm-white dust with sparse signal-red embers.
import * as THREE from 'three';
import { glowPointsMaterial, WARM, RED, rand } from '../gl.js';

export function createDust(q, zFrom, zTo) {
  const count = Math.round(7200 * q);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const scale = new Float32Array(count), seed = new Float32Array(count);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const z = zFrom + (zTo - zFrom) * rand();
    const a = rand() * Math.PI * 2;
    const r = 3 + Math.pow(rand(), 0.7) * 38;
    pos.set([Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.62, z], i * 3);
    const ember = rand() < 0.1;
    c.copy(ember ? RED : WARM).multiplyScalar(ember ? 0.9 : 0.55 + rand() * 0.45);
    col.set([c.r, c.g, c.b], i * 3);
    scale[i] = (ember ? 1.3 : 0.6) + Math.pow(rand(), 3) * 2.2;
    seed[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = glowPointsMaterial({ size: 1.6, drift: 1, near: 55, far: 105, opacity: 0.9 });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  return { object: points, timeMats: [mat] };
}
