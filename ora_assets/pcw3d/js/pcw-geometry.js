/**
 * High-detail procedural CAD-grade 3D geometry builder for Portable Winch PCW series.
 * Models: PCW-3000, PCW-3000LI, PCW-4000, PCW-4500, PCW-5000, PCW-5000HS.
 *
 * Coordinate system (right-handed, 1 unit = 1 mm):
 *   Y = 0 : floor plane (bottom of rubber feet / base skid)
 *   +X    : front (rope entry / load direction)
 *   -X    : rear (anchor hooks / fixed point)
 *   +Y    : up (carry handle / top fuel tank)
 *   +Z    : right (gearbox & protruding capstan drum)
 *   -Z    : left (engine / battery housing)
 */
import * as THREE from 'three';
import {
  createCastAluminium,
  createMachinedSteel,
  createPowderCoat,
  createEnginePlastic,
  createTranslucentTank,
  createRubber,
  createBraidedRope,
  createNameplateTexture,
} from './materials.js';

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

function makeMesh(geom, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

function makeHexBoltInstances(positions, normals, radius, height, mat) {
  const geo = new THREE.CylinderGeometry(radius, radius * 1.08, height, 6);
  const inst = new THREE.InstancedMesh(geo, mat, positions.length);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  for (let i = 0; i < positions.length; i++) {
    dummy.position.copy(positions[i]);
    const n = normals[i].clone().normalize();
    q.setFromUnitVectors(up, n);
    dummy.quaternion.copy(q);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

function createExtrudedRoundedShape(points, radius = 0) {
  const shape = new THREE.Shape();
  if (radius <= 0 || points.length < 3) {
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], points[i][1]);
    }
    shape.closePath();
    return shape;
  }
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];
    const v1 = new THREE.Vector2(prev[0] - curr[0], prev[1] - curr[1]);
    const v2 = new THREE.Vector2(next[0] - curr[0], next[1] - curr[1]);
    const l1 = v1.length();
    const l2 = v2.length();
    const r = Math.min(radius, l1 * 0.4, l2 * 0.4);
    v1.normalize().multiplyScalar(r);
    v2.normalize().multiplyScalar(r);
    const p1x = curr[0] + v1.x;
    const p1y = curr[1] + v1.y;
    const p2x = curr[0] + v2.x;
    const p2y = curr[1] + v2.y;
    if (i === 0) {
      shape.moveTo(p1x, p1y);
    } else {
      shape.lineTo(p1x, p1y);
    }
    shape.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  shape.closePath();
  return shape;
}

// ---------------------------------------------------------------------------
// Material kit per model
// ---------------------------------------------------------------------------

function createModelMaterials(spec) {
  const v = spec.visual || {};
  return {
    gearbox: createCastAluminium(v.gearbox || 0xc5c9ce),
    drum: createMachinedSteel(v.drumMetal || 0xdfe3e8),
    steel: createMachinedSteel(0xd0d5dc),
    stainless: new THREE.MeshStandardMaterial({
      color: 0xcbd2d9,
      metalness: 0.9,
      roughness: 0.26,
      envMapIntensity: 1.2,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x2a2f36,
      metalness: 0.78,
      roughness: 0.44,
    }),
    boltZn: new THREE.MeshStandardMaterial({
      color: 0xbac2cb,
      metalness: 0.88,
      roughness: 0.28,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: v.ropeGuidePulley || 0xc8a972,
      metalness: 0.9,
      roughness: 0.24,
      envMapIntensity: 1.25,
    }),
    engineRed: createEnginePlastic(v.engineCover || 0xb91c28),
    hookRed: createPowderCoat(v.anchorHook || 0xd62828),
    switchRed: createEnginePlastic(0xd3202e),
    blackPlastic: createPowderCoat(v.frame || 0x1e2124),
    handleRubber: createRubber(v.handle || 0x191c20),
    rubber: createRubber(0x16181c),
    fuelTank:
      spec.powerType === 'honda-gxh50'
        ? createPowderCoat(0x1d2024)
        : createTranslucentTank(v.fuelTank || 0xedeae0),
    batteryBody: createPowderCoat(0x23272c),
    batteryGreen: createEnginePlastic(0x76b82a),
    clearPoly: new THREE.MeshPhysicalMaterial({
      color: 0xeef4fa,
      metalness: 0.0,
      roughness: 0.08,
      transparent: true,
      opacity: 0.36,
      transmission: 0.65,
      ior: 1.56,
      thickness: 3.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x22c55e,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    }),
    rope: createBraidedRope(18, 2),
    warningYellow: new THREE.MeshStandardMaterial({
      color: 0xf2c922,
      roughness: 0.45,
      metalness: 0.02,
    }),
  };
}

// ---------------------------------------------------------------------------
// 1. Capstan drum (LatheGeometry, 64 segs) + center bolt + keeper plate
// ---------------------------------------------------------------------------

function buildCapstanDrum(diaMm, widthMm, mats) {
  const drumGroup = new THREE.Group();
  drumGroup.name = 'CapstanDrumGroup';

  const rWaist = diaMm / 2;
  const rInnerFlange = rWaist + (diaMm >= 80 ? 15 : 14);
  const rOuterLip = rWaist + (diaMm >= 80 ? 20 : 18);
  const halfW = widthMm / 2;

  // Profile along local Y axis (0 = inner gearbox face, widthMm = outer face)
  // Smooth hyperbolic hourglass waist for realistic capstan rope wrap grip.
  const pts = [];
  // Inner shaft boss recess
  pts.push(new THREE.Vector2(9.5, 0));
  pts.push(new THREE.Vector2(rInnerFlange - 4, 0));
  pts.push(new THREE.Vector2(rInnerFlange, 2.5));
  pts.push(new THREE.Vector2(rInnerFlange, 7.0));
  pts.push(new THREE.Vector2(rWaist + 5.5, 11.5));

  const waistSamples = 18;
  const yStart = 12.0;
  const yEnd = widthMm - 11.0;
  for (let i = 0; i <= waistSamples; i++) {
    const t = i / waistSamples;
    const u = (t - 0.5) * 2; // -1..1
    const y = yStart + t * (yEnd - yStart);
    // Hyperbolic concave waist
    const flare = (Math.cosh(u * 1.45) - 1) / (Math.cosh(1.45) - 1);
    const r = rWaist + flare * 3.8;
    pts.push(new THREE.Vector2(r, y));
  }

  // Outer flared safety flange + chamfered lip
  pts.push(new THREE.Vector2(rWaist + 7.5, widthMm - 7.5));
  pts.push(new THREE.Vector2(rOuterLip - 1.5, widthMm - 2.8));
  pts.push(new THREE.Vector2(rOuterLip, widthMm - 0.5));
  pts.push(new THREE.Vector2(rOuterLip - 1.8, widthMm + 1.8));
  // Outer recessed pocket
  pts.push(new THREE.Vector2(rWaist + 1.0, widthMm - 2.2));
  pts.push(new THREE.Vector2(rWaist - 8.5, widthMm - 16.0));
  pts.push(new THREE.Vector2(15.5, widthMm - 19.5));
  pts.push(new THREE.Vector2(15.5, widthMm - 24.0));
  pts.push(new THREE.Vector2(9.5, widthMm - 24.0));
  pts.push(new THREE.Vector2(9.5, 0));

  const latheGeo = new THREE.LatheGeometry(pts, 64);
  // Rotate so drum axis protrudes along +Z
  latheGeo.rotateX(Math.PI / 2);
  const drumMesh = makeMesh(latheGeo, mats.drum);
  drumMesh.name = 'CapstanDrumBody';
  drumGroup.add(drumMesh);

  // Center washer & M10 socket cap bolt
  const washer = makeMesh(new THREE.CylinderGeometry(14, 14, 3.5, 32), mats.steel);
  washer.rotation.x = Math.PI / 2;
  washer.position.z = widthMm - 21.5;
  drumGroup.add(washer);

  const bolt = makeMesh(new THREE.CylinderGeometry(7.2, 7.2, 9.0, 24), mats.darkMetal);
  bolt.rotation.x = Math.PI / 2;
  bolt.position.z = widthMm - 18.0;
  drumGroup.add(bolt);

  // Inner recessed hex socket
  const hexSocket = makeMesh(new THREE.CylinderGeometry(4.0, 4.0, 2.0, 6), mats.rubber);
  hexSocket.rotation.x = Math.PI / 2;
  hexSocket.position.z = widthMm - 13.8;
  drumGroup.add(hexSocket);

  // Subtle machined key ring groove at rear base
  const collar = makeMesh(new THREE.CylinderGeometry(rInnerFlange - 6, rInnerFlange - 4, 6, 40), mats.darkMetal);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = -1.5;
  drumGroup.add(collar);

  return { drumGroup, rWaist, rOuterLip, widthMm, halfW };
}

