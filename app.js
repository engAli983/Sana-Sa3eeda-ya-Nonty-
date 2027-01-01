import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ==========================================
// 1. PROCEDURAL ROMANTIC AMBIENT AUDIO ENGINE
// ==========================================
class RomanticSoundscape {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.harpTimer = null;
    // Lush Fmaj9 / Dm9 pentatonic frequencies
    this.notes = [293.66, 349.23, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);
  }

  start() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.isPlaying) return;
    this.isPlaying = true;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0.0001 : 0.35, now, 1.8);

    // Warm ambient drone pad (F3 + C4 + A4)
    this.createPadVoice(174.61, 0.08);
    this.createPadVoice(261.63, 0.05);
    this.createPadVoice(440.0, 0.03);

    // Gentle randomized harp plucks
    const schedulePluck = () => {
      if (!this.isPlaying) return;
      if (!this.isMuted) {
        const freq = this.notes[Math.floor(Math.random() * this.notes.length)];
        this.playChime(freq, 0.055, 2.8);
      }
      this.harpTimer = setTimeout(schedulePluck, 1100 + Math.random() * 1800);
    };
    schedulePluck();
  }

  createPadVoice(freq, volume) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;

    filter.type = 'lowpass';
    filter.frequency.value = 600;

    gain.gain.value = volume;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
  }

  playChime(freq = 587.33, vol = 0.08, duration = 2.0) {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0.0001 : 0.35, now, 0.25);
    }
    return this.isMuted;
  }
}

const soundscape = new RomanticSoundscape();

// ==========================================
// 2. THREE.JS SCENE & POST-PROCESSING SETUP
// ==========================================
const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x090206, 0.018);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);

function updateCameraFraming() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  if (aspect < 0.85) {
    // Portrait mobile: pull back and shift sculpture upward above the bottom card
    camera.position.set(0, -2.6, 36);
  } else {
    camera.position.set(0, 0.5, 28);
  }
}
updateCameraFraming();

// Bloom Post-Processing
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.85, // strength
  0.55, // radius
  0.22  // threshold
);
composer.addPass(bloomPass);

// Lighting for 3D crystal shards & orbital rings
const ambientLight = new THREE.AmbientLight(0xffb3c6, 0.8);
scene.add(ambientLight);

const pointLight1 = new THREE.PointLight(0xe11d48, 45, 60);
pointLight1.position.set(8, 8, 12);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(0xf5d08a, 38, 60);
pointLight2.position.set(-10, -6, 10);
scene.add(pointLight2);

// ==========================================
// 3. PARTICLE SHAPE GENERATORS (16,000 POINTS)
// ==========================================
const PARTICLE_COUNT = 16000;

function generateHeartPositions(count) {
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    // Volumetric distribution: denser near shell, soft fill inside
    const r = Math.pow(Math.random(), 0.35);
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);

    // 3D thickness tapers at edges
    const thickness = (1 - Math.abs(Math.sin(t)) * 0.25) * 4.2;
    const z = (Math.random() - 0.5) * 2 * thickness * Math.sqrt(1 - r * 0.4);

    const scale = 0.48 * r;
    arr[i * 3] = x * scale;
    arr[i * 3 + 1] = (y + 1.8) * scale;
    arr[i * 3 + 2] = z * (0.65 + 0.35 * r);
  }
  return arr;
}

function generateCelestialCrownHeart(count) {
  // A luminous crescent halo + orbiting heart core
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const idx = i * 3;
    if (i < count * 0.55) {
      // Inner compact heart
      const t = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.4) * 0.3;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);
      arr[idx] = x * r;
      arr[idx + 1] = (y + 1.5) * r;
      arr[idx + 2] = (Math.random() - 0.5) * 2.4;
    } else if (i < count * 0.85) {
      // Tilted celestial golden ring
      const angle = Math.random() * Math.PI * 2;
      const rad = 8.8 + (Math.random() - 0.5) * 1.1;
      const rx = Math.cos(angle) * rad;
      const ry = Math.sin(angle) * rad * 0.32;
      const rz = Math.sin(angle) * rad * 0.92;
      arr[idx] = rx;
      arr[idx + 1] = ry + (Math.random() - 0.5) * 0.5;
      arr[idx + 2] = rz;
    } else {
      // Crescent moon arc above
      const a = -0.35 * Math.PI + Math.random() * Math.PI * 1.15;
      const rad = 11.2 + (Math.random() - 0.5) * 0.8;
      arr[idx] = Math.cos(a) * rad * 0.9 + 1.2;
      arr[idx + 1] = Math.sin(a) * rad * 0.75 + 2.0;
      arr[idx + 2] = (Math.random() - 0.5) * 1.6 - 2.0;
    }
  }
  return arr;
}

