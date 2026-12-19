/**
 * Procedural PBR Material Library for Portable Winch PCW 3D Viewer.
 * Zero external image dependencies — all maps are generated via CanvasTexture.
 */
import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function configureTexture(tex, repeatX = 1, repeatY = 1, isColor = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createNoiseBumpCanvas(size, seed, baseVal = 128, contrast = 40, grainSize = 1) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(seed);
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y += grainSize) {
    for (let x = 0; x < size; x += grainSize) {
      const n = Math.max(0, Math.min(255, Math.round(baseVal + (rng() - 0.5) * contrast * 2)));
      for (let dy = 0; dy < grainSize && y + dy < size; dy++) {
        for (let dx = 0; dx < grainSize && x + dx < size; dx++) {
          const i = ((y + dy) * size + (x + dx)) * 4;
          data[i] = n;
          data[i + 1] = n;
          data[i + 2] = n;
          data[i + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Die-cast aluminium alloy with sandblasted micro-pitting bump map.
 * Used for gearboxes, mounting frames, and structural brackets.
 */
export function createCastAluminium(hex = 0xb8bec6) {
  const bumpCanvas = createNoiseBumpCanvas(256, 101, 128, 34, 1);
  const roughCanvas = createNoiseBumpCanvas(256, 202, 118, 28, 2);

  const bumpMap = configureTexture(new THREE.CanvasTexture(bumpCanvas), 3, 3, false);
  const roughnessMap = configureTexture(new THREE.CanvasTexture(roughCanvas), 3, 3, false);

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness: 0.82,
    roughness: 0.42,
    bumpMap,
    bumpScale: 0.0018,
    roughnessMap,
    envMapIntensity: 1.05,
  });
}

/**
 * Machined / turned steel with fine radial & linear hairline brush grooves.
 * Used for capstan drums, shafts, and pulley sheaves.
 */
export function createMachinedSteel(hex = 0xd4d9df) {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(303);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Fine lathe turning streaks
  for (let y = 0; y < size; y++) {
    const tone = Math.round(110 + rng() * 38 + Math.sin(y * 0.35) * 8);
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
    ctx.fillRect(0, y, size, 1);
  }
  // Faint radial scratches for specular breakup
  ctx.globalAlpha = 0.14;
  for (let i = 0; i < 180; i++) {
    const y = rng() * size;
    const tone = rng() > 0.5 ? 210 : 50;
    ctx.strokeStyle = `rgb(${tone},${tone},${tone})`;
    ctx.lineWidth = 0.6 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (rng() - 0.5) * 2.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  const bumpMap = configureTexture(new THREE.CanvasTexture(canvas), 2, 2, false);

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness: 0.92,
    roughness: 0.24,
    bumpMap,
    bumpScale: 0.0011,
    envMapIntensity: 1.25,
  });
}

/**
 * Signature Portable Winch blue/black powder-coated steel/alloy finish.
 */
export function createPowderCoat(hex = 0x1e5ca8) {
  const bumpCanvas = createNoiseBumpCanvas(256, 404, 128, 18, 2);
  const bumpMap = configureTexture(new THREE.CanvasTexture(bumpCanvas), 4, 4, false);

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness: 0.15,
    roughness: 0.36,
    bumpMap,
    bumpScale: 0.0009,
    envMapIntensity: 0.95,
  });
}

/**
 * Glossy injection-molded engine shroud (Honda Red / Charcoal / Yellow / Maruyama).
 */
export function createEnginePlastic(hex = 0xc92228) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness: 0.04,
    roughness: 0.28,
    clearcoat: 0.68,
    clearcoatRoughness: 0.2,
    reflectivity: 0.65,
    envMapIntensity: 1.05,
  });
}

/**
 * Semi-translucent HDPE fuel tank material.
 */
export function createTranslucentTank(hex = 0xe9e4d5) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness: 0.0,
    roughness: 0.42,
    transparent: true,
    opacity: 0.84,
    transmission: 0.18,
    thickness: 0.015,
    ior: 1.48,
    envMapIntensity: 0.85,
  });
}

/**
 * Matte vulcanized rubber for vibration isolation feet and carry grips.
 */