// ---------------------------------------------------------------------------
// 2. Braided rope helical wraps around drum (TubeGeometry)
// ---------------------------------------------------------------------------

function buildBraidedRopeWrap(drumWorldPos, rWaist, widthMm, ropeDiaMm, mats, entryType) {
  const ropeGroup = new THREE.Group();
  ropeGroup.name = 'RopeGroup';

  const rRope = ropeDiaMm / 2;
  const rPath = rWaist + rRope * 0.92;
  const turns = 3.5;
  const zInner = drumWorldPos.z + 13.5;
  const zOuter = drumWorldPos.z + widthMm - 12.5;
  const pts = [];

  // Incoming lead from front (+X) into bottom/side of drum
  const entryX = entryType === 'pulley' ? drumWorldPos.x + 175 : drumWorldPos.x + 150;
  pts.push(new THREE.Vector3(entryX, drumWorldPos.y - rPath * 0.55 - 12, zInner - 4));
  pts.push(new THREE.Vector3(drumWorldPos.x + 95, drumWorldPos.y - rPath * 0.85, zInner - 1));
  pts.push(new THREE.Vector3(drumWorldPos.x + rPath * 0.72, drumWorldPos.y - rPath * 0.95, zInner));

  // 3.5 helical turns tightly seated on the concave drum waist
  const samples = 112;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = -Math.PI * 0.5 + t * turns * Math.PI * 2;
    const z = zInner + t * (zOuter - zInner);
    const u = (t - 0.5) * 2;
    const waistOffset = ((Math.cosh(u * 1.4) - 1) / (Math.cosh(1.4) - 1)) * 3.0;
    const r = rPath + waistOffset;
    pts.push(new THREE.Vector3(
      drumWorldPos.x + Math.cos(angle) * r,
      drumWorldPos.y + Math.sin(angle) * r,
      z
    ));
  }

  // Exit tail toward rear-upward operator side (-X)
  const lastAngle = -Math.PI * 0.5 + turns * Math.PI * 2;
  pts.push(new THREE.Vector3(
    drumWorldPos.x + Math.cos(lastAngle) * (rPath + 16),
    drumWorldPos.y + Math.sin(lastAngle) * (rPath + 10) + 18,
    zOuter + 24
  ));
  pts.push(new THREE.Vector3(
    drumWorldPos.x - 115,
    drumWorldPos.y + 42,
    zOuter + 64
  ));

  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 180, rRope, 12, false);
  const ropeMesh = makeMesh(tubeGeo, mats.rope, true, true);
  ropeMesh.name = 'BraidedRope';
  ropeGroup.add(ropeMesh);

  return ropeGroup;
}

// ---------------------------------------------------------------------------
// 3. Red forged J-anchor hook with stamped stainless safety latch
// ---------------------------------------------------------------------------

function buildAnchorHook(scale, mats) {
  const g = new THREE.Group();

  // Boss ring collar
  const eye = makeMesh(new THREE.TorusGeometry(13 * scale, 5.2 * scale, 12, 24), mats.hookRed);
  eye.rotation.y = Math.PI / 2;
  g.add(eye);

  // J-hook curved spine via CatmullRomCurve3 + TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -13 * scale, 0),
    new THREE.Vector3(-4 * scale, -28 * scale, 0),
    new THREE.Vector3(-13 * scale, -47 * scale, 0),
    new THREE.Vector3(-8 * scale, -64 * scale, 0),
    new THREE.Vector3(10 * scale, -68 * scale, 0),
    new THREE.Vector3(24 * scale, -56 * scale, 0),
    new THREE.Vector3(28 * scale, -42 * scale, 0),
  ]);
  const spineGeo = new THREE.TubeGeometry(curve, 28, 6.2 * scale, 12, false);
  g.add(makeMesh(spineGeo, mats.hookRed));

  // Tapered hook tip cone
  const tip = makeMesh(new THREE.ConeGeometry(5.8 * scale, 12 * scale, 10), mats.hookRed);
  tip.position.set(29.5 * scale, -37.5 * scale, 0);
  tip.rotation.z = -0.35;
  g.add(tip);

  // Stamped silver safety latch gate
  const latch = makeMesh(
    new THREE.BoxGeometry(3.2 * scale, 28 * scale, 10 * scale),
    mats.stainless
  );
  latch.position.set(16.5 * scale, -29 * scale, 0);
  latch.rotation.z = 0.56;
  g.add(latch);

  // Pivot pin
  const pin = makeMesh(new THREE.CylinderGeometry(2.6 * scale, 2.6 * scale, 13 * scale, 10), mats.boltZn);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(7.5 * scale, -18 * scale, 0);
  g.add(pin);

  return g;
}

// ---------------------------------------------------------------------------
// 4. Die-cast aluminium gearbox + cast ribs + bolts + oil plugs + nameplate
// ---------------------------------------------------------------------------

