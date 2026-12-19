/**
 * Oratech Portable Winch (PCW) 3D CAD Viewer Entry Module
 * Static GitHub Pages ESM implementation (Three.js + OrbitControls + CSS2DRenderer + RoomEnvironment)
 */
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { CSS2DRenderer } from '../vendor/CSS2DRenderer.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { buildPcwModel } from './pcw-geometry.js';
import {
  buildDimensionOverlay,
  buildCalloutOverlay,
  CameraPresetController,
  disposeOverlayGroup,
} from './pcw-dimensions.js';

const DEFAULT_MODEL_ID = 'PCW-5000';
const SPECS_URL = './specs-data.json';

const POWER_LABELS = {
  'honda-gx35': 'Honda GX-35 (4행정 35.8cc)',
  'honda-gx50': 'Honda GX-50 (4행정 47.9cc)',
  'honda-gxh50': 'Honda GXH50 (4행정 49.4cc)',
  'maruyama-cer500w': 'Maruyama CER500W (2행정 50cc)',
  'bldc-82v': '80/82V BLDC 전기모터 (1.0kW)',
};

const state = {
  specsData: null,
  modelMap: new Map(),
  aliasMap: new Map(),
  currentSpec: null,
  currentModelId: DEFAULT_MODEL_ID,
  drumDiaMm: 57,
  view: 'iso',
  showDim: true,
  showCallout: false,
  showRope: true,
  wireframe: false,
  xray: false,
  autoRotate: false,
  isEmbed: false,
};

let renderer = null;
let labelRenderer = null;
let scene = null;
let camera = null;
let controls = null;
let presetCtrl = null;
let pmremGenerator = null;

let modelRoot = null;
let activeBuild = null;
let dimOverlay = null;
let calloutOverlay = null;
let floorShadowMesh = null;
let gridHelper = null;
let rafId = 0;

// Saved original material states for clean Wireframe / X-Ray restoration
const materialBackups = new WeakMap();

const dom = {
  stage: document.getElementById('pcwStage'),
  fallback: document.getElementById('pcwFallback'),
  fallbackTitle: document.getElementById('pcwFallbackTitle'),
  fallbackText: document.getElementById('pcwFallbackText'),
  modelCode: document.getElementById('pcwModelCode'),
  modelSub: document.getElementById('pcwModelSub'),
  fullscreenBtn: document.getElementById('pcwFullscreenBtn'),
  drumSwitch: document.getElementById('pcwDrumSwitch'),
  drumBtnA: document.getElementById('pcwDrumBtnA'),
  drumBtnB: document.getElementById('pcwDrumBtnB'),
  specDims: document.getElementById('specDims'),
  specWeight: document.getElementById('specWeight'),
  specPull: document.getElementById('specPull'),
  specDrum: document.getElementById('specDrum'),
  specPower: document.getElementById('specPower'),
  calloutCard: document.getElementById('pcwCalloutCard'),
  calloutCardTitle: document.getElementById('pcwCalloutCardTitle'),
  calloutCardDesc: document.getElementById('pcwCalloutCardDesc'),
  calloutCardClose: document.getElementById('pcwCalloutCardClose'),
};

function showFallback(title, text) {
  if (dom.fallbackTitle) dom.fallbackTitle.textContent = title;
  if (dom.fallbackText) dom.fallbackText.textContent = text;
  if (dom.fallback) dom.fallback.classList.add('is-visible');
}

function hideFallback() {
  if (dom.fallback) dom.fallback.classList.remove('is-visible');
}

