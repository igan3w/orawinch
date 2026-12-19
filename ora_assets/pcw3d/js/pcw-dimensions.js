/**
 * 3D Dimension Lines, Drum Diameter Ring, Interactive Callouts & Camera Preset Controller
 * Uses Three.js core primitives + CSS2DRenderer labels (zero external assets).
 */
import * as THREE from 'three';
import { CSS2DObject } from '../vendor/CSS2DRenderer.js';

function createLabelEl(text, className, subtext = '') {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  if (subtext) {
    const sub = document.createElement('span');
    sub.className = 'pcw-badge-sub';
    sub.textContent = subtext;
    el.appendChild(sub);
  }
  return el;
}

function addCylinderBetween(parent, pA, pB, radius, material) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  if (len < 1e-5) return null;

  const geom = new THREE.CylinderGeometry(radius, radius, len, 10, 1);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(pA).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.renderOrder = 20;
  parent.add(mesh);
  return mesh;
}

function addArrowCone(parent, tipPos, direction, radius, height, material) {
  const geom = new THREE.ConeGeometry(radius, height, 12);
  const mesh = new THREE.Mesh(geom, material);
  const dirNorm = direction.clone().normalize();
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirNorm);
  mesh.position.copy(tipPos).addScaledVector(dirNorm, -height * 0.5);
  mesh.renderOrder = 21;
  parent.add(mesh);
  return mesh;
}

function addDoubleArrowDim(parent, p1, p2, labelText, colorHex, lineRadius, headRadius, headLen, badgeClass = 'pcw-dim-badge') {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    depthTest: false,
    transparent: true,
    opacity: 0.96,
  });

  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const dirNorm = dir.clone().normalize();

  const innerA = p1.clone().addScaledVector(dirNorm, Math.min(headLen * 0.7, len * 0.25));
  const innerB = p2.clone().addScaledVector(dirNorm, -Math.min(headLen * 0.7, len * 0.25));

  addCylinderBetween(parent, innerA, innerB, lineRadius, mat);
  addArrowCone(parent, p1, dirNorm.clone().negate(), headRadius, headLen, mat);
  addArrowCone(parent, p2, dirNorm, headRadius, headLen, mat);

  const labelEl = createLabelEl(labelText, badgeClass);
  const label = new CSS2DObject(labelEl);
  label.position.copy(p1).addScaledVector(dir, 0.5);
  parent.add(label);
  return label;
}

function addWitnessLine(parent, pFrom, pTo, radius, colorHex) {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    depthTest: false,
    transparent: true,
    opacity: 0.55,
  });
  return addCylinderBetween(parent, pFrom, pTo, radius, mat);
}

/**
 * Dispose all geometries, materials, and DOM nodes inside a Group.
 */
export function disposeOverlayGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
    if (obj.isCSS2DObject && obj.element && obj.element.parentNode) {
      obj.element.parentNode.removeChild(obj.element);
    }
  });
}

/**
 * Build 3D CAD-style L/W/H bounding dimension lines + capstan drum diameter ring.
 * Coordinates follow model scale (typically meters: 1 unit = 1 m).
 */