function buildGearbox(spec, mats) {
  const is5000 = spec.powerType === 'honda-gxh50';
  const is4000 = spec.powerType === 'honda-gx50';
  const is4500 = spec.powerType === 'maruyama-cer500w';
  const g = new THREE.Group();
  g.name = 'GearboxGroup';

  // Profile in XY plane, extruded along Z from z=0 to z=gbDepth
  const gbDepth = is5000 ? 78 : is4500 ? 74 : is4000 ? 72 : 68;
  let outline;
  if (is5000) {
    // High-profile triangular casting matching eng_pcw5000.jpg
    outline = [
      [-108, 42],
      [-55, 28],
      [62, 28],
      [126, 72],
      [130, 118],
      [82, 185],
      [18, 282],
      [-16, 282],
      [-86, 182],
      [-124, 108],
    ];
  } else if (is4500) {
    outline = [
      [-115, 38],
      [-48, 24],
      [68, 24],
      [112, 68],
      [112, 138],
      [66, 206],
      [-12, 214],
      [-82, 184],
      [-122, 112],
    ];
  } else if (is4000) {
    outline = [
      [-112, 36],
      [-45, 22],
      [72, 22],
      [114, 66],
      [108, 146],
      [56, 208],
      [-18, 212],
      [-82, 178],
      [-120, 108],
    ];
  } else {
    // Compact rounded-teardrop (PCW-3000 / PCW-3000LI)
    outline = [
      [-98, 36],
      [-42, 24],
      [62, 24],
      [104, 66],
      [102, 132],
      [54, 194],
      [-14, 202],
      [-74, 172],
      [-106, 106],
    ];
  }

  const shape = createExtrudedRoundedShape(outline, is5000 ? 22 : 28);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: gbDepth,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 6.5,
    bevelThickness: 6.5,
  });
  const bodyMesh = makeMesh(bodyGeo, mats.gearbox);
  g.add(bodyMesh);

  // Raised machined bearing boss ring where capstan drum exits
  const drumCenterX = is5000 ? 32 : 24;
  const drumCenterY = is5000 ? 112 : 104;
  const bossR = is5000 ? 48 : 42;
  const boss = makeMesh(new THREE.CylinderGeometry(bossR, bossR + 5, 16, 40), mats.gearbox);
  boss.rotation.x = Math.PI / 2;
  boss.position.set(drumCenterX, drumCenterY, gbDepth + 7);
  g.add(boss);

  // Cast stiffening gusset ribs on the outer (+Z) face
  const ribData = is5000
    ? [
        { x: -64, y: 112, len: 58, rotZ: 0.25 },
        { x: -62, y: 92, len: 56, rotZ: -0.25 },
        { x: -16, y: 196, len: 62, rotZ: 1.4 },
      ]
    : [
        { x: -50, y: 112, len: 48, rotZ: 0.12 },
        { x: -45, y: 84, len: 46, rotZ: -0.18 },
      ];
  for (const r of ribData) {
    const rib = makeMesh(new THREE.BoxGeometry(r.len, 8, 9), mats.gearbox);
    rib.position.set(r.x, r.y, gbDepth + 6.5);
    rib.rotation.z = r.rotZ;
    g.add(rib);
  }

  // Rear protruding cast anchor cross-boss (-X) for dual red J-anchor hooks
  const anchorBossX = is5000 ? -128 : is4500 ? -124 : is4000 ? -118 : -106;
  const anchorBossY = is5000 ? 96 : 92;
  const anchorSpan = is5000 ? 120 : 102;
  const anchorBar = makeMesh(new THREE.CylinderGeometry(19, 21, anchorSpan, 24), mats.gearbox);
  anchorBar.rotation.x = Math.PI / 2;
  anchorBar.position.set(anchorBossX, anchorBossY, gbDepth - 10);
  g.add(anchorBar);

  // Through-bolt caps on both sides of the anchor cross-boss
  for (const s of [-1, 1]) {
    const cap = makeMesh(new THREE.CylinderGeometry(10.5, 10.5, 9, 6), mats.boltZn);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(anchorBossX, anchorBossY, gbDepth - 10 + s * (anchorSpan / 2 + 4));
    g.add(cap);
  }

  // Perimeter M6/M8 hex flange bolts via InstancedMesh
  const boltPositions = [];
  const boltNormals = [];
  const boltRing = is5000
    ? [
        [-82, 72], [-44, 38], [16, 36], [84, 54], [116, 106],
        [78, 168], [26, 240], [-14, 260], [-66, 174], [-96, 118],
      ]
    : [
        [-78, 66], [-32, 34], [26, 34], [78, 56], [94, 110],
        [68, 166], [8, 188], [-58, 164], [-88, 112],
      ];
  for (const [bx, by] of boltRing) {
    boltPositions.push(new THREE.Vector3(bx, by, gbDepth + 7.5));
    boltNormals.push(new THREE.Vector3(0, 0, 1));
  }
  const bolts = makeHexBoltInstances(boltPositions, boltNormals, 4.6, 7.0, mats.boltZn);
  bolts.name = 'GearboxPerimeterBolts';
  g.add(bolts);

  // Oil fill & drain plugs
  const oilDrain = makeMesh(new THREE.CylinderGeometry(6.5, 6.5, 8, 6), mats.steel);
  oilDrain.rotation.x = Math.PI / 2;
  oilDrain.position.set(-22, 76, gbDepth + 7.5);
  g.add(oilDrain);

  const oilFill = makeMesh(new THREE.CylinderGeometry(7.2, 7.2, 9, 6), mats.darkMetal);
  oilFill.rotation.x = Math.PI / 2;
  oilFill.position.set(-18, 166, gbDepth + 7.5);
  g.add(oilFill);

  // Rope keeper block mounted at 12 o'clock on the drum inner face
  const keeper = makeMesh(new THREE.BoxGeometry(36, 42, 16), mats.stainless);
  keeper.position.set(drumCenterX, drumCenterY + bossR + 6, gbDepth + 18);
  g.add(keeper);

  const kBolts = [
    new THREE.Vector3(drumCenterX - 9, drumCenterY + bossR + 18, gbDepth + 26.5),
    new THREE.Vector3(drumCenterX + 9, drumCenterY + bossR + 18, gbDepth + 26.5),
  ];
  g.add(makeHexBoltInstances(kBolts, [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)], 3.2, 4.5, mats.boltZn));

  // Industrial nameplate decal on front-outer curved flange or flat face
  const plateTex = createNameplateTexture(
    spec.id || 'PCW',
    spec.powerType === 'bldc-82v' ? '80/82V BRUSHLESS' : `${spec.gearRatio || ''}`,
    `${spec.pullSingleKg || 1000} kg · ${spec.weightKg || 10} kg`
  );
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.35,
    metalness: 0.35,
  });
  const plateW = is5000 ? 78 : 74;
  const plateH = is5000 ? 34 : 32;
  const plate = makeMesh(new THREE.PlaneGeometry(plateW, plateH), plateMat, false, false);
  plate.position.set(is5000 ? -36 : -28, is5000 ? 148 : 132, gbDepth + 7.1);
  g.add(plate);

  // Upper side warning decal strip on front rim (+X)
  const warnStrip = makeMesh(new THREE.BoxGeometry(22, 62, 44), mats.warningYellow, false, false);
  warnStrip.position.set(is5000 ? 52 : 72, is5000 ? 202 : 162, gbDepth * 0.52);
  warnStrip.rotation.z = is5000 ? 0.62 : 0.66;
  warnStrip.visible = !is5000;
  g.add(warnStrip);

  // Cast coupling flange linking gearbox to engine / motor on -Z side
  const coupler = makeMesh(new THREE.CylinderGeometry(58, 66, 22, 32), mats.gearbox);
  coupler.rotation.x = Math.PI / 2;
  coupler.position.set(is5000 ? -8 : 0, is5000 ? 116 : 112, -10);
  g.add(coupler);

  // Return anchors & drum socket coordinates
  return {
    group: g,
    gbDepth,
    drumAttach: new THREE.Vector3(drumCenterX, drumCenterY, gbDepth + 14),
    anchorBoss: new THREE.Vector3(anchorBossX, anchorBossY, gbDepth - 10),
    anchorSpan,
  };
}