function supportsWebGL() {
  try {
    const testCanvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function parseQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const rawModel = params.get('model') || '';
  const rawDrum = params.get('drum');
  const rawEmbed = params.get('embed');
  const rawDim = params.get('dim');
  const rawView = params.get('view');

  const isEmbed = rawEmbed === '1' || rawEmbed === 'true';
  const showDim = rawDim === null ? true : !(rawDim === '0' || rawDim === 'false');
  const drumParsed = rawDrum ? Number(rawDrum) : null;
  const view = ['iso', 'front', 'side', 'top', 'drum'].includes((rawView || '').toLowerCase())
    ? rawView.toLowerCase()
    : 'iso';

  return { rawModel, drumParsed, isEmbed, showDim, view };
}

function normalizeModelId(rawId) {
  if (!rawId) return DEFAULT_MODEL_ID;
  const key = String(rawId).trim().toUpperCase().replace(/\s+/g, '');
  if (state.aliasMap.has(key)) return state.aliasMap.get(key);
  const stripped = key.replace(/-/g, '');
  if (state.aliasMap.has(stripped)) return state.aliasMap.get(stripped);
  return DEFAULT_MODEL_ID;
}

function createSoftShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.5, 'rgba(2, 6, 23, 0.34)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function initStudioEnvironment() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  scene.fog = new THREE.Fog(0x0f172a, 1.5, 4.2);

  const width = Math.max(dom.stage.clientWidth, 1);
  const height = Math.max(dom.stage.clientHeight, 1);

  camera = new THREE.PerspectiveCamera(36, width / height, 0.01, 20);
  camera.position.set(0.62, 0.42, 0.72);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true, // Required for automated visual audit screenshots
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.setAttribute('data-ora-3d-canvas', 'true');
  canvas.style.touchAction = 'none';
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    showFallback('3D 렌더링 컨텍스트 일시 중단', '브라우저 GPU 리소스가 회수되었습니다. 페이지를 새로고침하면 복원됩니다.');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    hideFallback();
  });

  dom.stage.appendChild(canvas);

  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  labelRenderer.domElement.className = 'pcw-label-layer';
  dom.stage.appendChild(labelRenderer.domElement);

  // Studio IBL environment via built-in RoomEnvironment
  pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  // Balanced 3-point engineering lighting
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
  keyLight.position.set(1.2, 1.8, 1.1);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.2;
  keyLight.shadow.camera.far = 5;
  const d = 0.48;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
  rimLight.position.set(-1.3, 0.9, -1.0);
  scene.add(rimLight);

  // Industrial CAD grid floor
  gridHelper = new THREE.GridHelper(1.8, 36, 0x334155, 0x1e293b);
  gridHelper.position.y = 0;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.65;
  scene.add(gridHelper);

  // Subtle floor plane for shadow receiving
  const floorGeo = new THREE.PlaneGeometry(3.6, 3.6);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.92,
    metalness: 0.06,
    envMapIntensity: 0.25,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -0.0008;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Radial soft contact shadow under winch base
  const shadowGeo = new THREE.PlaneGeometry(0.68, 0.68);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createSoftShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  floorShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  floorShadowMesh.rotation.x = -Math.PI / 2;
  floorShadowMesh.position.y = 0.0002;
  scene.add(floorShadowMesh);

  // OrbitControls (desktop mouse + mobile 1-finger rotate / 2-finger pinch zoom)
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minDistance = 0.16;
  controls.maxDistance = 1.9;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotateSpeed = 1.4;
  controls.autoRotate = state.autoRotate;

  presetCtrl = new CameraPresetController(camera, controls, null, {});

  window.addEventListener('resize', handleResize);
  window.addEventListener('pcw-callout-select', (ev) => {
    renderCalloutCard(ev.detail || null);
  });
}

function handleResize() {
  if (!renderer || !camera || !labelRenderer || !dom.stage) return;
  const w = Math.max(dom.stage.clientWidth, 1);
  const h = Math.max(dom.stage.clientHeight, 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        if (m.bumpMap) m.bumpMap.dispose();
        if (m.roughnessMap) m.roughnessMap.dispose();
        m.dispose();
      }
    }
  });
}

function applyMaterialModes() {
  if (!modelRoot) return;
  modelRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!materialBackups.has(m)) {
        materialBackups.set(m, {
          wireframe: m.wireframe,
          transparent: m.transparent,
          opacity: m.opacity,
          depthWrite: m.depthWrite,
        });
      }
      const orig = materialBackups.get(m);
      m.wireframe = state.wireframe;
      if (state.xray) {
        m.transparent = true;
        m.opacity = Math.min(orig.opacity, 0.28);
        m.depthWrite = false;
      } else {
        m.transparent = orig.transparent;
        m.opacity = orig.opacity;
        m.depthWrite = orig.depthWrite;
      }
      m.needsUpdate = true;
    }
  });
}

