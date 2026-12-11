// GLSL for the guardian stage. All colors are linear; additive blending throughout.
import * as THREE from 'three';

export const RED = new THREE.Color(0xff3a3f);
export const RED_DEEP = new THREE.Color(0xd61534);
export const WARM = new THREE.Color(0xf3f1ef);

/* ---- Glow points (stardust / packets / swarm-like points) ---- */
const glowVert = /* glsl */`
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uDrift;
uniform float uNear;
uniform float uFar;
attribute float aScale;
attribute float aSeed;
attribute vec3 aColor;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = position;
  float t = uTime * 0.06 + aSeed * 6.2831;
  p.x += sin(t + p.z * 0.05) * 0.6 * uDrift;
  p.y += cos(t * 1.3 + p.x * 0.07) * 0.45 * uDrift;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  float tw = mix(1.0, 0.55 + 0.45 * sin(uTime * (0.7 + aSeed * 1.9) + aSeed * 40.0), uDrift);
  gl_PointSize = min(uSize * aScale * uPixelRatio * (24.0 / max(d, 0.1)), 64.0 * uPixelRatio);
  vAlpha = tw * smoothstep(0.4, 3.0, d) * (1.0 - smoothstep(uNear, uFar, d));
  vColor = aColor;
}`;
const glowFrag = /* glsl */`
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float core = smoothstep(0.5, 0.0, r);
  float a = (core * 0.28 + pow(core, 4.0) * 1.1) * vAlpha * uOpacity;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vColor, a);
}`;

export function glowPointsMaterial({ size = 1, drift = 0, near = 60, far = 110, opacity = 1 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uPixelRatio: { value: 1 }, uSize: { value: size },
      uDrift: { value: drift }, uNear: { value: near }, uFar: { value: far }, uOpacity: { value: opacity },
    },
    vertexShader: glowVert, fragmentShader: glowFrag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

/* ---- Fresnel halo ---- */
export function fresnelMaterial(color, { power = 2.4, intensity = 1.4, side = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: color.clone() }, uPower: { value: power }, uIntensity: { value: intensity } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uPower; uniform float uIntensity;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
        gl_FragColor = vec4(uColor * uIntensity, f);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side,
  });
}