// ---------------------------------------------------------------------------
// 5. Base frame / stainless U-skid & 4 rubber vibration feet
// ---------------------------------------------------------------------------

function buildBaseFrameAndFeet(spec, gbInfo, mats) {
  const g = new THREE.Group();
  g.name = 'BaseAndFeetGroup';

  const is5000 = spec.powerType === 'honda-gxh50';
  const skidL = is5000 ? 245 : 210;
  const skidW = is5000 ? 235 : 196;
  const skidCenterX = 0;
  const skidCenterZ = is5000 ? -46 : -32;

  // Flat stainless skid plate
  const plate = makeMesh(new THREE.BoxGeometry(skidL, 5, skidW), mats.stainless);
  plate.position.set(skidCenterX, 14.5, skidCenterZ);
  g.add(plate);

  // Upturned side lip on +Z gearbox side
  const lipR = makeMesh(new THREE.BoxGeometry(is5000 ? 116 : 104, is5000 ? 44 : 40, 4.5), mats.stainless);
  lipR.position.set(is5000 ? 18 : 16, is5000 ? 34 : 32, gbInfo.gbDepth + 4);
  g.add(lipR);

  // Upturned protective lip on -Z engine side (prominent on PCW5000 all-angles photo)
  if (is5000) {
    const lipL = makeMesh(new THREE.BoxGeometry(110, 62, 4.5), mats.stainless);
    lipL.position.set(-14, 44, skidCenterZ - skidW / 2 + 2);
    g.add(lipL);
  }

  // 4 vulcanized rubber vibration isolation feet (bottom exactly at Y=0)
  const fx = skidL / 2 - 26;
  const fz = skidW / 2 - 24;
  const footCoords = [
    [skidCenterX - fx, skidCenterZ - fz],
    [skidCenterX + fx, skidCenterZ - fz],
    [skidCenterX - fx, skidCenterZ + fz],
    [skidCenterX + fx, skidCenterZ + fz],
  ];
  for (const [x, z] of footCoords) {
    const foot = makeMesh(new THREE.CylinderGeometry(14, 17, 12.5, 20), mats.rubber);
    foot.position.set(x, 6.25, z);
    g.add(foot);
    const washer = makeMesh(new THREE.CylinderGeometry(12, 12, 2.2, 16), mats.boltZn);
    washer.position.set(x, 12.8, z);
    g.add(washer);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 6. Rope entry guides / brass pulley / PCS brake mechanisms
// ---------------------------------------------------------------------------

function buildRopeEntryAndBrake(spec, gbInfo, mats) {
  const g = new THREE.Group();
  g.name = 'RopeEntryAndBrakeGroup';

  const { drumAttach, gbDepth } = gbInfo;
  const is5000 = spec.powerType === 'honda-gxh50';
  const is4000 = spec.powerType === 'honda-gx50';
  const is4500 = spec.powerType === 'maruyama-cer500w';
  const isLi = spec.powerType === 'bldc-82v';

  // Upper L-shaped stainless wire rope guide (PCW-3000, PCW-3000LI, PCW-5000)
  if (!is4000 && !is4500) {
    const topGuideCurve = is5000
      ? new THREE.CatmullRomCurve3([
          new THREE.Vector3(drumAttach.x - 10, 224, gbDepth + 4),
          new THREE.Vector3(drumAttach.x - 10, 232, gbDepth + 40),
          new THREE.Vector3(drumAttach.x + 28, 232, gbDepth + 44),
          new THREE.Vector3(drumAttach.x + 36, 224, gbDepth + 12),
        ])
      : new THREE.CatmullRomCurve3([
          new THREE.Vector3(drumAttach.x - 6, 188, gbDepth + 4),
          new THREE.Vector3(drumAttach.x - 4, 212, gbDepth + 8),
          new THREE.Vector3(drumAttach.x + 42, 218, gbDepth + 14),
          new THREE.Vector3(drumAttach.x + 56, 216, gbDepth + 42),
        ]);
    g.add(makeMesh(new THREE.TubeGeometry(topGuideCurve, 28, 4.2, 10, false), mats.stainless));
  }

  // Front rope entry hardware
  if (is5000) {
    // Rotating brass/bronze entry pulley + shoulder bolt + curved wire hook
    const px = drumAttach.x + 114;
    const py = drumAttach.y - 6;
    const pz = gbDepth + 24;

    const bracket = makeMesh(new THREE.BoxGeometry(36, 26, 28), mats.gearbox);
    bracket.position.set(px - 18, py, pz - 16);
    g.add(bracket);

    const sheavePts = [
      new THREE.Vector2(8, -14),
      new THREE.Vector2(24, -14),
      new THREE.Vector2(24, -10),
      new THREE.Vector2(17, -4),
      new THREE.Vector2(17, 4),
      new THREE.Vector2(24, 10),
      new THREE.Vector2(24, 14),
      new THREE.Vector2(8, 14),
    ];
    const sheaveGeo = new THREE.LatheGeometry(sheavePts, 36);
    sheaveGeo.rotateX(Math.PI / 2);
    const sheave = makeMesh(sheaveGeo, mats.brass);
    sheave.position.set(px, py, pz);
    sheave.name = 'BrassEntryPulley';
    g.add(sheave);

    const shoulderBolt = makeMesh(new THREE.CylinderGeometry(8.5, 8.5, 36, 6), mats.boltZn);
    shoulderBolt.rotation.x = Math.PI / 2;
    shoulderBolt.position.set(px, py, pz + 2);
    g.add(shoulderBolt);

    const entryWire = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + 6, py - 24, pz - 10),
      new THREE.Vector3(px + 28, py - 10, pz + 8),
      new THREE.Vector3(px + 32, py + 24, pz + 18),
      new THREE.Vector3(px + 18, py + 38, pz + 16),
    ]);
    g.add(makeMesh(new THREE.TubeGeometry(entryWire, 24, 4.2, 10, false), mats.stainless));
  } else {
    // PCW-3000 / 3000LI / 4000 / 4500 front stainless wire rope entry hook/loop
    const loopCurve = isLi
      ? new THREE.CatmullRomCurve3([
          new THREE.Vector3(100, 62, gbDepth + 8),
          new THREE.Vector3(128, 48, gbDepth + 24),
          new THREE.Vector3(134, 72, gbDepth + 32),
          new THREE.Vector3(114, 84, gbDepth + 14),
        ])
      : new THREE.CatmullRomCurve3([
          new THREE.Vector3(98, 66, gbDepth + 6),
          new THREE.Vector3(124, 52, gbDepth + 18),
          new THREE.Vector3(114, 24, gbDepth + 30),
          new THREE.Vector3(102, 42, gbDepth + 26),
        ]);
    g.add(makeMesh(new THREE.TubeGeometry(loopCurve, 28, 4.0, 10, false), mats.stainless));

    const retainerBoss = makeMesh(new THREE.CylinderGeometry(11, 12, 14, 16), is4000 ? mats.darkMetal : mats.gearbox);
    retainerBoss.rotation.x = Math.PI / 2;
    retainerBoss.position.set(96, 66, gbDepth + 8);
    g.add(retainerBoss);
    const rBolt = makeMesh(new THREE.CylinderGeometry(5.5, 5.5, 18, 6), mats.boltZn);
    rBolt.rotation.x = Math.PI / 2;
    rBolt.position.set(96, 66, gbDepth + 10);
    g.add(rBolt);
  }

  // PCW-4000 signature PCS (Progress Capture System): dual knurled rollers + guide pulley + throttle cable
  if (is4000) {
    const pcs = new THREE.Group();
    pcs.name = 'ProgressCaptureSystem';
    pcs.position.set(-48, 206, gbDepth + 18);

    // Side plates
    const plateShape = createExtrudedRoundedShape(
      [[-32, -20], [34, -22], [38, 12], [6, 54], [-18, 52], [-36, 10]],
      8
    );
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 5.5,
      bevelEnabled: true,
      bevelSize: 1.0,
      bevelThickness: 1.0,
      bevelSegments: 2,
    });
    const pBack = makeMesh(plateGeo, mats.stainless);
    pBack.position.z = -18;
    pcs.add(pBack);
    const pFront = makeMesh(plateGeo, mats.stainless);
    pFront.position.z = 16;
    pcs.add(pFront);

    // Dual knurled cam cleat rollers
    for (const rx of [-12, 14]) {
      const roller = makeMesh(new THREE.CylinderGeometry(13.5, 13.5, 30, 18), mats.steel);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(rx, -4, 2);
      pcs.add(roller);
      // Knurled ribs
      for (let k = -10; k <= 10; k += 5) {
        const ring = makeMesh(new THREE.TorusGeometry(14.0, 1.3, 6, 18), mats.darkMetal);
        ring.position.set(rx, -4, 2 + k);
        pcs.add(ring);
      }
      const axle = makeMesh(new THREE.CylinderGeometry(5.5, 5.5, 42, 12), mats.boltZn);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(rx, -4, 2);
      pcs.add(axle);
    }

    // Upper grooved guide pulley
    const topPulleyPts = [
      new THREE.Vector2(5, -10),
      new THREE.Vector2(17, -10),
      new THREE.Vector2(17, -6),
      new THREE.Vector2(11, 0),
      new THREE.Vector2(17, 6),
      new THREE.Vector2(17, 10),
      new THREE.Vector2(5, 10),
    ];
    const tpGeo = new THREE.LatheGeometry(topPulleyPts, 28);
    tpGeo.rotateX(Math.PI / 2);
    const topPulley = makeMesh(tpGeo, mats.stainless);
    topPulley.position.set(-4, 38, 2);
    pcs.add(topPulley);

    // Stainless guide wire loop
    const wire = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-24, 16, 22),
      new THREE.Vector3(24, 16, 22),
      new THREE.Vector3(38, 12, 6),
    ]);
    pcs.add(makeMesh(new THREE.TubeGeometry(wire, 18, 3.0, 8, false), mats.stainless));

    g.add(pcs);

    // Throttle cable curving from PCS bracket back to GX50 carburetor
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12, 224, gbDepth + 8),
      new THREE.Vector3(24, 212, gbDepth - 10),
      new THREE.Vector3(58, 184, -46),
      new THREE.Vector3(74, 174, -84),
    ]);
    g.add(makeMesh(new THREE.TubeGeometry(cableCurve, 28, 3.0, 8, false), mats.rubber));
  }

  // PCW-4500 brushed stainless rope-grip brake bracket above drum
  if (is4500) {
    const rg = new THREE.Group();
    rg.name = 'Pcw4500RopeGrip';
    rg.position.set(drumAttach.x + 28, 212, gbDepth + 20);

    const sideShape = createExtrudedRoundedShape(
      [[-28, -24], [32, -24], [38, 18], [10, 62], [-20, 56], [-34, 8]],
      6
    );
    const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
      depth: 6,
      bevelEnabled: true,
      bevelSize: 1.0,
      bevelThickness: 1.0,
      bevelSegments: 2,
    });
    const b1 = makeMesh(sideGeo, mats.stainless);
    b1.position.z = -18;
    rg.add(b1);
    const b2 = makeMesh(sideGeo, mats.stainless);
    b2.position.z = 16;
    rg.add(b2);

    // Pivoting jaw & cross pins
    const jaw = makeMesh(new THREE.BoxGeometry(22, 46, 22), mats.gearbox);
    jaw.position.set(2, 6, 2);
    jaw.rotation.z = -0.22;
    rg.add(jaw);

    const pinPos = [
      new THREE.Vector3(-18, -12, 2),
      new THREE.Vector3(20, -12, 2),
      new THREE.Vector3(-10, 18, 2),
      new THREE.Vector3(18, 20, 2),
      new THREE.Vector3(4, 48, 2),
    ];
    for (const pp of pinPos) {
      const p = makeMesh(new THREE.CylinderGeometry(5.5, 5.5, 42, 12), mats.boltZn);
      p.rotation.x = Math.PI / 2;
      p.position.copy(pp);
      rg.add(p);
    }

    g.add(rg);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 7. Carry handles