function computeCalloutOffsetMeters(posMm, dimsMm) {
  const x = posMm[0];
  const y = posMm[1];
  const z = posMm[2];
  const halfH = (dimsMm?.H || 300) * 0.5;
  const dx = x >= 0 ? 0.065 : -0.065;
  const dy = y >= halfH ? 0.075 : 0.055;
  const dz = z >= 0 ? 0.075 : -0.075;
  return [dx, dy, dz];
}

function buildNormalizedDimSpec(spec, drumDiaMm, drumWorldCenter = null) {
  const centerMm = spec.drum?.centerOffset || [20, 115, 135];
  const drumCenterArr = drumWorldCenter
    ? [drumWorldCenter.x, drumWorldCenter.y, drumWorldCenter.z]
    : centerMm.map((v) => v * 0.001);
  return {
    id: spec.id,
    lengthMm: spec.dims?.L ?? 350,
    widthMm: spec.dims?.W ?? 300,
    heightMm: spec.dims?.H ?? 300,
    standardDrumMm: drumDiaMm,
    drumAxis: 'z',
    drumPos: drumCenterArr,
    drumCenter: drumCenterArr,
    callouts: (spec.callouts || []).map((c) => ({
      id: c.id,
      label: c.label,
      detail: c.desc || c.detail || '',
      pos: (c.pos || [0, 120, 0]).map((v) => v * 0.001),
      offset: computeCalloutOffsetMeters(c.pos || [0, 120, 0], spec.dims),
    })),
  };
}

function updateOverlayVisibility() {
  if (dimOverlay) {
    dimOverlay.visible = state.showDim;
    dimOverlay.traverse((obj) => {
      if (obj.isCSS2DObject && obj.element) {
        obj.element.style.display = state.showDim ? '' : 'none';
      }
    });
  }
  if (calloutOverlay) {
    calloutOverlay.visible = state.showCallout;
    calloutOverlay.traverse((obj) => {
      if (obj.isCSS2DObject && obj.element) {
        obj.element.style.display = state.showCallout ? '' : 'none';
      }
    });
  }
  if (!state.showCallout) {
    renderCalloutCard(null);
  }
}

function renderCalloutCard(callout) {
  if (!dom.calloutCard) return;
  if (!callout) {
    dom.calloutCard.classList.remove('is-visible');
    return;
  }
  if (dom.calloutCardTitle) dom.calloutCardTitle.textContent = callout.label || '';
  if (dom.calloutCardDesc) dom.calloutCardDesc.textContent = callout.detail || callout.desc || '';
  dom.calloutCard.classList.add('is-visible');
}

function updateHudAndSpecs(spec, drumDiaMm) {
  if (dom.modelCode) dom.modelCode.textContent = spec.id;
  if (dom.modelSub) dom.modelSub.textContent = spec.subtitle || spec.name || '';

  if (dom.specDims) {
    dom.specDims.textContent = `${spec.dims.L} × ${spec.dims.W} × ${spec.dims.H} mm`;
  }
  if (dom.specWeight) {
    dom.specWeight.textContent = `${Number(spec.weightKg).toFixed(1)} kg`;
  }
  if (dom.specPull) {
    const s = Number(spec.pullSingleKg).toLocaleString('ko-KR');
    const d = Number(spec.pullDoubleKg).toLocaleString('ko-KR');
    dom.specPull.textContent = `${s} / ${d} kg`;
  }
  if (dom.specDrum) {
    dom.specDrum.textContent = `Ø${drumDiaMm} mm`;
  }
  if (dom.specPower) {
    dom.specPower.textContent = POWER_LABELS[spec.powerType] || spec.powerType || '-';
  }

  // Drum toggle button visibility (PCW-5000 / PCW-5000HS only)
  const hasOptionDrum = Boolean(spec.drum?.optionDiaMm);
  if (dom.drumSwitch) {
    dom.drumSwitch.classList.toggle('is-visible', hasOptionDrum);
  }
  if (hasOptionDrum && dom.drumBtnA && dom.drumBtnB) {
    const dias = [spec.drum.defaultDiaMm, spec.drum.optionDiaMm].sort((a, b) => a - b);
    dom.drumBtnA.dataset.drum = String(dias[0]);
    dom.drumBtnA.textContent = `Ø${dias[0]} mm`;
    dom.drumBtnA.classList.toggle('is-active', Number(drumDiaMm) === dias[0]);
    dom.drumBtnB.dataset.drum = String(dias[1]);
    dom.drumBtnB.textContent = `Ø${dias[1]} mm`;
    dom.drumBtnB.classList.toggle('is-active', Number(drumDiaMm) === dias[1]);
  }

  // Fullscreen link target keeps current model & drum
  if (dom.fullscreenBtn) {
    const nextUrl = `./viewer.html?model=${encodeURIComponent(spec.id)}&drum=${encodeURIComponent(drumDiaMm)}&dim=${state.showDim ? 1 : 0}`;
    dom.fullscreenBtn.href = nextUrl;
  }

  document.title = `${spec.id} 3D CAD 뷰어 | 오라테크`;
}

