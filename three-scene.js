// three-scene.js — Meril M1 Three.js scene (per-kit lens, no cover render)
// Usage: window.merilSceneInit(canvas, { kit: 'URBAN'|'PORTRAIT'|'OUTDOOR' })
//   → { update, setView, destroy }

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ─── Procedural textures ───
function makeBrushedNormal(size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8080ff'; ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    let v = 0;
    for (let x = 0; x < size; x++) {
      v += (Math.random() - 0.5) * 0.4;
      v *= 0.92;
      const r = 128 + v * 60;
      const i = (y * size + x) * 4;
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = 128;
      d[i + 2] = 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeRopeNormal(size = 512) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8080ff'; ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  const strands = 14;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const phase = Math.sin((u * strands + v * 6) * Math.PI * 2);
      const phase2 = Math.sin((u * strands - v * 6) * Math.PI * 2 + Math.PI);
      const h = Math.max(phase, phase2);
      const r = 128 + h * 70;
      const g = 128 + Math.sin((u * strands + v * 6) * Math.PI * 2 + Math.PI / 2) * 30;
      const i = (y * size + x) * 4;
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.anisotropy = 8;
  return tex;
}

function makeTextTexture(text, w, h, color, weight = 600, letterSpacing = 0.18) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.font = `${weight} ${h * 0.62}px 'Geist', 'Inter', sans-serif`;
  ctx.textBaseline = 'middle';
  const chars = [...text];
  let totalWidth = (chars.length - 1) * h * 0.62 * letterSpacing;
  for (const ch of chars) totalWidth += ctx.measureText(ch).width;
  let x = (w - totalWidth) / 2;
  for (const ch of chars) {
    ctx.fillText(ch, x, h / 2);
    x += ctx.measureText(ch).width + h * 0.62 * letterSpacing;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

// ─── Per-kit lens + camera presets ───
const LENS_CONFIGS = {
  URBAN: {
    // Short 35mm prime — ribbed focus ring + small hood
    flange:    { r: 2.55, h: 0.45, z: 0.22 },
    innerRing: { r: 2.35, h: 0.55, z: 0.75 },
    segments: [
      { type: 'ribbed', r: 2.30, h: 0.85, z: 1.40, ribs: 18 },
      { type: 'taper',  r1: 2.15, r2: 2.30, h: 0.25, z: 1.94 },
    ],
    hood:      { rOuter: 2.45, rInner: 2.20, h: 0.55, z: 2.32, faceZ: 2.60 },
    glass:     { r: 1.6, z: 2.35 },
    camera:    { pos: [20, 13, 26], min: 20, max: 56 },
    views: {
      hero:  [20, 13, 26],
      front: [0, 1.5, 32],
      side:  [32, 4, 0.5],
      top:   [0.5, 32, 0.5],
    },
  },
  PORTRAIT: {
    // 85mm portrait prime — smoother barrel, slightly larger glass
    flange:    { r: 2.60, h: 0.45, z: 0.22 },
    innerRing: { r: 2.40, h: 0.55, z: 0.80 },
    segments: [
      { type: 'smooth', r: 2.35, h: 1.40, z: 1.85 },
      { type: 'ribbed', r: 2.40, h: 0.55, z: 2.90, ribs: 14 },
      { type: 'taper',  r1: 2.25, r2: 2.40, h: 0.20, z: 3.30 },
    ],
    hood:      { rOuter: 2.55, rInner: 2.30, h: 0.65, z: 3.75, faceZ: 4.05 },
    glass:     { r: 1.95, z: 3.80 },
    camera:    { pos: [22, 14, 32], min: 22, max: 60 },
    views: {
      hero:  [22, 14, 32],
      front: [0, 1.5, 40],
      side:  [38, 4, 0.5],
      top:   [0.5, 38, 0.5],
    },
  },
  OUTDOOR: {
    // 70-200 telephoto zoom — long body, prominent zoom ring + flared hood
    flange:    { r: 2.70, h: 0.50, z: 0.25 },
    innerRing: { r: 2.50, h: 0.60, z: 0.85 },
    segments: [
      { type: 'smooth', r: 2.45, h: 1.40, z: 1.85 },
      { type: 'ribbed', r: 2.55, h: 1.20, z: 3.30, ribs: 22 },
      { type: 'smooth', r: 2.40, h: 0.70, z: 4.25 },
      { type: 'taper',  r1: 2.30, r2: 2.45, h: 0.25, z: 4.75 },
    ],
    hood:      { rOuter: 2.90, rInner: 2.45, h: 0.95, z: 5.40, faceZ: 5.87 },
    glass:     { r: 2.15, z: 5.45 },
    camera:    { pos: [26, 16, 38], min: 26, max: 70 },
    views: {
      hero:  [26, 16, 38],
      front: [0, 1.5, 48],
      side:  [46, 4, 0.5],
      top:   [0.5, 46, 0.5],
    },
  },
};

// ─── Parametric lens builder ───
function buildLens(group, cfg, mats) {
  const { trimSilver, lensBlack, lensRibbed, glassMat, innerGlass } = mats;

  // Flange (silver ring at body)
  const flange = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.flange.r, cfg.flange.r, cfg.flange.h, 64),
    trimSilver
  );
  flange.rotation.x = Math.PI / 2;
  flange.position.z = cfg.flange.z;
  flange.castShadow = true;
  group.add(flange);

  // Inner ring (matte black behind flange)
  const innerR = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.innerRing.r, cfg.innerRing.r, cfg.innerRing.h, 64),
    lensBlack
  );
  innerR.rotation.x = Math.PI / 2;
  innerR.position.z = cfg.innerRing.z;
  group.add(innerR);

  // Segments
  for (const seg of cfg.segments) {
    if (seg.type === 'ribbed') {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(seg.r, seg.r, seg.h, 96, 1, false),
        lensRibbed
      );
      cyl.rotation.x = Math.PI / 2;
      cyl.position.z = seg.z;
      group.add(cyl);
      const n = seg.ribs || 18;
      for (let i = 0; i < n; i++) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(seg.r + 0.005, 0.018, 6, 60),
          new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.4, roughness: 0.6 })
        );
        rib.position.z = seg.z - seg.h / 2 + 0.08 + (i / (n - 1)) * (seg.h - 0.16);
        group.add(rib);
      }
    } else if (seg.type === 'smooth') {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(seg.r, seg.r, seg.h, 96, 1, false),
        lensBlack
      );
      cyl.rotation.x = Math.PI / 2;
      cyl.position.z = seg.z;
      group.add(cyl);
    } else if (seg.type === 'taper') {
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(seg.r2, seg.r1, seg.h, 64),
        lensBlack
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.z = seg.z;
      group.add(cone);
    }
  }

  // Hood (flared cylinder — double-sided so the inner wall doesn't get culled)
  const hoodMat = trimSilver.clone();
  hoodMat.side = THREE.DoubleSide;
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.hood.rOuter, cfg.hood.rInner, cfg.hood.h, 64, 1, true),
    hoodMat
  );
  hood.rotation.x = Math.PI / 2;
  hood.position.z = cfg.hood.z;
  hood.castShadow = true;
  group.add(hood);

  // Hood front face ring
  const hoodFace = new THREE.Mesh(
    new THREE.RingGeometry(cfg.glass.r * 1.28, cfg.hood.rOuter, 64),
    trimSilver
  );
  hoodFace.position.z = cfg.hood.faceZ;
  group.add(hoodFace);

  // Aperture cone (dark throat from the glass dome to the hood opening).
  // Sized so its FRONT edge matches the hoodFace ring's inner radius —
  // this seals the hood interior so you can't see the background through it.
  const apertureMat = lensBlack.clone();
  apertureMat.side = THREE.DoubleSide;
  const coneH = Math.max(0.2, cfg.hood.faceZ - cfg.glass.z);
  const coneZ = (cfg.hood.faceZ + cfg.glass.z) / 2;
  const apertureCone = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.glass.r * 1.28, cfg.glass.r * 0.95, coneH, 64, 1, true),
    apertureMat
  );
  apertureCone.rotation.x = Math.PI / 2;
  apertureCone.position.z = coneZ;
  group.add(apertureCone);

  // Glass dome
  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.glass.r, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2.6),
    glassMat
  );
  glassDome.rotation.x = -Math.PI / 2;
  glassDome.position.z = cfg.glass.z;
  group.add(glassDome);

  // Inner glass disc
  const glassInner = new THREE.Mesh(
    new THREE.CircleGeometry(cfg.glass.r, 64),
    innerGlass
  );
  glassInner.position.z = cfg.glass.z - 0.05;
  group.add(glassInner);

  // Element rings (specs through the glass)
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.45 + i * 0.28, 0.5 + i * 0.28, 48),
      new THREE.MeshStandardMaterial({ color: 0x111418, metalness: 0.7, roughness: 0.2 })
    );
    r.position.z = cfg.glass.z - 0.03;
    group.add(r);
  }
}