export function createRubber(hex = 0x1a1c20) {
  const bumpCanvas = createNoiseBumpCanvas(128, 505, 128, 26, 1);
  const bumpMap = configureTexture(new THREE.CanvasTexture(bumpCanvas), 4, 4, false);

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness: 0.04,
    roughness: 0.88,
    bumpMap,
    bumpScale: 0.0016,
    envMapIntensity: 0.45,
  });
}

/**
 * Double-braided polyester winch rope (white core + blue & orange tracers).
 */
export function createBraidedRope(repeatX = 12, repeatY = 2) {
  const size = 256;
  const colorCanvas = makeCanvas(size, size);
  const cCtx = colorCanvas.getContext('2d');
  const bumpCanvas = makeCanvas(size, size);
  const bCtx = bumpCanvas.getContext('2d');

  // Base white polyester
  cCtx.fillStyle = '#eceef2';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  const strands = 16;
  const step = size / strands;

  for (let i = -strands; i < strands * 2; i++) {
    const startX = i * step;
    const mod = ((i % 8) + 8) % 8;

    // Diagonal braid + (right-handed)
    cCtx.lineWidth = step * 0.56;
    if (mod === 0) {
      cCtx.strokeStyle = '#1f64b5'; // blue tracer
    } else if (mod === 4) {
      cCtx.strokeStyle = '#e06b21'; // orange tracer
    } else {
      cCtx.strokeStyle = mod % 2 === 0 ? '#f4f6f9' : '#dfe4ea';
    }
    cCtx.beginPath();
    cCtx.moveTo(startX, 0);
    cCtx.lineTo(startX + size, size);
    cCtx.stroke();

    bCtx.lineWidth = step * 0.52;
    bCtx.strokeStyle = mod % 2 === 0 ? '#d8d8d8' : '#b2b2b2';
    bCtx.beginPath();
    bCtx.moveTo(startX, 0);
    bCtx.lineTo(startX + size, size);
    bCtx.stroke();

    // Cross-braid diamond shadows
    cCtx.lineWidth = step * 0.14;
    cCtx.strokeStyle = 'rgba(40,48,60,0.22)';
    cCtx.beginPath();
    cCtx.moveTo(startX, size);
    cCtx.lineTo(startX + size, 0);
    cCtx.stroke();

    bCtx.lineWidth = step * 0.18;
    bCtx.strokeStyle = '#383838';
    bCtx.beginPath();
    bCtx.moveTo(startX, size);
    bCtx.lineTo(startX + size, 0);
    bCtx.stroke();
  }

  const map = configureTexture(new THREE.CanvasTexture(colorCanvas), repeatX, repeatY, true);
  const bumpMap = configureTexture(new THREE.CanvasTexture(bumpCanvas), repeatX, repeatY, false);

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.004,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.55,
  });
}

/**
 * High-resolution procedural industrial nameplate CanvasTexture.
 * Displays model code, subtitle, key spec line, and ORATECH mark.
 */
export function createNameplateTexture(modelCode, subtitle = '', specLine = '') {
  const w = 512;
  const h = 224;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Anodized dark slate background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#141c27');
  grad.addColorStop(1, '#202b3b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Outer brushed border
  ctx.strokeStyle = '#b9c4d2';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Signature top accent stripe
  ctx.fillStyle = '#1e64b5';
  ctx.fillRect(16, 16, w - 32, 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px "Pretendard", "Noto Sans KR", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('PORTABLE WINCH', 28, 33);

  ctx.textAlign = 'right';
  ctx.font = '600 16px "Pretendard", "Noto Sans KR", Arial, sans-serif';
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('오라테크 · ORATECH', w - 28, 33);

  // Main model code
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 56px "Pretendard", "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(modelCode || 'PCW'), 28, 102);

  // Subtitle
  if (subtitle) {
    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 22px "Pretendard", "Noto Sans KR", Arial, sans-serif';
    ctx.fillText(String(subtitle), 30, 146);
  }

  // Divider
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 168);
  ctx.lineTo(w - 28, 168);
  ctx.stroke();

  // Spec line
  if (specLine) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 19px "Pretendard", "Noto Sans KR", monospace, sans-serif';
    ctx.fillText(String(specLine), 28, 192);
  }

  // Corner rivet indicators
  const rivets = [
    [22, 22],
    [w - 22, 22],
    [22, h - 22],
    [w - 22, h - 22],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
