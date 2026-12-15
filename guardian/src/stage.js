// Renderer, post-processing and the scroll-driven camera rig.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GradeShader, RED, clamp01 } from './gl.js';
import { createDust } from './chapters/dust.js';
import { createHero } from './chapters/hero.js';
import { createRisk } from './chapters/risk.js';
import { createOrigin } from './chapters/origin.js';
import { createGuardian } from './chapters/guardian.js';
import { createHorizon } from './chapters/horizon.js';

const GAP = 70;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Chapter anchors and camera keyframes (relative to anchor). `shift` slides the projection centre
// to the right on wide screens so the 3D subject sits beside the copy column.
const ANCHORS = [V(0, 0, 0), V(0, -4, -GAP), V(0, 0, -GAP * 2), V(0, 0, -GAP * 3), V(0, -6, -GAP * 4)];
const KEYS = [
  { pos: V(0, 0.9, 17), look: V(0, 0.2, 0), shift: 0.3 },
  { pos: V(7.5, 11, 14), look: V(0, -1.2, 0), shift: 0.1 },
  { pos: V(-1, 0.6, 17), look: V(0, -0.2, -1), shift: 0.28 },
  { pos: V(1.5, 3.4, 30), look: V(0, 0, 0), shift: 0.26 },
  { pos: V(0, 2.4, 14), look: V(0, 1.0, -30), shift: 0 },
];

export function canUseWebGL() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (_) { return false; }
}

export function createStage(canvas, { quality = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setClearColor(0x020204, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x020204, 34, 96);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xfff1e6, 0.9); key.position.set(-6, 9, 8);
  const rim = new THREE.DirectionalLight(RED, 0.85); rim.position.set(8, -2, -10);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.04));

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 260);

  const dust = createDust(quality, 30, -GAP * 4 - 60);
  scene.add(dust.object);
  const chapters = [createHero(quality), createRisk(quality), createOrigin(quality), createGuardian(quality), createHorizon(quality)];
  chapters.forEach((c, i) => { c.group.position.copy(ANCHORS[i]); scene.add(c.group); });
  const timeMats = [...dust.timeMats, ...chapters.flatMap(c => c.timeMats)];
  const lineMats = chapters.flatMap(c => c.lineMats || []);

  // Post: scene → half-res bloom → grade → ACES output
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.36, 0.62);
  const bloomSetSize = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => bloomSetSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  // State
  let W = 1, H = 1, wide = true, target = 0, prog = 0, time = 14, raf = 0, last = 0;
  let paused = false, hidden = document.hidden, onDemand = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  let shift = 0;

  function resize() {
    W = innerWidth; H = innerHeight; wide = W >= 900;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    camera.aspect = W / H;
    camera.fov = W / H < 0.8 ? 50 : 36;
    camera.updateProjectionMatrix();
    for (const m of timeMats) if (m.uniforms.uPixelRatio) m.uniforms.uPixelRatio.value = dpr;
    for (const m of lineMats) m.resolution.set(W * dpr, H * dpr);
    requestRender();
  }

  function rigAt(p, outPos, outLook) {
    const i = Math.min(3, Math.floor(p)), f = clamp01(p - i);
    const e = f * f * (3 - 2 * f);
    const a = KEYS[i], b = KEYS[Math.min(4, i + 1)];
    const mobileBack = wide ? 1 : 1.3;
    tmpA.copy(a.pos).multiplyScalar(mobileBack).add(ANCHORS[i]);
    tmpB.copy(b.pos).multiplyScalar(mobileBack).add(ANCHORS[Math.min(4, i + 1)]);
    outPos.lerpVectors(tmpA, tmpB, e);
    outPos.y += Math.sin(Math.PI * e) * 4.5; // arc over the subject during the flight
    tmpA.copy(a.look).add(ANCHORS[i]);
    tmpB.copy(b.look).add(ANCHORS[Math.min(4, i + 1)]);
    outLook.lerpVectors(tmpA, tmpB, e);
    return wide ? a.shift + (b.shift - a.shift) * e : 0;
  }

  function step(dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    prog += (target - prog) * k;
    if (Math.abs(target - prog) < 1e-4) prog = target;
    const mk = snap ? 1 : 1 - Math.exp(-dt * 2.4);
    mouse.sx += (mouse.x - mouse.sx) * mk; mouse.sy += (mouse.y - mouse.sy) * mk;

    const s = rigAt(prog, camPos, camLook);
    shift += (s - shift) * (snap ? 1 : k);
    camera.position.copy(camPos);
    camera.position.x += mouse.sx * 0.7;
    camera.position.y += -mouse.sy * 0.4;
    camera.lookAt(camLook);
    camera.setViewOffset(W, H, -shift * W * 0.5, 0, W, H);

    for (let i = 0; i < chapters.length; i++) {
      const d = Math.abs(prog - i);
      const vis = d < 1.25;
      chapters[i].group.visible = vis;
      if (vis) chapters[i].update(time, clamp01(1.15 - d * 1.15), camera);
    }
    for (const m of timeMats) m.uniforms.uTime.value = time;
    grade.uniforms.uTime.value = time;
    bloom.strength = 0.38 - clamp01(prog - 3) * 0.08;
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    last = now;
    const snap = paused;
    if (!paused) time += dt;
    step(dt, snap);
    composer.render();
    if (!paused && !hidden) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  function requestRender() {
    if (paused && !hidden && !onDemand) onDemand = requestAnimationFrame(now => { onDemand = 0; frame(now); });
  }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!paused) start(); else requestRender();
  });

  resize();
  return {
    setProgress(p, jump) { target = p; if (jump) prog = p; requestRender(); },
    setLang(lang) { chapters.forEach(c => c.setLang && c.setLang(lang)); requestRender(); },
    setPaused(v) {
      paused = v;
      if (v) { cancelAnimationFrame(raf); raf = 0; mouse.x = mouse.y = 0; requestRender(); } else start();
    },
    start,
  };
}