function generateRoseVortex(count) {
  // Soft atmospheric spiral galaxy for Chapter 2 (behind love cards)
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const arm = i % 3;
    const dist = Math.pow(Math.random(), 0.7) * 18;
    const angle = dist * 0.55 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.6;
    arr[i * 3] = Math.cos(angle) * dist;
    arr[i * 3 + 1] = Math.sin(angle) * dist * 0.55 + (Math.random() - 0.5) * 1.8;
    arr[i * 3 + 2] = (Math.random() - 0.5) * 6.0 - 4.0;
  }
  return arr;
}

function generateInfinityTwinHearts(count) {
  // Lemniscate of Bernoulli (Infinity) intertwined with twin hearts
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const idx = i * 3;
    if (i < count * 0.6) {
      const t = Math.random() * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const scale = 10.5;
      const spread = (Math.random() - 0.5) * 1.25;
      arr[idx] = (scale * Math.cos(t)) / denom + spread * 0.5;
      arr[idx + 1] = (scale * Math.sin(t) * Math.cos(t)) / denom + spread * 0.5;
      arr[idx + 2] = Math.sin(t * 2) * 2.2 + (Math.random() - 0.5) * 1.1;
    } else {
      // Twin small hearts at the two loops of infinity
      const side = i % 2 === 0 ? -4.8 : 4.8;
      const t = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.4) * 0.16;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);
      arr[idx] = side + x * r;
      arr[idx + 1] = y * r;
      arr[idx + 2] = (Math.random() - 0.5) * 1.5;
    }
  }
  return arr;
}

const shapes = [
  generateHeartPositions(PARTICLE_COUNT),
  generateCelestialCrownHeart(PARTICLE_COUNT),
  generateRoseVortex(PARTICLE_COUNT),
  generateInfinityTwinHearts(PARTICLE_COUNT),
];

// ==========================================
// 4. CUSTOM GLSL SHADER PARTICLE SYSTEM
// ==========================================
const particleGeo = new THREE.BufferGeometry();
const currentPositions = new Float32Array(PARTICLE_COUNT * 3);
const targetPositions = new Float32Array(shapes[0]);
const randomPositions = new Float32Array(PARTICLE_COUNT * 3);
const colors = new Float32Array(PARTICLE_COUNT * 3);
const sizes = new Float32Array(PARTICLE_COUNT);
const seeds = new Float32Array(PARTICLE_COUNT);

const palette = [
  new THREE.Color('#e11d48'), // Ruby Crimson
  new THREE.Color('#fb7185'), // Rose Pink
  new THREE.Color('#f4b8c1'), // Rose Gold
  new THREE.Color('#f5d08a'), // Champagne Gold
  new THREE.Color('#9f1239'), // Deep Velvet
];

for (let i = 0; i < PARTICLE_COUNT; i++) {
  const i3 = i * 3;
  // Scattered cosmic stardust positions
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const rad = 12 + Math.random() * 28;

  const rx = rad * Math.sin(phi) * Math.cos(theta);
  const ry = rad * Math.sin(phi) * Math.sin(theta);
  const rz = rad * Math.cos(phi);

  randomPositions[i3] = rx;
  randomPositions[i3 + 1] = ry;
  randomPositions[i3 + 2] = rz;

  currentPositions[i3] = shapes[0][i3];
  currentPositions[i3 + 1] = shapes[0][i3 + 1];
  currentPositions[i3 + 2] = shapes[0][i3 + 2];

  const c = palette[Math.floor(Math.random() * palette.length)];
  colors[i3] = c.r;
  colors[i3 + 1] = c.g;
  colors[i3 + 2] = c.b;

  sizes[i] = 0.7 + Math.random() * 2.1;
  seeds[i] = Math.random() * Math.PI * 2;
}