// ---------------------------------------------------------------------------

function buildCarryHandle(spec, gbInfo, mats) {
  const g = new THREE.Group();
  g.name = 'CarryHandleGroup';
  const style = (spec.visual && spec.visual.handleStyle) || 'curved-tube-top';

  if (style === 'straight-bar-apex') {
    // PCW-5000 / 5000HS: straight black rubber grip projecting from triangular apex toward +Z
    const mount = makeMesh(new THREE.CylinderGeometry(18, 22, 24, 24), mats.gearbox);
    mount.rotation.x = Math.PI / 2;
    mount.position.set(2, 272, gbInfo.gbDepth + 4);
    g.add(mount);

    const grip = makeMesh(new THREE.CylinderGeometry(15.5, 16.5, 92, 24), mats.handleRubber);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(2, 272, gbInfo.gbDepth + 56);
    g.add(grip);

    // Molded grip ribs
    for (let z = -34; z <= 34; z += 7) {
      const rib = makeMesh(new THREE.TorusGeometry(16.2, 1.4, 6, 20), mats.rubber);
      rib.position.set(2, 272, gbInfo.gbDepth + 56 + z);
      g.add(rib);
    }
    const endCap = makeMesh(new THREE.SphereGeometry(15.5, 20, 12), mats.handleRubber);
    endCap.scale.set(1, 1, 0.35);
    endCap.position.set(2, 272, gbInfo.gbDepth + 102);
    g.add(endCap);
    return g;
  }

  if (style === 'integrated-arch') {
    // PCW-3000LI: molded black arch handle integrated on top of motor housing
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-82, 205, -52),
      new THREE.Vector3(-68, 286, -52),
      new THREE.Vector3(62, 286, -52),
      new THREE.Vector3(78, 205, -52),
    ]);
    g.add(makeMesh(new THREE.TubeGeometry(archCurve, 32, 16.5, 14, false), mats.blackPlastic));
    const gripSleeve = makeMesh(new THREE.CylinderGeometry(18.5, 18.5, 96, 20), mats.handleRubber);
    gripSleeve.rotation.z = Math.PI / 2;
    gripSleeve.position.set(-2, 286, -52);
    g.add(gripSleeve);
    return g;
  }

  // Curved tubular black carry handle arching over top (PCW-3000 / 4000 / 4500)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-64, 178, -6),
    new THREE.Vector3(-42, 250, -6),
    new THREE.Vector3(36, 252, -6),
    new THREE.Vector3(62, 214, -6),
  ]);
  g.add(makeMesh(new THREE.TubeGeometry(archCurve, 32, 11.5, 14, false), mats.blackPlastic));
  const gripEnd = makeMesh(new THREE.CylinderGeometry(11.8, 11.8, 56, 16), mats.handleRubber);
  gripEnd.rotation.z = Math.PI / 2;
  gripEnd.position.set(-4, 251, -6);
  g.add(gripEnd);
  return g;
}