/* ---- Alert ripple floor: faint lattice + three incident epicentres ---- */
export function rippleFloorMaterial(centers) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uAct: { value: 0 },
      uC: { value: centers.map(c => new THREE.Vector2(c.x, c.y)) },
      uRed: { value: RED.clone() }, uWarm: { value: WARM.clone() },
    },
    vertexShader: /* glsl */`
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uAct; uniform vec2 uC[3]; uniform vec3 uRed; uniform vec3 uWarm;
      varying vec2 vP;
      float ring(vec2 p, vec2 c, float ph) {
        float f = fract(uTime / 5.0 + ph);
        float d = length(p - c);
        float r = f * 12.0;
        return max(0.0, 1.0 - abs(d - r) / 0.55) * (1.0 - f) * smoothstep(0.0, 0.08, f);
      }
      void main() {
        vec2 g = vP / 1.55 - 0.5;
        vec2 w = abs(fract(g) - 0.5) / fwidth(g);
        float line = 1.0 - min(min(w.x, w.y), 1.0);
        float fade = 1.0 - smoothstep(6.0, 15.0, length(vP));
        float rip = ring(vP, uC[0], 0.0) + ring(vP, uC[1], 0.333) + ring(vP, uC[2], 0.666);
        vec3 col = uWarm * line * 0.07 + uRed * rip * (0.16 + line * 0.6);
        float a = fade * uAct;
        gl_FragColor = vec4(col * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}
/* CPU twin of the ring() above, used to light node caps in sync. */
export function rippleAt(x, z, centers, time) {
  let v = 0;
  for (let k = 0; k < centers.length; k++) {
    const f = ((time / 5 + k / 3) % 1 + 1) % 1;
    const d = Math.hypot(x - centers[k].x, z - centers[k].y);
    v += Math.max(0, 1 - Math.abs(d - f * 12) / 0.55) * (1 - f) * Math.min(1, f / 0.08);
  }
  return v;
}

/* ---- Agent swarm: orbits evaluated on the GPU, with short comet trails ---- */
export function swarmMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uOrder: { value: 0 }, uRed: { value: RED.clone() }, uWarm: { value: WARM.clone() } },
    vertexShader: /* glsl */`
      uniform float uTime; uniform float uPixelRatio; uniform float uOrder;
      attribute vec4 aOrbit;   // radius, inclination, node, speed
      attribute vec3 aJitter;
      attribute float aPhase;
      attribute float aTrail;  // 0 head .. 1 tail
      attribute float aHot;
      varying float vA; varying float vHot;
      mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
      mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
      void main() {
        float a = aPhase + uTime * aOrbit.w - aTrail * 0.32 * sign(aOrbit.w);
        vec3 p = vec3(cos(a) * aOrbit.x, 0.0, sin(a) * aOrbit.x);
        p = rotY(aOrbit.z) * rotX(aOrbit.y) * p;
        p += aJitter * (1.0 - uOrder) * (3.0 + 2.0 * sin(uTime * 0.7 + aPhase));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = mix(1.0, 0.25, aTrail) * (1.0 + aHot * 0.6);
        gl_PointSize = min(26.0 * s * uPixelRatio / max(-mv.z, 0.1) * 2.2, 40.0 * uPixelRatio);
        vA = (1.0 - aTrail) * (0.35 + 0.65 * uOrder);
        vHot = aHot;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uRed; uniform vec3 uWarm;
      varying float vA; varying float vHot;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float c = smoothstep(0.5, 0.0, r);
        float a = (c * 0.3 + pow(c, 4.0)) * vA;
        if (a < 0.003) discard;
        gl_FragColor = vec4(mix(uWarm * 0.85, uRed * 0.95, vHot), a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

/* ---- Horizon afterglow band ---- */
export function afterglowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uAct: { value: 0 }, uTime: { value: 0 }, uRed: { value: RED_DEEP.clone() } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uAct; uniform float uTime; uniform vec3 uRed; varying vec2 vUv;
      void main() {
        float y = vUv.y - 0.46;
        float band = exp(-abs(y) * 9.0) * 0.5 + exp(-abs(y) * 38.0) * 0.6;
        float x = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 1.6);
        float breathe = 0.9 + 0.1 * sin(uTime * 0.35);
        gl_FragColor = vec4(uRed * band * x * uAct * 0.22 * breathe, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

/* ---- Final grade: vignette + fine grain (pre tone-mapping, linear) ---- */
export const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVignette: { value: 0.9 }, uGrain: { value: 0.035 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uVignette; uniform float uGrain; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5;
      float v = smoothstep(0.95, 0.2, length(q * vec2(1.05, 1.25)));
      c.rgb *= mix(1.0, v, uVignette);
      float n = hash(vUv * 1024.0 + fract(uTime * 7.0)) - 0.5;
      c.rgb += n * uGrain * (0.25 + c.rgb);
      gl_FragColor = vec4(max(c.rgb, 0.0), c.a);
    }`,
};

/* ---- Obsidian ---- */
export function obsidian(opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x060608, metalness: 0.82, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08,
    envMapIntensity: 1, flatShading: true, ...opts,
  });
}

/* Faceted shell: each face is inset and can breathe outward along its normal (uGap). */
export function facetedShell(baseGeo, material, inset = 0.9) {
  const g = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo;
  g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    const c = n.clone().multiplyScalar(v.dot(n));
    v.sub(c).multiplyScalar(inset).add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('aFaceN', nor.clone());
  const gap = { value: 0.15 };
  material.onBeforeCompile = shader => {
    shader.uniforms.uGap = gap;
    shader.vertexShader = 'attribute vec3 aFaceN;\nuniform float uGap;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aFaceN * uGap;');
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.userData.gap = gap;
  return mesh;
}

export function hdr(color, k) { return color.clone().multiplyScalar(k); }

/* Canvas label sprite (latin title + sub-line). `sprite.userData.setSub(text)` redraws in place
   so the 3D annotations follow the page language without rebuilding the scene. */
export function labelSprite(title, sub, { accent = false, scale = 1 } = {}) {
  const W = 1024, H = 192;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const latin = "'CR Header Jost', system-ui, sans-serif";
  const cjk = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  const jp = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", "Noto Sans JP", sans-serif';
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  function draw(subText) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = accent ? '#ff3a3f' : '#f3f1ef';
    ctx.beginPath(); ctx.arc(14, 62, 7, 0, Math.PI * 2); ctx.fill();
    ctx.font = `500 64px ${latin}`;
    ctx.fillStyle = '#f3f1ef';
    ctx.textBaseline = 'middle';
    ctx.fillText(title.split('').join(String.fromCharCode(8202)), 40, 64);
    if (subText) {
      const cjkText = /[\u3040-\u30ff\u3400-\u9fff]/.test(subText);
      const face = (document.documentElement.lang || '').toLowerCase().startsWith('ja') ? jp : cjk;
      ctx.font = cjkText ? `400 34px ${face}` : `500 30px ${latin}`;
      ctx.fillStyle = accent ? 'rgba(255,90,94,.92)' : 'rgba(243,241,239,.6)';
      ctx.fillText(cjkText ? subText : subText.split('').join(String.fromCharCode(8202)), 42, 140);
    }
    tex.needsUpdate = true;
  }
  draw(sub);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: 0 });
  const s = new THREE.Sprite(mat);
  s.center.set(0, 0.5);
  s.scale.set(4.2 * scale, 4.2 * scale * H / W, 1);
  s.renderOrder = 10;
  s.userData.setSub = draw;
  return s;
}

// mulberry32: deterministic so ?still frames are reproducible.
export const rand = (() => {
  let a = 0x2026;
  return () => {
    a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
})();
export const gauss = () => (rand() + rand() + rand() + rand() - 2) / 2;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp01 = x => Math.min(1, Math.max(0, x));