particleGeo.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
particleGeo.setAttribute('aTarget', new THREE.BufferAttribute(targetPositions, 3));
particleGeo.setAttribute('aRandom', new THREE.BufferAttribute(randomPositions, 3));
particleGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

const uniforms = {
  uTime: { value: 0 },
  uAssemble: { value: 0 }, // 0 = scattered stardust, 1 = formed shape
  uMorph: { value: 1 },
  uBeat: { value: 0 },
  uMouse: { value: new THREE.Vector3(999, 999, 0) },
  uShockTime: { value: -10 },
  uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
};

const particleMaterial = new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec3 aTarget;
    attribute vec3 aRandom;
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aSeed;

    uniform float uTime;
    uniform float uAssemble;
    uniform float uMorph;
    uniform float uBeat;
    uniform vec3 uMouse;
    uniform float uShockTime;
    uniform float uPixelRatio;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vColor = aColor;

      // Smooth morph between previous position and new target
      vec3 formedPos = mix(position, aTarget, uMorph);

      // Swirl vortex effect during assembly from scattered shards
      float swirlAngle = (1.0 - uAssemble) * 4.5 + aSeed * 0.4;
      float s = sin(swirlAngle);
      float c = cos(swirlAngle);
      vec3 swirledRandom = vec3(
        aRandom.x * c - aRandom.z * s,
        aRandom.y + sin(uTime * 0.7 + aSeed) * 1.2,
        aRandom.x * s + aRandom.z * c
      );

      vec3 pos = mix(swirledRandom, formedPos, smoothstep(0.0, 1.0, uAssemble));

      // Subtle living float
      pos.x += sin(uTime * 1.1 + aSeed) * 0.08;
      pos.y += cos(uTime * 0.9 + aSeed * 1.3) * 0.08;

      // Heartbeat pulse
      pos *= (1.0 + uBeat * 0.065 * uAssemble);

      // Click shockwave ripple
      float shockAge = uTime - uShockTime;
      if (shockAge > 0.0 && shockAge < 2.2) {
        float distFromCenter = length(pos.xy);
        float wave = exp(-pow(distFromCenter - shockAge * 10.0, 2.0) * 0.35);
        pos += normalize(pos + vec3(0.001)) * wave * 1.25 * (1.0 - shockAge / 2.2);
      }

      // Interactive cursor magnetic glow/repulsion
      float dMouse = distance(pos.xy, uMouse.xy);
      if (dMouse < 3.5) {
        vec2 push = normalize(pos.xy - uMouse.xy + vec2(0.0001));
        pos.xy += push * (3.5 - dMouse) * 0.25;
        pos.z += (3.5 - dMouse) * 0.35;
      }

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mvPosition;

      float twinkle = 0.75 + 0.25 * sin(uTime * 2.5 + aSeed * 5.0);
      gl_PointSize = aSize * twinkle * uPixelRatio * (145.0 / -mvPosition.z);
      vAlpha = 0.65 + 0.35 * twinkle;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;

      // Soft luminous core + halo
      float strength = pow(1.0 - d * 2.0, 2.2);
      vec3 finalColor = mix(vColor, vec3(1.0, 0.96, 0.92), strength * 0.55);

      gl_FragColor = vec4(finalColor, strength * vAlpha);
    }
  `,
});

const heartPoints = new THREE.Points(particleGeo, particleMaterial);
scene.add(heartPoints);

// ==========================================
// 5. AMBIENT STARS, FLOATING CRYSTALS & RINGS
// ==========================================
// Deep Space Stars
const starCount = 2200;
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPos[i * 3] = (Math.random() - 0.5) * 140;
  starPos[i * 3 + 1] = (Math.random() - 0.5) * 100;
  starPos[i * 3 + 2] = -15 - Math.random() * 90;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xffe4e6,
  size: 0.16,
  transparent: true,
  opacity: 0.75,
});
const starField = new THREE.Points(starGeo, starMat);
scene.add(starField);

// Floating 3D Rose-Gold & Ruby Crystal Shards
const shardGroup = new THREE.Group();
const shardGeo = new THREE.OctahedronGeometry(0.18, 0);
const shardMatGold = new THREE.MeshStandardMaterial({
  color: 0xf5d08a,
  metalness: 0.85,
  roughness: 0.15,
  emissive: 0x5c3a0a,
  emissiveIntensity: 0.4,
});
const shardMatRuby = new THREE.MeshStandardMaterial({
  color: 0xe11d48,
  metalness: 0.7,
  roughness: 0.2,
  emissive: 0x4c0519,
  emissiveIntensity: 0.5,
});

const shards = [];
for (let i = 0; i < 90; i++) {
  const mesh = new THREE.Mesh(shardGeo, i % 2 === 0 ? shardMatGold : shardMatRuby);
  const angle = Math.random() * Math.PI * 2;
  const radius = 7 + Math.random() * 14;
  mesh.position.set(
    Math.cos(angle) * radius,
    (Math.random() - 0.5) * 16,
    Math.sin(angle) * radius * 0.7 - 2
  );
  const s = 0.4 + Math.random() * 1.1;
  mesh.scale.set(s, s * 1.4, s);
  mesh.userData = {
    speed: 0.2 + Math.random() * 0.5,
    offset: Math.random() * Math.PI * 2,
  };
  shardGroup.add(mesh);
  shards.push(mesh);
}
scene.add(shardGroup);

// Luxury Orbital Rings (Visible especially in Chapter 1 & 3)
const ringGroup = new THREE.Group();
const ringMat = new THREE.MeshStandardMaterial({
  color: 0xf5d08a,
  metalness: 0.92,
  roughness: 0.12,
  emissive: 0x3b1f04,
  emissiveIntensity: 0.35,
  transparent: true,
  opacity: 0.0,
});
const ring1 = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.045, 16, 140), ringMat);
ring1.rotation.x = Math.PI * 0.38;
ring1.rotation.y = Math.PI * 0.15;

const ring2 = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.03, 16, 140), ringMat);
ring2.rotation.x = -Math.PI * 0.32;
ring2.rotation.y = -Math.PI * 0.22;

ringGroup.add(ring1, ring2);
scene.add(ringGroup);

// ==========================================
// 6. CELEBRATION LIGHT BURSTS (FINALE)
// ==========================================
const bursts = [];
function spawnLightBurst() {
  const burstCount = 240;
  const bGeo = new THREE.BufferGeometry();
  const bPos = new Float32Array(burstCount * 3);
  const bVel = [];
  const origin = new THREE.Vector3(
    (Math.random() - 0.5) * 12,
    (Math.random() - 0.5) * 6,
    (Math.random() - 0.5) * 4
  );

  for (let i = 0; i < burstCount; i++) {
    bPos[i * 3] = origin.x;
    bPos[i * 3 + 1] = origin.y;
    bPos[i * 3 + 2] = origin.z;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 0.08 + Math.random() * 0.22;
    bVel.push(
      new THREE.Vector3(
        speed * Math.sin(phi) * Math.cos(theta),
        speed * Math.sin(phi) * Math.sin(theta),
        speed * Math.cos(phi)
      )
    );
  }

  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bMat = new THREE.PointsMaterial({
    color: Math.random() > 0.45 ? 0xf5d08a : 0xff4d6d,
    size: 0.22,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(bGeo, bMat);
  scene.add(points);
  bursts.push({ points, vel: bVel, life: 1.0 });
}

// ==========================================
// 7. STATE, MORPHING & INTERACTION
// ==========================================
let currentChapter = 0;
let targetAssemble = 0; // Starts scattered until user enters!
let targetMorph = 1;
let isMorphing = false;
let morphProgress = 1;
let ringTargetOpacity = 0;

let targetRotX = 0;
let targetRotY = 0;
let isDragging = false;
let prevPointer = { x: 0, y: 0 };

function switchChapter(index) {
  if (index < 0 || index >= shapes.length) return;
  currentChapter = index;

  // Update UI nav & panels
  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.chapter) === index);
  });
  document.querySelectorAll('.chapter-panel').forEach((panel) => {
    panel.classList.toggle('active', Number(panel.dataset.chapter) === index);
  });

  // Snapshot current morphed positions into `position` attribute
  const posAttr = particleGeo.getAttribute('position');
  const tgtAttr = particleGeo.getAttribute('aTarget');
  const newShape = shapes[index];

  for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
    posAttr.array[i] = THREE.MathUtils.lerp(posAttr.array[i], tgtAttr.array[i], morphProgress);
    tgtAttr.array[i] = newShape[i];
  }
  posAttr.needsUpdate = true;
  tgtAttr.needsUpdate = true;

  morphProgress = 0;
  uniforms.uMorph.value = 0;
  isMorphing = true;

  ringTargetOpacity = index === 1 || index === 3 ? 0.55 : 0.0;
  soundscape.playChime(523.25 + index * 65, 0.07, 1.8);
  revealCardAfterDelay(2200);
}

// Pointer / Mouse / Touch Interaction
const cursorGlow = document.getElementById('cursor-glow');
window.addEventListener('pointermove', (e) => {
  if (cursorGlow) {
    cursorGlow.style.left = `${e.clientX}px`;
    cursorGlow.style.top = `${e.clientY}px`;
  }

  const nx = (e.clientX / window.innerWidth) * 2 - 1;
  const ny = -(e.clientY / window.innerHeight) * 2 + 1;

  // Map screen coords roughly to 3D plane at z=0
  uniforms.uMouse.value.set(nx * 14, ny * 9, 0);

  if (isDragging) {
    const dx = e.clientX - prevPointer.x;
    const dy = e.clientY - prevPointer.y;
    targetRotY += dx * 0.006;
    targetRotX += dy * 0.004;
    prevPointer = { x: e.clientX, y: e.clientY };
  } else {
    targetRotY = nx * 0.28;
    targetRotX = -ny * 0.16;
  }
});

canvas.addEventListener('pointerdown', (e) => {
  isDragging = true;
  prevPointer = { x: e.clientX, y: e.clientY };
  uniforms.uShockTime.value = uniforms.uTime.value;
  soundscape.playChime(659.25, 0.04, 1.2);
});

window.addEventListener('pointerup', () => {
  isDragging = false;
});

// ==========================================
// 8. UI EVENT LISTENERS
// ==========================================
const introOverlay = document.getElementById('intro-overlay');
const topBar = document.getElementById('top-bar');
const uiLayer = document.getElementById('ui-layer');
const enterBtn = document.getElementById('enter-btn');
const toggleUiBtn = document.getElementById('toggle-ui-btn');

let uiRevealTimer = null;
function revealCardAfterDelay(delayMs = 2600) {
  if (uiRevealTimer) clearTimeout(uiRevealTimer);
  uiLayer.classList.add('cinema-mode');
  toggleUiBtn.classList.add('is-active');
  uiRevealTimer = setTimeout(() => {
    uiLayer.classList.remove('cinema-mode');
    toggleUiBtn.classList.remove('is-active');
  }, delayMs);
}

toggleUiBtn.addEventListener('click', () => {
  if (uiRevealTimer) clearTimeout(uiRevealTimer);
  const hiddenNow = uiLayer.classList.toggle('cinema-mode');
  toggleUiBtn.classList.toggle('is-active', hiddenNow);
});

enterBtn.addEventListener('click', () => {
  introOverlay.classList.add('fade-out');
  topBar.classList.remove('hidden');
  uiLayer.classList.remove('hidden');

  soundscape.start();
  soundscape.playChime(587.33, 0.09, 2.5);

  // Trigger dramatic particle heart assembly from scattered cosmic shards,
  // and wait 2.8s before showing the text card so the 3D animation shines!
  targetAssemble = 1;
  revealCardAfterDelay(2800);
});

document.getElementById('scatter-reassemble-btn').addEventListener('click', () => {
  targetAssemble = 0;
  soundscape.playChime(440, 0.07, 1.4);
  revealCardAfterDelay(3200);
  setTimeout(() => {
    targetAssemble = 1;
    soundscape.playChime(659.25, 0.08, 2.2);
  }, 1150);
});

document.querySelectorAll('.nav-pill').forEach((pill) => {
  pill.addEventListener('click', () => switchChapter(Number(pill.dataset.chapter)));
});

document.querySelectorAll('.next-chapter-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchChapter(Number(btn.dataset.next)));
});

document.getElementById('replay-btn').addEventListener('click', () => {
  switchChapter(0);
  targetAssemble = 0;
  setTimeout(() => {
    targetAssemble = 1;
  }, 700);
});

document.getElementById('celebrate-light-btn').addEventListener('click', () => {
  for (let i = 0; i < 6; i++) {
    setTimeout(() => {
      spawnLightBurst();
      soundscape.playChime(523.25 + i * 75, 0.06, 1.6);
    }, i * 220);
  }
});

// Audio Mute Toggle
const audioToggle = document.getElementById('audio-toggle');
const iconOn = document.getElementById('icon-sound-on');
const iconOff = document.getElementById('icon-sound-off');
audioToggle.addEventListener('click', () => {
  const muted = soundscape.toggleMute();
  iconOn.classList.toggle('hidden', muted);
  iconOff.classList.toggle('hidden', !muted);
});

// Secret Letter Modal
const letterModal = document.getElementById('letter-modal');
document.getElementById('open-secret-letter').addEventListener('click', () => {
  letterModal.classList.remove('hidden');
  soundscape.playChime(783.99, 0.07, 2.2);
});
document.getElementById('close-modal').addEventListener('click', () => {
  letterModal.classList.add('hidden');
});
letterModal.addEventListener('click', (e) => {
  if (e.target === letterModal) letterModal.classList.add('hidden');
});

// ==========================================
// 9. ANIMATION LOOP & RESIZE
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  uniforms.uTime.value = elapsed;

  // Smooth assembly interpolation
  uniforms.uAssemble.value = THREE.MathUtils.lerp(
    uniforms.uAssemble.value,
    targetAssemble,
    0.032
  );

  // Smooth morphing between chapters
  if (isMorphing) {
    morphProgress = Math.min(1, morphProgress + 0.024);
    // Ease out cubic
    uniforms.uMorph.value = 1 - Math.pow(1 - morphProgress, 3);
    if (morphProgress >= 1) isMorphing = false;
  }

  // Natural double-lub-dub heartbeat pulse
  const beatCycle = elapsed * 2.1;
  const lub = Math.pow(Math.max(0, Math.sin(beatCycle)), 14);
  const dub = Math.pow(Math.max(0, Math.sin(beatCycle - 0.55)), 18) * 0.65;
  uniforms.uBeat.value = lub + dub;

  // Smoothly rotate main 3D particle sculpture
  heartPoints.rotation.y = THREE.MathUtils.lerp(
    heartPoints.rotation.y,
    targetRotY + Math.sin(elapsed * 0.25) * 0.14,
    0.05
  );
  heartPoints.rotation.x = THREE.MathUtils.lerp(heartPoints.rotation.x, targetRotX, 0.05);

  // Floating crystal shards
  shardGroup.rotation.y = elapsed * 0.05;
  shards.forEach((shard) => {
    shard.rotation.x += 0.008 * shard.userData.speed;
    shard.rotation.y += 0.012 * shard.userData.speed;
    shard.position.y += Math.sin(elapsed * shard.userData.speed + shard.userData.offset) * 0.004;
  });

  // Orbital rings fade & rotation
  ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, ringTargetOpacity, 0.04);
  ring1.rotation.z = elapsed * 0.18;
  ring2.rotation.z = -elapsed * 0.14;

  // Starfield drift
  starField.rotation.y = elapsed * 0.012;

  // Update celebration light bursts
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    const pos = b.points.geometry.attributes.position.array;
    for (let j = 0; j < b.vel.length; j++) {
      pos[j * 3] += b.vel[j].x;
      pos[j * 3 + 1] += b.vel[j].y;
      pos[j * 3 + 2] += b.vel[j].z;
      b.vel[j].y -= 0.0018; // gentle gravity
      b.vel[j].multiplyScalar(0.985);
    }
    b.points.geometry.attributes.position.needsUpdate = true;
    b.life -= 0.012;
    b.points.material.opacity = Math.max(0, b.life);
    if (b.life <= 0) {
      scene.remove(b.points);
      b.points.geometry.dispose();
      b.points.material.dispose();
      bursts.splice(i, 1);
    }
  }

  composer.render();
}

window.addEventListener('resize', () => {
  updateCameraFraming();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
});

animate();