// ---------------------------------------------------------------------------
// 8. Five distinct powertrains
// ---------------------------------------------------------------------------

function buildCoolingFinStack(count, width, depth, height, mats) {
  const g = new THREE.Group();
  const pitch = height / Math.max(1, count - 1);
  for (let i = 0; i < count; i++) {
    const fin = makeMesh(new THREE.BoxGeometry(width, 2.6, depth), mats.gearbox);
    fin.position.y = -height / 2 + i * pitch;
    g.add(fin);
  }
  return g;
}

function buildHondaMiniOHC(scale, mats, isGX50) {
  const g = new THREE.Group();
  g.name = isGX50 ? 'HondaGX50' : 'HondaGX35';

  // Aluminum crankcase core
  const crank = makeMesh(new THREE.BoxGeometry(92 * scale, 88 * scale, 84 * scale), mats.gearbox);
  crank.position.set(0, 108 * scale, -74 * scale);
  g.add(crank);

  // 9-layer aluminum cylinder cooling fins
  const fins = buildCoolingFinStack(9, 76 * scale, 68 * scale, 48 * scale, mats.gearbox);
  fins.position.set(4 * scale, 152 * scale, -82 * scale);
  g.add(fins);

  // Glossy Honda Red dome shroud
  const shroudShape = createExtrudedRoundedShape(
    [[-64 * scale, 106 * scale], [54 * scale, 106 * scale], [62 * scale, 178 * scale], [28 * scale, 224 * scale], [-38 * scale, 226 * scale], [-72 * scale, 182 * scale]],
    26 * scale
  );
  const shroudGeo = new THREE.ExtrudeGeometry(shroudShape, {
    depth: 98 * scale,
    bevelEnabled: true,
    bevelSize: 12 * scale,
    bevelThickness: 12 * scale,
    bevelSegments: 5,
  });
  const shroud = makeMesh(shroudGeo, mats.engineRed);
  shroud.position.set(0, 0, -148 * scale);
  g.add(shroud);

  // Top cooling vent slots
  for (let i = -2; i <= 2; i++) {
    const slot = makeMesh(new THREE.BoxGeometry(58 * scale, 5 * scale, 6 * scale), mats.rubber);
    slot.position.set(i * 12 * scale, 228 * scale, -104 * scale);
    g.add(slot);
  }

  // Translucent milky-white lower fuel tank
  const tankGeo = new THREE.BoxGeometry(118 * scale, 66 * scale, 96 * scale);
  const tank = makeMesh(tankGeo, mats.fuelTank);
  tank.position.set(22 * scale, 56 * scale, -106 * scale);
  g.add(tank);

  // Ribbed black fuel cap
  const cap = makeMesh(new THREE.CylinderGeometry(20 * scale, 21 * scale, 16 * scale, 18), mats.blackPlastic);
  cap.position.set(66 * scale, 94 * scale, -124 * scale);
  cap.rotation.z = -0.35;
  g.add(cap);

  // Black rectangular air cleaner box on front/outer side
  const airBox = makeMesh(new THREE.BoxGeometry(78 * scale, 82 * scale, 54 * scale), mats.blackPlastic);
  airBox.position.set(48 * scale, 152 * scale, -146 * scale);
  g.add(airBox);

  // Air cleaner warning decal
  const decal = makeMesh(new THREE.BoxGeometry(36 * scale, 40 * scale, 2 * scale), mats.warningYellow, false, false);
  decal.position.set(50 * scale, 154 * scale, -173.5 * scale);
  g.add(decal);

  // Side recoil starter cover (-X, -Z) + T-pull handle
  const recoil = makeMesh(new THREE.CylinderGeometry(48 * scale, 50 * scale, 24 * scale, 28), mats.blackPlastic);
  recoil.rotation.x = Math.PI / 2;
  recoil.position.set(-42 * scale, 138 * scale, -152 * scale);
  g.add(recoil);

  const tBar = makeMesh(new THREE.CylinderGeometry(6 * scale, 6 * scale, 42 * scale, 12), mats.handleRubber);
  tBar.rotation.z = Math.PI / 2;
  tBar.position.set(-78 * scale, 146 * scale, -166 * scale);
  g.add(tBar);

  // Perforated black muffler heat guard on rear
  const muffler = makeMesh(new THREE.BoxGeometry(58 * scale, 66 * scale, 44 * scale), mats.darkMetal);
  muffler.position.set(-64 * scale, 158 * scale, -96 * scale);
  g.add(muffler);
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      const hole = makeMesh(new THREE.CylinderGeometry(4 * scale, 4 * scale, 3 * scale, 10), mats.rubber);
      hole.rotation.z = Math.PI / 2;
      hole.position.set(-93.5 * scale, (158 + r * 14) * scale, (-96 + c * 12) * scale);
      g.add(hole);
    }
  }

  // Red rotary ON/OFF kill switch near gearbox junction
  const swBase = makeMesh(new THREE.CylinderGeometry(11 * scale, 12 * scale, 8 * scale, 18), mats.blackPlastic);
  swBase.rotation.x = Math.PI / 2;
  swBase.position.set(22 * scale, 82 * scale, -54 * scale);
  g.add(swBase);
  const swKnob = makeMesh(new THREE.BoxGeometry(22 * scale, 8 * scale, 10 * scale), mats.switchRed);
  swKnob.position.set(22 * scale, 82 * scale, -60 * scale);
  swKnob.rotation.z = 0.45;
  g.add(swKnob);

  return g;
}