function syncToolbarButtons() {
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === state.view);
  });
  const toggleMap = {
    dim: state.showDim,
    callout: state.showCallout,
    rope: state.showRope,
    wireframe: state.wireframe,
    xray: state.xray,
    autorotate: state.autoRotate,
  };
  Object.entries(toggleMap).forEach(([key, active]) => {
    const el = document.querySelector(`[data-toggle="${key}"]`);
    if (el) el.classList.toggle('is-active', Boolean(active));
  });
}

function rebuildCurrentModel(preserveCamera = false) {
  const spec = state.currentSpec;
  if (!spec || !scene) return;

  // Clean previous model and overlays
  if (modelRoot) {
    scene.remove(modelRoot);
    disposeObject3D(modelRoot);
    modelRoot = null;
  }
  if (dimOverlay) {
    scene.remove(dimOverlay);
    disposeOverlayGroup(dimOverlay);
    dimOverlay = null;
  }
  if (calloutOverlay) {
    scene.remove(calloutOverlay);
    disposeOverlayGroup(calloutOverlay);
    calloutOverlay = null;
  }

  activeBuild = buildPcwModel(spec, {
    drumDiaMm: state.drumDiaMm,
    showRope: state.showRope,
  });

  // Normalize coordinate scale to meters for RoomEnvironment, shadows, and pcw-dimensions.js
  const rawBox = activeBuild.box3
    ? activeBuild.box3.clone()
    : new THREE.Box3().setFromObject(activeBuild.group);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const isMmSpace = Math.max(rawSize.x, rawSize.y, rawSize.z) > 20;
  const scaleFactor = isMmSpace ? 0.001 : 1.0;

  modelRoot = new THREE.Group();
  modelRoot.name = `pcw-root-${spec.id}`;
  modelRoot.scale.setScalar(scaleFactor);
  modelRoot.add(activeBuild.group);

  // Align base exactly onto Y = 0 floor using body-only bounds (excluding ropeGroup tail)
  const ropeGroup = activeBuild.ropeGroup || null;
  const prevRopeVisible = ropeGroup ? ropeGroup.visible : true;
  if (ropeGroup) ropeGroup.visible = false;

  modelRoot.updateMatrixWorld(true);
  const bodyWorldBox = new THREE.Box3().setFromObject(modelRoot);
  if (Math.abs(bodyWorldBox.min.y) > 0.0002) {
    modelRoot.position.y -= bodyWorldBox.min.y;
    modelRoot.updateMatrixWorld(true);
    bodyWorldBox.setFromObject(modelRoot);
  }

  // Restore ropeGroup visibility after body-only bounds calculation
  if (ropeGroup) ropeGroup.visible = prevRopeVisible;

  // Enable shadow casting on meshes
  modelRoot.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  scene.add(modelRoot);

  // Measure actual drumGroup center in world space after final scale & Y-alignment (0mm error)
  modelRoot.updateMatrixWorld(true);
  let drumWorldCenter = null;
  if (activeBuild.drumGroup) {
    const drumWorldBox = new THREE.Box3().setFromObject(activeBuild.drumGroup);
    if (!drumWorldBox.isEmpty()) {
      drumWorldCenter = drumWorldBox.getCenter(new THREE.Vector3());
    }
  }

  // Adjust soft contact shadow footprint to body bounding box
  if (floorShadowMesh) {
    const worldSize = new THREE.Vector3();
    const worldCenter = new THREE.Vector3();
    bodyWorldBox.getSize(worldSize);
    bodyWorldBox.getCenter(worldCenter);
    floorShadowMesh.position.set(worldCenter.x, 0.0002, worldCenter.z);
    floorShadowMesh.scale.set(
      Math.max(0.75, worldSize.x * 2.1),
      Math.max(0.75, worldSize.z * 2.1),
      1
    );
  }

  // Apply wireframe / X-Ray state
  applyMaterialModes();

  // Build dimension lines & callouts in meter space using body-only bounds & actual drum center
  const dimSpec = buildNormalizedDimSpec(spec, state.drumDiaMm, drumWorldCenter);
  dimOverlay = buildDimensionOverlay(bodyWorldBox, dimSpec, state.drumDiaMm);
  scene.add(dimOverlay);

  calloutOverlay = buildCalloutOverlay(dimSpec, (selected) => {
    renderCalloutCard(selected);
  });
  scene.add(calloutOverlay);

  updateOverlayVisibility();
  updateHudAndSpecs(spec, state.drumDiaMm);
  syncToolbarButtons();

  presetCtrl.setTargetBounds(bodyWorldBox, dimSpec);
  if (!preserveCamera) {
    presetCtrl.goTo(state.view, 0);
  }
}