// ─── init: build a scene for one kit ───
function init(canvas, options = {}) {
  const kit = options.kit || 'URBAN';
  const cfg = LENS_CONFIGS[kit] || LENS_CONFIGS.URBAN;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = null;

  const pmremGen = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.02).texture;
  scene.environmentIntensity = 1.0;

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
  camera.position.set(...cfg.camera.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = cfg.camera.min;
  controls.maxDistance = cfg.camera.max;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.target.set(0, 0, 0);
  controls.enablePan = false;

  // ─── Lights ───
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a690, 0.55));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.8);
  key.position.set(8, 14, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.left = -16; key.shadow.camera.right = 16;
  key.shadow.camera.top = 16;   key.shadow.camera.bottom = -16;
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe2ff, 0.6); fill.position.set(-12, 6, 8); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.0); rim.position.set(-4, 8, -14); scene.add(rim);
  const top = new THREE.DirectionalLight(0xffffff, 0.25); top.position.set(0, 20, 0); scene.add(top);

  // Floor shadow catcher
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -4.0;
  ground.receiveShadow = true;
  scene.add(ground);

  // ─── Materials ───
  const brushed = makeBrushedNormal();
  const ropeN = makeRopeNormal();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xc8c6c1, metalness: 0.85, roughness: 0.32,
    normalMap: brushed, normalScale: new THREE.Vector2(0.18, 0.18),
    envMapIntensity: 1.1,
  });
  const trimDark = new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.4, roughness: 0.55 });
  const trimSilver = new THREE.MeshStandardMaterial({ color: 0xb8b6b1, metalness: 0.92, roughness: 0.28, envMapIntensity: 1.2 });
  const lensBlack = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, metalness: 0.35, roughness: 0.55 });
  const lensRibbed = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.3, roughness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a141a, metalness: 0.05, roughness: 0.04,
    clearcoat: 1.0, clearcoatRoughness: 0.05, ior: 1.5, envMapIntensity: 1.6,
  });
  const innerGlass = new THREE.MeshStandardMaterial({ color: 0x0e1a26, metalness: 0.9, roughness: 0.08 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, metalness: 0.2, roughness: 0.15 });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x141414, roughness: 0.85, metalness: 0.0,
    normalMap: ropeN, normalScale: new THREE.Vector2(0.8, 0.8),
  });
  const strapEndMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.0 });
  const strapHardware = new THREE.MeshStandardMaterial({ color: 0xa6a39d, metalness: 0.95, roughness: 0.3 });

  // ─── Body ───
  const root = new THREE.Group();
  scene.add(root);
  const cameraGroup = new THREE.Group();
  root.add(cameraGroup);

  const W = 14, H = 6, D = 3.8;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.35), bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  cameraGroup.add(body);

  const topDeck = new THREE.Mesh(new RoundedBoxGeometry(W - 0.6, 0.25, D - 0.5, 3, 0.1), bodyMat);
  topDeck.position.y = H / 2 + 0.05;
  topDeck.castShadow = true;
  cameraGroup.add(topDeck);

  // Back screen
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 4.2), screenMat);
  screen.position.set(-1.5, -0.1, -D / 2 - 0.01);
  screen.rotation.y = Math.PI;
  cameraGroup.add(screen);

  // Hot shoe
  const hotshoe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.0), trimDark);
  hotshoe.position.set(0.2, H / 2 + 0.27, 0);
  cameraGroup.add(hotshoe);
  const hotshoeInner = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.06, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 })
  );
  hotshoeInner.position.set(0.2, H / 2 + 0.35, 0);
  cameraGroup.add(hotshoeInner);

  // Dials
  function buildDial(radius, height, x) {
    const g = new THREE.Group();
    const dialBody = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 56, 1, false), trimSilver);
    dialBody.castShadow = true;
    g.add(dialBody);
    const ribGeo = new THREE.BoxGeometry(0.03, height * 0.7, 0.04);
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x6e6c66, metalness: 0.9, roughness: 0.4 });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      rib.lookAt(0, 0, 0);
      g.add(rib);
    }
    const dialTop = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.04, 56),
      new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.5, roughness: 0.5 })
    );
    dialTop.position.y = height / 2 + 0.005;
    g.add(dialTop);
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.04, radius * 0.6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    marker.position.set(0, height / 2 + 0.03, -radius * 0.4);
    g.add(marker);
    g.position.set(x, H / 2 + height / 2 + 0.18, 0.1);
    return g;
  }
  cameraGroup.add(buildDial(0.62, 0.7, -5.3));
  cameraGroup.add(buildDial(0.42, 0.45, -3.85));

  // Shutter assembly
  const shutterBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.25, 48), trimSilver);
  shutterBase.position.set(5.4, H / 2 + 0.27, 0.1);
  shutterBase.castShadow = true;
  cameraGroup.add(shutterBase);
  const powerSwitch = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.07, 10, 24, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.7, roughness: 0.4 })
  );
  powerSwitch.position.set(5.4, H / 2 + 0.4, 0.1);
  powerSwitch.rotation.x = Math.PI / 2;
  powerSwitch.rotation.z = -Math.PI * 0.3;
  cameraGroup.add(powerSwitch);
  const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 36), trimSilver);
  shutter.position.set(5.4, H / 2 + 0.48, 0.1);
  cameraGroup.add(shutter);
  const shutterDimple = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6 })
  );
  shutterDimple.position.set(5.4, H / 2 + 0.58, 0.1);
  cameraGroup.add(shutterDimple);

  // ─── Lens ───
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.2, -0.1, D / 2);
  cameraGroup.add(lensGroup);
  buildLens(lensGroup, cfg, { trimSilver, lensBlack, lensRibbed, glassMat, innerGlass });

  // Front AF button
  const afButton = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 40), trimSilver);
  afButton.rotation.x = Math.PI / 2;
  afButton.position.set(-5.4, -1.5, D / 2 + 0.04);
  cameraGroup.add(afButton);
  const afInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.02, 40),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 })
  );
  afInner.rotation.x = Math.PI / 2;
  afInner.position.set(-5.4, -1.5, D / 2 + 0.11);
  cameraGroup.add(afInner);

  // Strap lugs
  const lugPositions = [];
  for (const sign of [-1, 1]) {
    const lugMount = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.7), trimSilver);
    lugMount.position.set(sign * (W / 2 - 0.05), H / 2 - 0.6, 0);
    lugMount.castShadow = true;
    cameraGroup.add(lugMount);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.06, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x9a9893, metalness: 0.9, roughness: 0.35 })
    );
    ring.position.set(sign * (W / 2 + 0.25), H / 2 - 0.6, 0);
    ring.rotation.y = Math.PI / 2;
    cameraGroup.add(ring);
    lugPositions.push(new THREE.Vector3(sign * (W / 2 + 0.45), H / 2 - 0.6, 0));
  }

  // Labels
  const merilTex = makeTextTexture('MERIL', 512, 96, '#3a3a3c', 600, 0.22);
  const merilLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.3),
    new THREE.MeshBasicMaterial({ map: merilTex, transparent: true, opacity: 0.85 })
  );
  merilLabel.position.set(-5.0, 1.55, D / 2 + 0.012);
  cameraGroup.add(merilLabel);

  const m1Tex = makeTextTexture('M1', 256, 96, '#6a6a6c', 500, 0.08);
  const m1Label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.2),
    new THREE.MeshBasicMaterial({ map: m1Tex, transparent: true, opacity: 0.75 })
  );
  m1Label.position.set(5.6, -2.15, D / 2 + 0.012);
  cameraGroup.add(m1Label);

  // ─── Strap ───
  const strapGroup = new THREE.Group();
  cameraGroup.add(strapGroup);
  (function buildStrap() {
    const L = lugPositions[0], R = lugPositions[1];
    const points = [
      L.clone(),
      new THREE.Vector3(L.x - 0.3, L.y + 1.5, -1.0),
      new THREE.Vector3(L.x - 0.5, L.y + 3.0, -2.4),
      new THREE.Vector3(L.x + 1.5, L.y + 5.0, -3.8),
      new THREE.Vector3(0,         L.y + 6.4, -4.4),
      new THREE.Vector3(R.x - 1.5, L.y + 5.0, -3.8),
      new THREE.Vector3(R.x + 0.5, L.y + 3.0, -2.4),
      new THREE.Vector3(R.x + 0.3, L.y + 1.5, -1.0),
      R.clone(),
    ];
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.18, 18, false), strapMat);
    tube.castShadow = true;
    strapGroup.add(tube);
    for (const lug of lugPositions) {
      const endTab = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 24), strapEndMat);
      endTab.position.copy(lug);
      endTab.position.x += Math.sign(lug.x) * 0.05;
      endTab.position.y += 0.18;
      endTab.rotation.z = Math.sign(lug.x) * 0.35;
      strapGroup.add(endTab);
      const dring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 20), strapHardware);
      dring.position.copy(lug);
      dring.position.x -= Math.sign(lug.x) * 0.1;
      dring.rotation.y = Math.PI / 2;
      strapGroup.add(dring);
    }
  })();

  // ─── Resize ───
  function resize() {
    const parent = canvas.parentElement;
    const w = parent.clientWidth, h = parent.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  // ─── View animation ───
  let animFrom = null, animTo = null, animStart = 0;
  const animDur = 700;
  function setView(name) {
    const v = cfg.views[name];
    if (!v) return;
    animFrom = { pos: camera.position.clone(), tgt: controls.target.clone() };
    animTo = { pos: new THREE.Vector3(...v), tgt: new THREE.Vector3(0, 0, 0) };
    animStart = performance.now();
  }
  function tickViewAnim() {
    if (!animFrom) return;
    const t = Math.min(1, (performance.now() - animStart) / animDur);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    camera.position.lerpVectors(animFrom.pos, animTo.pos, e);
    controls.target.lerpVectors(animFrom.tgt, animTo.tgt, e);
    if (t >= 1) animFrom = null;
  }

  // ─── Auto-rotate when idle ───
  let autoRotate = true;
  let userInteracted = false;
  controls.addEventListener('start', () => { userInteracted = true; });
  const startedAt = performance.now();

  // ─── Render loop ───
  let alive = true;
  function tick() {
    if (!alive) return;
    tickViewAnim();
    if (autoRotate && !userInteracted && performance.now() - startedAt > 1200) {
      cameraGroup.rotation.y += 0.0035;
    }
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();

  // ─── Public API ───
  return {
    update({ body, strap, showStrap, autoRotate: ar } = {}) {
      if (body) {
        bodyMat.color.setHex(body.hex);
        if (typeof body.metalness === 'number') bodyMat.metalness = body.metalness;
        if (typeof body.roughness === 'number') bodyMat.roughness = body.roughness;
      }
      if (strap) strapMat.color.setHex(strap.hex);
      if (typeof showStrap === 'boolean') strapGroup.visible = showStrap;
      if (typeof ar === 'boolean') autoRotate = ar;
    },
    setView,
    destroy() {
      alive = false;
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}

window.merilSceneInit = init;
window.dispatchEvent(new Event('meril-scene-ready'));