function buildBldc82vPowerUnit(mats) {
  const g = new THREE.Group();
  g.name = 'Bldc82vPowerUnit';

  // Charcoal/black brushless electric motor & blower housing
  const motorBodyShape = createExtrudedRoundedShape(
    [[-92, 42], [78, 42], [94, 96], [88, 198], [-64, 212], [-102, 162]],
    22
  );
  const motorGeo = new THREE.ExtrudeGeometry(motorBodyShape, {
    depth: 94,
    bevelEnabled: true,
    bevelSize: 8,
    bevelThickness: 8,
    bevelSegments: 4,
  });
  const motorHousing = makeMesh(motorGeo, mats.batteryBody);
  motorHousing.position.set(0, 0, -104);
  g.add(motorHousing);

  // Cooling vent slots along outer face (-Z)
  for (let i = 0; i < 6; i++) {
    const slot = makeMesh(new THREE.BoxGeometry(46, 5.5, 4), mats.rubber);
    slot.position.set(42, 86 + i * 16, -112.5);
    g.add(slot);
  }

  // Greenworks 80/82V Li-ion battery pack nested in rear bay
  const batPack = makeMesh(new THREE.BoxGeometry(82, 118, 72), mats.batteryBody);
  batPack.position.set(-54, 152, -116);
  g.add(batPack);

  // Lime-green locking latch at top of battery pack
  const latch = makeMesh(new THREE.BoxGeometry(38, 12, 34), mats.batteryGreen);
  latch.position.set(-54, 214, -118);
  g.add(latch);

  // 4-bar LED charge indicator
  for (let i = 0; i < 4; i++) {
    const led = makeMesh(new THREE.BoxGeometry(7, 4.5, 3), i < 3 ? mats.ledGreen : mats.ledAmber, false, false);
    led.position.set(-68 + i * 10, 196, -153);
    g.add(led);
  }

  // Transparent polycarbonate hinged battery shield cover
  const coverShape = createExtrudedRoundedShape(
    [[-108, 112], [-18, 112], [-14, 216], [-72, 224], [-118, 186]],
    16
  );
  const coverGeo = new THREE.ExtrudeGeometry(coverShape, {
    depth: 90,
    bevelEnabled: true,
    bevelSize: 6,
    bevelThickness: 6,
    bevelSegments: 3,
  });
  const cover = makeMesh(coverGeo, mats.clearPoly, false, false);
  cover.position.set(0, 0, -162);
  g.add(cover);

  // 3-speed selector & power switch panel on upper front side
  const ctrlPanel = makeMesh(new THREE.BoxGeometry(38, 44, 12), mats.darkMetal);
  ctrlPanel.position.set(62, 194, -104);
  g.add(ctrlPanel);
  for (let s = 0; s < 3; s++) {
    const btn = makeMesh(new THREE.CylinderGeometry(5, 5, 5, 16), s === 1 ? mats.ledGreen : mats.steel);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(62, 182 + s * 12, -111);
    g.add(btn);
  }

  return g;
}

function buildMaruyamaCER500W(mats) {
  const g = new THREE.Group();
  g.name = 'MaruyamaCER500W';

  // Inner crankcase + cooling fin cylinder
  const core = makeMesh(new THREE.BoxGeometry(108, 102, 92), mats.gearbox);
  core.position.set(-18, 134, -84);
  g.add(core);
  const fins = buildCoolingFinStack(10, 86, 74, 58, mats.gearbox);
  fins.position.set(-18, 152, -98);
  g.add(fins);

  // Vibrant red grated shroud dome (matching eng_pcw4500.jpg)
  const dome = makeMesh(new THREE.SphereGeometry(78, 28, 20), mats.engineRed);
  dome.scale.set(1.1, 0.92, 0.96);
  dome.position.set(-22, 146, -112);
  g.add(dome);

  // Horizontal cooling grid ribs across outer red shroud
  for (let r = -3; r <= 3; r++) {
    const bar = makeMesh(new THREE.BoxGeometry(132, 4.5, 42), mats.rubber);
    bar.position.set(-22, 146 + r * 14, -166);
    g.add(bar);
  }
  // Vertical louver bars
  for (let c = -3; c <= 3; c++) {
    const vBar = makeMesh(new THREE.BoxGeometry(5, 92, 10), mats.engineRed);
    vBar.position.set(-22 + c * 18, 146, -184);
    g.add(vBar);
  }

  // Top molded crest
  const crest = makeMesh(new THREE.ConeGeometry(28, 28, 4), mats.engineRed);
  crest.position.set(-18, 224, -112);
  crest.rotation.y = Math.PI / 4;
  g.add(crest);

  // Translucent lower 2-stroke fuel tank (50:1)
  const tank = makeMesh(new THREE.BoxGeometry(138, 70, 106), mats.fuelTank);
  tank.position.set(-16, 58, -112);
  g.add(tank);

  // Rear black muffler exhaust core inside grid
  const muffler = makeMesh(new THREE.BoxGeometry(62, 68, 52), mats.darkMetal);
  muffler.position.set(-54, 148, -112);
  g.add(muffler);

  return g;
}