export function buildDimensionOverlay(box3, spec = {}, activeDrumDiaMm = null) {
  const group = new THREE.Group();
  group.name = 'pcw-dimension-overlay';

  const min = box3.min;
  const max = box3.max;
  const size = new THREE.Vector3();
  box3.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.25);

  const gap = maxDim * 0.14;
  const ext = maxDim * 0.035;
  const lineR = Math.max(0.0014, maxDim * 0.0042);
  const witR = lineR * 0.6;
  const headR = lineR * 2.9;
  const headLen = lineR * 8.2;

  const lengthMm = Math.round(spec.lengthMm ?? spec.dimensions?.lengthMm ?? size.x * 1000);
  const widthMm = Math.round(spec.widthMm ?? spec.dimensions?.widthMm ?? size.z * 1000);
  const heightMm = Math.round(spec.heightMm ?? spec.dimensions?.heightMm ?? size.y * 1000);

  // L (Length along X axis) — placed along front-bottom edge
  const lx1 = new THREE.Vector3(min.x, min.y, max.z + gap);
  const lx2 = new THREE.Vector3(max.x, min.y, max.z + gap);
  addWitnessLine(group, new THREE.Vector3(min.x, min.y, max.z), new THREE.Vector3(min.x, min.y, max.z + gap + ext), witR, 0x2563eb);
  addWitnessLine(group, new THREE.Vector3(max.x, min.y, max.z), new THREE.Vector3(max.x, min.y, max.z + gap + ext), witR, 0x2563eb);
  addDoubleArrowDim(group, lx1, lx2, `L ${lengthMm} mm`, 0x2563eb, lineR, headR, headLen, 'pcw-dim-badge pcw-dim-l');

  // W (Width along Z axis) — placed along right-bottom edge
  const wz1 = new THREE.Vector3(max.x + gap, min.y, min.z);
  const wz2 = new THREE.Vector3(max.x + gap, min.y, max.z);
  addWitnessLine(group, new THREE.Vector3(max.x, min.y, min.z), new THREE.Vector3(max.x + gap + ext, min.y, min.z), witR, 0x059669);
  addWitnessLine(group, new THREE.Vector3(max.x, min.y, max.z), new THREE.Vector3(max.x + gap + ext, min.y, max.z), witR, 0x059669);
  addDoubleArrowDim(group, wz1, wz2, `W ${widthMm} mm`, 0x059669, lineR, headR, headLen, 'pcw-dim-badge pcw-dim-w');

  // H (Height along Y axis) — placed along rear-right vertical edge
  const hy1 = new THREE.Vector3(max.x + gap, min.y, min.z - gap * 0.35);
  const hy2 = new THREE.Vector3(max.x + gap, max.y, min.z - gap * 0.35);
  addWitnessLine(group, new THREE.Vector3(max.x, min.y, min.z), new THREE.Vector3(max.x + gap + ext, min.y, min.z - gap * 0.35), witR, 0xd97706);
  addWitnessLine(group, new THREE.Vector3(max.x, max.y, min.z), new THREE.Vector3(max.x + gap + ext, max.y, min.z - gap * 0.35), witR, 0xd97706);
  addDoubleArrowDim(group, hy1, hy2, `H ${heightMm} mm`, 0xd97706, lineR, headR, headLen, 'pcw-dim-badge pcw-dim-h');

  // Capstan Drum Diameter Ring (Ø57 / Ø76 / Ø85 mm)
  const drumDiaMm = Number(activeDrumDiaMm ?? spec.standardDrumMm ?? spec.drum?.diameterMm ?? 76);
  const drumR = (drumDiaMm / 1000) * 0.5;
  const drumCenterArr = spec.drumCenter || spec.drum?.center;
  const drumCenter = Array.isArray(drumCenterArr)
    ? new THREE.Vector3(drumCenterArr[0], drumCenterArr[1], drumCenterArr[2])
    : new THREE.Vector3(min.x + size.x * 0.25, min.y + size.y * 0.45, max.z * 0.65);

  const ringGeom = new THREE.TorusGeometry(drumR + lineR * 2.2, lineR * 0.95, 12, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe11d48,
    depthTest: false,
    transparent: true,
    opacity: 0.95,
  });
  const ringMesh = new THREE.Mesh(ringGeom, ringMat);
  ringMesh.position.copy(drumCenter);
  ringMesh.renderOrder = 22;

  // Match drum orientation: default assumes drum axis along +Z; allow spec.drumAxis ('x' | 'y' | 'z')
  const drumAxis = (spec.drumAxis || spec.drum?.axis || 'z').toLowerCase();
  if (drumAxis === 'x') {
    ringMesh.rotation.y = Math.PI / 2;
  } else if (drumAxis === 'y') {
    ringMesh.rotation.x = Math.PI / 2;
  }
  group.add(ringMesh);

  // Leader line from ring outer edge outward to badge
  const ringEdge = drumCenter.clone();
  const leaderEnd = drumCenter.clone();
  if (drumAxis === 'z') {
    ringEdge.add(new THREE.Vector3(-drumR * 0.72, drumR * 0.72, 0));
    leaderEnd.add(new THREE.Vector3(-drumR - maxDim * 0.12, drumR + maxDim * 0.1, maxDim * 0.04));
  } else if (drumAxis === 'x') {
    ringEdge.add(new THREE.Vector3(0, drumR * 0.72, drumR * 0.72));
    leaderEnd.add(new THREE.Vector3(maxDim * 0.04, drumR + maxDim * 0.1, drumR + maxDim * 0.12));
  } else {
    ringEdge.add(new THREE.Vector3(-drumR * 0.72, 0, drumR * 0.72));
    leaderEnd.add(new THREE.Vector3(-drumR - maxDim * 0.12, maxDim * 0.08, drumR + maxDim * 0.1));
  }

  addCylinderBetween(group, ringEdge, leaderEnd, lineR * 0.75, ringMat);
  const drumLabel = new CSS2DObject(createLabelEl(`Ø${drumDiaMm} mm`, 'pcw-dim-badge pcw-dim-drum'));
  drumLabel.position.copy(leaderEnd);
  group.add(drumLabel);

  return group;
}

/**
 * Build interactive component callout anchors + leader lines + clickable CSS2DObject badges.
 */