function loadModel(rawId, options = {}) {
  const normalized = normalizeModelId(rawId);
  const spec = state.modelMap.get(normalized);
  if (!spec) return false;

  state.currentModelId = normalized;
  state.currentSpec = spec;

  const allowedDrums = [spec.drum?.defaultDiaMm];
  if (spec.drum?.optionDiaMm) allowedDrums.push(spec.drum.optionDiaMm);

  const requestedDrum = options.drumDiaMm ? Number(options.drumDiaMm) : null;
  state.drumDiaMm = requestedDrum && allowedDrums.includes(requestedDrum)
    ? requestedDrum
    : spec.drum.defaultDiaMm;

  if (options.view && ['iso', 'front', 'side', 'top', 'drum'].includes(options.view)) {
    state.view = options.view;
  }

  rebuildCurrentModel(Boolean(options.preserveCamera));
  return true;
}

function setView(viewName, instant = false) {
  const allowed = ['iso', 'front', 'side', 'top', 'drum'];
  const key = String(viewName || 'iso').toLowerCase();
  if (!allowed.includes(key) || !presetCtrl) return false;
  state.view = key;
  syncToolbarButtons();
  presetCtrl.goTo(key, instant ? 0 : 600);
  return true;
}

function setDrum(diaMm) {
  if (!state.currentSpec) return false;
  const num = Number(diaMm);
  const allowed = [state.currentSpec.drum?.defaultDiaMm, state.currentSpec.drum?.optionDiaMm].filter(Boolean);
  if (!allowed.includes(num)) return false;
  if (state.drumDiaMm === num) return true;
  state.drumDiaMm = num;
  rebuildCurrentModel(true);
  return true;
}

function toggleDim(forceVal = null) {
  state.showDim = typeof forceVal === 'boolean' ? forceVal : !state.showDim;
  updateOverlayVisibility();
  syncToolbarButtons();
  return state.showDim;
}

function toggleCallout(forceVal = null) {
  state.showCallout = typeof forceVal === 'boolean' ? forceVal : !state.showCallout;
  updateOverlayVisibility();
  syncToolbarButtons();
  return state.showCallout;
}

function toggleRope(forceVal = null) {
  state.showRope = typeof forceVal === 'boolean' ? forceVal : !state.showRope;
  if (activeBuild?.ropeGroup) {
    activeBuild.ropeGroup.visible = state.showRope;
  } else {
    rebuildCurrentModel(true);
  }
  syncToolbarButtons();
  return state.showRope;
}

function toggleWireframe(forceVal = null) {
  state.wireframe = typeof forceVal === 'boolean' ? forceVal : !state.wireframe;
  applyMaterialModes();
  syncToolbarButtons();
  return state.wireframe;
}

function toggleXray(forceVal = null) {
  state.xray = typeof forceVal === 'boolean' ? forceVal : !state.xray;
  applyMaterialModes();
  syncToolbarButtons();
  return state.xray;
}