function buildHondaGXH50(mats) {
  const g = new THREE.Group();
  g.name = 'HondaGXH50';

  // Aluminum crankcase block
  const block = makeMesh(new THREE.BoxGeometry(128, 104, 118), mats.gearbox);
  block.position.set(-18, 92, -88);
  g.add(block);

  // Cooling fin stack inside shroud
  const fins = buildCoolingFinStack(8, 86, 78, 52, mats.gearbox);
  fins.position.set(16, 152, -96);
  g.add(fins);

  // Large iconic Honda Red GXH50 shroud housing
  const shroudShape = createExtrudedRoundedShape(
    [[-64, 48], [62, 48], [76, 144], [52, 212], [-42, 212], [-70, 152]],
    18
  );
  const shroudGeo = new THREE.ExtrudeGeometry(shroudShape, {
    depth: 94,
    bevelEnabled: true,
    bevelSize: 8,
    bevelThickness: 8,
    bevelSegments: 4,
  });
  const shroud = makeMesh(shroudGeo, mats.engineRed);
  shroud.position.set(-22, 0, -148);
  g.add(shroud);

  // Outer-side (-Z) black circular recoil starter grille + T-handle
  const recoil = makeMesh(new THREE.CylinderGeometry(58, 62, 26, 28), mats.blackPlastic);
  recoil.rotation.x = Math.PI / 2;
  recoil.position.set(-22, 106, -158);
  g.add(recoil);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const fin = makeMesh(new THREE.BoxGeometry(4, 34, 4), mats.darkMetal);
    fin.position.set(-22 + Math.cos(ang) * 32, 106 + Math.sin(ang) * 32, -172);
    fin.rotation.z = ang + Math.PI / 2;
    g.add(fin);
  }

  const tGrip = makeMesh(new THREE.CylinderGeometry(7.5, 7.5, 48, 14), mats.handleRubber);
  tGrip.rotation.z = Math.PI / 2;
  tGrip.position.set(-66, 118, -174);
  g.add(tGrip);

  // Rear (-X) black vertical-ribbed muffler heat guard with circular exhaust outlet
  const muff = makeMesh(new THREE.BoxGeometry(68, 112, 86), mats.blackPlastic);
  muff.position.set(-96, 150, -96);
  g.add(muff);
  for (let i = -3; i <= 3; i++) {
    const rib = makeMesh(new THREE.BoxGeometry(8, 104, 5), mats.darkMetal);
    rib.position.set(-130, 150, -96 + i * 11);
    g.add(rib);
  }
  const outlet = makeMesh(new THREE.CylinderGeometry(16, 16, 12, 20), mats.rubber);
  outlet.rotation.z = Math.PI / 2;
  outlet.position.set(-131, 132, -74);
  g.add(outlet);

  // Front (+X) black square air cleaner box with yellow safety decal
  const air = makeMesh(new THREE.BoxGeometry(72, 92, 68), mats.blackPlastic);
  air.position.set(74, 152, -110);
  g.add(air);
  const decal = makeMesh(new THREE.BoxGeometry(44, 46, 2), mats.warningYellow, false, false);
  decal.position.set(74, 154, -145);
  g.add(decal);

  // Large signature molded matte-black fuel tank on VERY TOP (+Y)
  const tankShape = createExtrudedRoundedShape(
    [[-108, 224], [86, 224], [94, 286], [56, 308], [-64, 308], [-116, 278]],
    22
  );
  const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
    depth: 146,
    bevelEnabled: true,
    bevelSize: 12,
    bevelThickness: 12,
    bevelSegments: 5,
  });
  const tank = makeMesh(tankGeo, mats.fuelTank);
  tank.position.set(-10, 0, -172);
  g.add(tank);

  // Black fuel filler cap on top of fuel tank
  const cap = makeMesh(new THREE.CylinderGeometry(28, 30, 24, 24), mats.blackPlastic);
  cap.position.set(22, 326, -108);
  g.add(cap);
  const capGrip = makeMesh(new THREE.BoxGeometry(62, 12, 16), mats.handleRubber);
  capGrip.position.set(22, 336, -108);
  g.add(capGrip);

  // Red rotary ON/OFF kill switch at gearbox-engine junction top
  const swPlate = makeMesh(new THREE.BoxGeometry(28, 24, 18), mats.darkMetal);
  swPlate.position.set(-12, 232, -8);
  g.add(swPlate);
  const swDial = makeMesh(new THREE.CylinderGeometry(14, 14, 14, 16), mats.switchRed);
  swDial.rotation.x = Math.PI / 2;
  swDial.position.set(-12, 232, 4);
  g.add(swDial);
  const swLever = makeMesh(new THREE.BoxGeometry(30, 9, 8), mats.switchRed);
  swLever.position.set(-12, 232, 12);
  swLever.rotation.z = 0.52;
  g.add(swLever);

  return g;
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * Builds a complete, dimension-accurate 3D Portable Winch PCW model.
 * @param {object} spec Model entry from specs-data.json
 * @param {{ drumDiaMm?: number, showRope?: boolean }} options
 */
export function buildPcwModel(spec, options = {}) {
  const safeSpec = spec || {};
  const mats = createModelMaterials(safeSpec);

  const root = new THREE.Group();
  root.name = `PCW_${safeSpec.id || 'MODEL'}`;

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'BodyAssembly';

  // 1. Gearbox
  const gbInfo = buildGearbox(safeSpec, mats);
  bodyGroup.add(gbInfo.group);

  // 2. Capstan drum
  const drumSpec = safeSpec.drum || {};
  const drumDiaMm = Number(options.drumDiaMm) || Number(drumSpec.defaultDiaMm) || 76;
  const drumWidthMm = Number(drumSpec.widthMm) || 68;
  const { drumGroup, rWaist } = buildCapstanDrum(drumDiaMm, drumWidthMm, mats);
  drumGroup.position.copy(gbInfo.drumAttach);
  bodyGroup.add(drumGroup);

  // 3. Base skid & 4 rubber feet
  bodyGroup.add(buildBaseFrameAndFeet(safeSpec, gbInfo, mats));

  // 4. Rear dual red J-anchor hooks
  const hookScale = safeSpec.powerType === 'honda-gxh50' ? 1.05 : safeSpec.powerType === 'maruyama-cer500w' ? 1.08 : 0.94;
  const hookCount = (safeSpec.visual && safeSpec.visual.anchorHooksCount) || 2;
  for (let i = 0; i < hookCount; i++) {
    const zPos =
      hookCount === 2
        ? gbInfo.anchorBoss.z + (i === 0 ? -1 : 1) * (gbInfo.anchorSpan / 2 - 12)
        : gbInfo.anchorBoss.z;
    const h = buildAnchorHook(hookScale, mats);
    h.position.set(gbInfo.anchorBoss.x, gbInfo.anchorBoss.y, zPos);
    bodyGroup.add(h);
  }

  // 5. Rope entry guides / brass pulley / PCS brake
  bodyGroup.add(buildRopeEntryAndBrake(safeSpec, gbInfo, mats));

  // 6. Carry handle
  bodyGroup.add(buildCarryHandle(safeSpec, gbInfo, mats));

  // 7. Power unit (5 distinct variants)
  switch (safeSpec.powerType) {
    case 'bldc-82v':
      bodyGroup.add(buildBldc82vPowerUnit(mats));
      break;
    case 'honda-gx50':
      bodyGroup.add(buildHondaMiniOHC(1.06, mats, true));
      break;
    case 'maruyama-cer500w':
      bodyGroup.add(buildMaruyamaCER500W(mats));
      break;
    case 'honda-gxh50':
      bodyGroup.add(buildHondaGXH50(mats));
      break;
    case 'honda-gx35':
    default:
      bodyGroup.add(buildHondaMiniOHC(0.92, mats, false));
      break;
  }

  root.add(bodyGroup);

  // 8. Braided rope helical wrap (kept separate from bodyGroup for clean Box3 measurement)
  const ropeDiaMm = safeSpec.powerType === 'honda-gxh50' ? 12 : 10;
  const entryType = (safeSpec.visual && safeSpec.visual.ropeEntryType) || 'hook';
  const ropeGroup = buildBraidedRopeWrap(gbInfo.drumAttach, rWaist, drumWidthMm, ropeDiaMm, mats, entryType);
  ropeGroup.visible = options.showRope !== false;
  root.add(ropeGroup);

  // 9. Exact dimensional calibration against spec.dims (L=X, H=Y, W=Z) excluding ropeGroup
  root.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(bodyGroup);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  if (safeSpec.dims && rawSize.x > 0 && rawSize.y > 0 && rawSize.z > 0) {
    const sx = safeSpec.dims.L / rawSize.x;
    const sy = safeSpec.dims.H / rawSize.y;
    const sz = safeSpec.dims.W / rawSize.z;
    root.scale.set(sx, sy, sz);
    root.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(bodyGroup);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    // Ground flush on Y = 0 and center horizontally on X=0, Z=0
    root.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
    root.updateMatrixWorld(true);
  } else {
    root.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
    root.updateMatrixWorld(true);
  }

  const finalBox = new THREE.Box3().setFromObject(bodyGroup);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  return {
    group: root,
    drumGroup,
    ropeGroup,
    box3: finalBox,
    actualDims: {
      L: Math.round(finalSize.x * 10) / 10,
      W: Math.round(finalSize.z * 10) / 10,
      H: Math.round(finalSize.y * 10) / 10,
    },
  };
}