export function buildCalloutOverlay(spec = {}, onSelect = null) {
  const group = new THREE.Group();
  group.name = 'pcw-callout-overlay';

  const callouts = Array.isArray(spec.callouts) ? spec.callouts : [];
  if (!callouts.length) return group;

  const anchorMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, depthTest: false });
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.75,
    depthTest: false,
  });

  const badgeElements = [];

  callouts.forEach((c, idx) => {
    const anchorArr = c.pos || c.anchor || [0, 0.15, 0];
    const offsetArr = c.offset || [0, 0.09, 0.06];
    const anchor = new THREE.Vector3(anchorArr[0], anchorArr[1], anchorArr[2]);
    const labelPos = c.labelPos
      ? new THREE.Vector3(c.labelPos[0], c.labelPos[1], c.labelPos[2])
      : anchor.clone().add(new THREE.Vector3(offsetArr[0], offsetArr[1], offsetArr[2]));

    // Anchor dot sphere
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 14, 14), anchorMat);
    dot.position.copy(anchor);
    dot.renderOrder = 25;
    group.add(dot);

    // Leader line
    addCylinderBetween(group, anchor, labelPos, 0.0011, lineMat);

    // Clickable badge
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pcw-callout-badge';
    el.dataset.calloutId = c.id || String(idx);
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'pcw-callout-title';
    titleSpan.textContent = c.label || c.title || `부품 ${idx + 1}`;
    el.appendChild(titleSpan);

    const detailText = c.detail || c.text || '';
    if (detailText) {
      const descSpan = document.createElement('span');
      descSpan.className = 'pcw-callout-detail';
      descSpan.textContent = detailText;
      el.appendChild(descSpan);
    }

    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const wasActive = el.classList.contains('is-active');
      badgeElements.forEach((b) => b.classList.remove('is-active'));
      if (!wasActive) el.classList.add('is-active');
      if (typeof onSelect === 'function') {
        onSelect(wasActive ? null : c);
      }
      window.dispatchEvent(new CustomEvent('pcw-callout-select', { detail: wasActive ? null : c }));
    });

    badgeElements.push(el);
    const label = new CSS2DObject(el);
    label.position.copy(labelPos);
    group.add(label);
  });

  return group;
}

/**
 * Smooth camera preset controller supporting: iso, front, side, top, drum.
 * Uses EaseOutCubic interpolation and stops immediately when the user drags.
 */
export class CameraPresetController {
  constructor(camera, controls, box3, spec = {}) {
    this.camera = camera;
    this.controls = controls;
    this.box3 = box3 ? box3.clone() : new THREE.Box3(new THREE.Vector3(-0.2, 0, -0.2), new THREE.Vector3(0.2, 0.3, 0.2));
    this.spec = spec;

    this._anim = null;
    this._onUserStart = () => {
      this.cancel();
    };
    if (this.controls && typeof this.controls.addEventListener === 'function') {
      this.controls.addEventListener('start', this._onUserStart);
    }
  }

  setTargetBounds(box3, spec = null) {
    if (box3) this.box3 = box3.clone();
    if (spec) this.spec = spec;
  }

  cancel() {
    this._anim = null;
  }

  getPresetPose(presetName) {
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.box3.getCenter(center);
    this.box3.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.25);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov || 40);
    const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 2.15;

    const drumCenterArr = this.spec.drumCenter || this.spec.drum?.center;
    const drumTarget = Array.isArray(drumCenterArr)
      ? new THREE.Vector3(drumCenterArr[0], drumCenterArr[1], drumCenterArr[2])
      : new THREE.Vector3(center.x - size.x * 0.2, center.y, center.z + size.z * 0.25);

    switch (presetName) {
      case 'front':
        return {
          position: new THREE.Vector3(center.x, center.y + size.y * 0.08, center.z + dist),
          target: center,
        };
      case 'side':
        return {
          position: new THREE.Vector3(center.x + dist, center.y + size.y * 0.08, center.z),
          target: center,
        };
      case 'top':
        return {
          position: new THREE.Vector3(center.x, center.y + dist * 1.05, center.z + 0.001),
          target: center,
        };
      case 'drum':
        return {
          position: drumTarget.clone().add(new THREE.Vector3(-maxDim * 0.48, maxDim * 0.34, maxDim * 0.85)),
          target: drumTarget,
        };
      case 'iso':
      default:
        return {
          position: center.clone().add(new THREE.Vector3(dist * 0.72, dist * 0.5, dist * 0.82)),
          target: center,
        };
    }
  }

  goTo(presetName = 'iso', durationMs = 650) {
    const pose = this.getPresetPose(presetName);
    if (durationMs <= 0) {
      this.camera.position.copy(pose.position);
      this.controls.target.copy(pose.target);
      this.controls.update();
      this._anim = null;
      return;
    }
    this._anim = {
      startTime: performance.now(),
      durationMs,
      fromPos: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      toPos: pose.position,
      toTarget: pose.target,
    };
  }

  update(now = performance.now()) {
    if (!this._anim) return false;
    const { startTime, durationMs, fromPos, fromTarget, toPos, toTarget } = this._anim;
    const t = Math.min(1, Math.max(0, (now - startTime) / durationMs));
    // EaseOutCubic
    const ease = 1 - Math.pow(1 - t, 3);

    this.camera.position.lerpVectors(fromPos, toPos, ease);
    this.controls.target.lerpVectors(fromTarget, toTarget, ease);
    this.controls.update();

    if (t >= 1) {
      this._anim = null;
    }
    return true;
  }

  dispose() {
    this.cancel();
    if (this.controls && typeof this.controls.removeEventListener === 'function') {
      this.controls.removeEventListener('start', this._onUserStart);
    }
  }
}