function toggleAutoRotate(forceVal = null) {
  state.autoRotate = typeof forceVal === 'boolean' ? forceVal : !state.autoRotate;
  if (controls) controls.autoRotate = state.autoRotate;
  syncToolbarButtons();
  return state.autoRotate;
}

function getState() {
  return {
    modelId: state.currentModelId,
    drumDiaMm: state.drumDiaMm,
    view: state.view,
    showDim: state.showDim,
    showCallout: state.showCallout,
    showRope: state.showRope,
    wireframe: state.wireframe,
    xray: state.xray,
    autoRotate: state.autoRotate,
    isEmbed: state.isEmbed,
    actualDims: activeBuild?.actualDims || null,
    availableModels: Array.from(state.modelMap.keys()),
  };
}

function bindUI() {
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view, false));
  });

  document.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.toggle;
      if (k === 'dim') toggleDim();
      else if (k === 'callout') toggleCallout();
      else if (k === 'rope') toggleRope();
      else if (k === 'wireframe') toggleWireframe();
      else if (k === 'xray') toggleXray();
      else if (k === 'autorotate') toggleAutoRotate();
    });
  });

  [dom.drumBtnA, dom.drumBtnB].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', () => setDrum(Number(btn.dataset.drum)));
  });

  if (dom.calloutCardClose) {
    dom.calloutCardClose.addEventListener('click', () => renderCalloutCard(null));
  }

  // Optional parent postMessage bridge for preview.html / product modal iframes
  window.addEventListener('message', (ev) => {
    const data = ev.data;
    if (!data || typeof data !== 'object' || data.type !== 'pcw3d-cmd') return;
    if (data.action === 'loadModel') loadModel(data.model, { drumDiaMm: data.drum });
    else if (data.action === 'setView') setView(data.view, Boolean(data.instant));
    else if (data.action === 'setDrum') setDrum(data.drum);
  });
}

function animate(now) {
  rafId = requestAnimationFrame(animate);
  if (presetCtrl) presetCtrl.update(now);
  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
  if (labelRenderer && scene && camera) {
    labelRenderer.render(scene, camera);
  }
}

async function bootstrap() {
  const query = parseQueryParams();
  state.isEmbed = query.isEmbed;
  state.showDim = query.showDim;
  state.view = query.view;

  if (state.isEmbed) {
    document.body.classList.add('is-embed');
  }

  if (!supportsWebGL()) {
    showFallback(
      'WebGL 3D 가속 미지원 환경',
      '현재 브라우저 또는 기기에서 WebGL을 사용할 수 없습니다. 최신 Chrome / Safari / Edge 브라우저에서 확인해 주세요.'
    );
    return;
  }

  try {
    const res = await fetch(SPECS_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`specs-data.json HTTP ${res.status}`);
    state.specsData = await res.json();

    for (const model of state.specsData.models || []) {
      state.modelMap.set(model.id, model);
      state.aliasMap.set(model.id.toUpperCase(), model.id);
      state.aliasMap.set(model.id.toUpperCase().replace(/-/g, ''), model.id);
      for (const alias of model.aliases || []) {
        state.aliasMap.set(String(alias).toUpperCase(), model.id);
        state.aliasMap.set(String(alias).toUpperCase().replace(/-/g, ''), model.id);
      }
    }
  } catch (err) {
    showFallback('제품 제원 데이터를 불러오지 못했습니다.', String(err?.message || err));
    return;
  }

  initStudioEnvironment();
  bindUI();

  // Expose automation / parent inspection API (no user-facing export UI)
  window.__PCW3D_API__ = {
    loadModel,
    setView,
    setDrum,
    toggleDim,
    toggleCallout,
    toggleRope,
    toggleWireframe,
    toggleXray,
    toggleAutoRotate,
    getState,
  };

  loadModel(query.rawModel, {
    drumDiaMm: query.drumParsed,
    view: query.view,
    preserveCamera: false,
  });

  rafId = requestAnimationFrame(animate);
}

bootstrap();

window.addEventListener('beforeunload', () => {
  if (rafId) cancelAnimationFrame(rafId);
  if (presetCtrl) presetCtrl.dispose();
  if (controls) controls.dispose();
  if (pmremGenerator) pmremGenerator.dispose();
  if (renderer) renderer.dispose();
});
