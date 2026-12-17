import * as THREE from 'three';

function createRivetedPlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#231b15';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 60; i++) {
    const x = Math.random() * 512;
    const w = 4 + Math.random() * 14;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(10, 7, 5, 0.25)' : 'rgba(120, 72, 38, 0.14)';
    ctx.fillRect(x, 0, w, 512);
  }

  ctx.strokeStyle = '#120d09';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  for (let y = 0; y < 512; y += 128) {
    for (let x = 16; x < 512; x += 32) {
      ctx.fillStyle = '#4a3525';
      ctx.beginPath();
      ctx.arc(x, y + 10, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e0a07';
      ctx.beginPath();
      ctx.arc(x + 1, y + 11, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGratedFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#111619';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#2c353a';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  ctx.fillStyle = '#1c2429';
  for (let y = 8; y < 256; y += 16) {
    for (let x = 8; x < 256; x += 16) {
      ctx.fillRect(x - 3, y - 3, 6, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGaugeDialTexture(title = 'DEPTH') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#efe3c6';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3b2414';
  ctx.lineWidth = 8;
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const inner = i % 3 === 0 ? 86 : 98;
    ctx.strokeStyle = '#24150c';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(angle) * inner, 128 + Math.sin(angle) * inner);
    ctx.lineTo(128 + Math.cos(angle) * 112, 128 + Math.sin(angle) * 112);
    ctx.stroke();
  }

  ctx.fillStyle = '#24150c';
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 86);

  ctx.strokeStyle = '#8b1e1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(186, 84);
  ctx.stroke();

  ctx.fillStyle = '#3b2414';
  ctx.beginPath();
  ctx.arc(128, 128, 10, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHelmWheel(brassMat, mahoganyMat) {
  const wheelGroup = new THREE.Group();
  wheelGroup.name = 'nautilus_helm_wheel';

  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.1, 16, 48),
    mahoganyMat
  );
  const innerBrassRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.05, 12, 48),
    brassMat
  );
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.28, 24),
    brassMat
  );
  hub.rotation.x = Math.PI / 2;

  wheelGroup.add(outerRim, innerBrassRing, hub);

  const spokeCount = 8;
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.054, 3.35, 12),
      mahoganyMat
    );
    spoke.rotation.z = angle;

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      brassMat
    );
    tip.position.set(
      -Math.sin(angle) * 1.68,
      Math.cos(angle) * 1.68,
      0
    );

    wheelGroup.add(spoke, tip);
  }

  return wheelGroup;
}

// Steps climbing straight onto the copper ring platform at (0, -2.47, 1.35)
function buildStepsToCopperPlatform(brassMat, ironMat, floorMat) {
  const stairs = new THREE.Group();
  stairs.name = 'steps_to_copper_platform';

  const ringZ = 1.35;
  const ringRadius = 1.85;
  const stepSpecs = [
    { y: -2.36, z: ringZ + ringRadius + 0.15, w: 1.7, h: 0.14, d: 0.45 },
    { y: -2.22, z: ringZ + ringRadius - 0.15, w: 1.7, h: 0.14, d: 0.45 },
  ];

  stepSpecs.forEach(({ y, z, w, h, d }) => {
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      floorMat
    );
    tread.position.set(0, y, z);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.04, 0.04, 0.06),
      brassMat
    );
    trim.position.set(0, y + h * 0.5, z + d * 0.5);

    stairs.add(tread, trim);
  });

  [-0.78, 0.78].forEach((sx) => {
    const support = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.28, 0.75),
      ironMat
    );
    support.position.set(sx, -2.35, ringZ + ringRadius);
    support.rotation.x = 0.25;
    stairs.add(support);
  });

  return stairs;
}

export function mountWheelhouseBackground() {
  let container = document.querySelector('#nautilus-wheelhouse-bg');
  if (!container) {
    container = document.createElement('div');
    container.id = 'nautilus-wheelhouse-bg';
    Object.assign(container.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '0',
      pointerEvents: 'none',
      overflow: 'hidden',
      background: '#080605',
    });
    document.body.prepend(container);
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090706);
  scene.fog = new THREE.FogExp2(0x090706, 0.048);

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0.35, 8.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const rivetedTex = createRivetedPlateTexture();
  const floorTex = createGratedFloorTexture();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26201b,
    map: rivetedTex,
    metalness: 0.78,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x8f4e2e,
    map: rivetedTex,
    metalness: 0.78,
    roughness: 0.38,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xcf9b4e,
    metalness: 0.88,
    roughness: 0.25,
  });

  const mahoganyMat = new THREE.MeshStandardMaterial({
    color: 0x452012,
    metalness: 0.2,
    roughness: 0.45,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e2529,
    map: floorTex,
    metalness: 0.75,
    roughness: 0.55,
  });

  const pitGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2b1208,
    emissive: 0x8a3d14,
    emissiveIntensity: 0.75,
    roughness: 0.6,
  });

  const viewportGlassMat = new THREE.MeshStandardMaterial({
    color: 0x176ca1,
    emissive: 0x1482c4,
    emissiveIntensity: 1.35,
    roughness: 0.12,
    metalness: 0.1,
  });

  const root = new THREE.Group();
  scene.add(root);

  const bulkhead = new THREE.Mesh(
    new THREE.CylinderGeometry(10.2, 10.2, 9.2, 48, 1, true, Math.PI * 0.52, Math.PI * 0.96),
    ironMat
  );
  bulkhead.position.set(0, 0.5, 2.6);
  root.add(bulkhead);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(10.8, 48),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -2.5, 1.2);
  root.add(floor);

  // Copper ring platform in its original place at (0, -2.47, 1.35)
  const hatchRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.12, 16, 48),
    copperMat
  );
  hatchRim.rotation.x = Math.PI / 2;
  hatchRim.position.set(0, -2.47, 1.35);
  root.add(hatchRim);

  const hatchPit = new THREE.Mesh(
    new THREE.CircleGeometry(1.77, 36),
    pitGlowMat
  );
  hatchPit.rotation.x = -Math.PI / 2;
  hatchPit.position.set(0, -2.45, 1.35);
  root.add(hatchPit);

  // Steps leading right onto the copper ring platform
  const platformSteps = buildStepsToCopperPlatform(brassMat, ironMat, floorMat);
  root.add(platformSteps);

  // Submarine window & copper casing ahead (-Z)
  const centerColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.8, 5.8, 32),
    copperMat
  );
  centerColumn.position.set(0, 0.3, -2.8);
  root.add(centerColumn);

  const forwardViewport = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 3.6, 0.35),
    viewportGlassMat
  );
  forwardViewport.position.set(0, 0.45, -1.25);
  root.add(forwardViewport);

  const viewportFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 3.84, 0.24),
    brassMat
  );
  viewportFrame.position.set(0, 0.45, -1.33);
  root.add(viewportFrame);

  [-3.8, -1.9, 1.75, 3.75].forEach((px, idx) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.08, 14, 32, Math.PI),
      brassMat
    );
    arch.rotation.z = Math.PI;
    arch.position.set(px, 2.4 - Math.abs(idx - 1.5) * 0.15, -1.6);
    root.add(arch);
  });

  // Helm wheel facing toward the viewer (+Z) mounted above the copper ring platform
  const wheel = buildHelmWheel(brassMat, mahoganyMat);
  wheel.position.set(0, -0.25, 0.95);
  wheel.rotation.y = 0;
  root.add(wheel);

  const wheelPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 1.25, 20),
    ironMat
  );
  wheelPedestal.position.set(0, -0.88, 0.85);
  root.add(wheelPedestal);

  const dialTextures = [
    createGaugeDialTexture('DEPTH'),
    createGaugeDialTexture('SPEED'),
    createGaugeDialTexture('PRESSURE'),
  ];
  const dialMaterials = dialTextures.map(
    (map) => new THREE.MeshBasicMaterial({ map })
  );

  const gaugeCoords = [
    [2.1, 0.68, -0.5, 0.42],
    [3.1, 0.28, -0.2, 0.36],
    [2.75, 1.18, -0.35, 0.3],
  ];

  gaugeCoords.forEach(([gx, gy, gz, gr], idx) => {
    const casing = new THREE.Mesh(
      new THREE.CylinderGeometry(gr + 0.06, gr + 0.06, 0.14, 28),
      brassMat
    );
    casing.rotation.x = Math.PI / 2;
    casing.position.set(gx, gy, gz);

    const face = new THREE.Mesh(
      new THREE.CircleGeometry(gr, 28),
      dialMaterials[idx]
    );
    face.position.set(gx, gy, gz + 0.075);

    root.add(casing, face);
  });

  const pipePositions = [
    [4.2, 0.2, 0.1, 0.14, 5.4, 0],
    [4.75, -0.1, 0.35, 0.18, 5.4, 0.12],
    [-5.5, 0.3, -0.3, 0.15, 5.6, -0.08],
  ];
  pipePositions.forEach(([px, py, pz, pr, ph, rz]) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(pr, pr, ph, 16),
      copperMat
    );
    pipe.position.set(px, py, pz);
    pipe.rotation.z = rz;
    root.add(pipe);
  });

  scene.add(new THREE.AmbientLight(0x52453a, 0.65));

  const oceanGlow = new THREE.PointLight(0x28a4eb, 5.8, 17);
  oceanGlow.position.set(0, 0.5, 0.6);
  scene.add(oceanGlow);

  const warmLampLeft = new THREE.PointLight(0xffb45c, 4.6, 15);
  warmLampLeft.position.set(-3.4, 1.8, 2.6);
  scene.add(warmLampLeft);

  const warmLampRight = new THREE.PointLight(0xff9b42, 4.6, 15);
  warmLampRight.position.set(3.8, 1.4, 2.4);
  scene.add(warmLampRight);

  const pitLight = new THREE.PointLight(0xff7733, 2.8, 9);
  pitLight.position.set(0, -1.8, 1.35);
  scene.add(pitLight);

  let wheelSpinBoost = 0;
  let targetDepthFactor = 0;
  let currentDepthFactor = 0;
  let helmYawOffset = 0;
  let targetHelmYaw = 0;

  function spinHelm(impulse = 1.6) {
    wheelSpinBoost = Math.min(4.5, wheelSpinBoost + impulse);
  }

  function steerHelm(deltaRadians = 0.35) {
    targetHelmYaw = Math.max(-0.65, Math.min(0.65, targetHelmYaw + Number(deltaRadians || 0)));
    spinHelm(1.2);
  }

  function setSubmarineDepth(depthRatio = 0) {
    targetDepthFactor = Math.max(0, Math.min(1, Number(depthRatio) || 0));
  }

  function onKeyDown(e) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      steerHelm(0.18);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      steerHelm(-0.18);
    }
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKeyDown);

  let rafId = null;
  let lastTime = performance.now();
  const startTime = lastTime;

  function animate(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    currentDepthFactor += (targetDepthFactor - currentDepthFactor) * Math.min(1, dt * 3);
    helmYawOffset += (targetHelmYaw - helmYawOffset) * Math.min(1, dt * 6);

    const baseSpin = 0.14 + wheelSpinBoost;
    wheel.rotation.z += dt * baseSpin;
    wheel.rotation.y = helmYawOffset;
    wheelSpinBoost = Math.max(0, wheelSpinBoost - dt * 1.4);

    oceanGlow.intensity = 5.4 + currentDepthFactor * 1.6 + Math.sin(elapsed * 1.7) * 0.6;
    viewportGlassMat.emissiveIntensity =
      1.25 + currentDepthFactor * 0.55 + Math.sin(elapsed * 1.7) * 0.18;

    root.position.y = -currentDepthFactor * 0.18 + Math.sin(elapsed * 0.9) * 0.04;
    root.rotation.z = Math.sin(elapsed * 0.6) * 0.008;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }

  rafId = requestAnimationFrame(animate);

  return {
    spinHelm,
    steerHelm,
    setSubmarineDepth,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      const geometries = new Set();
      root.traverse((obj) => {
        if (obj.isMesh && obj.geometry) {
          geometries.add(obj.geometry);
        }
      });
      geometries.forEach((geo) => geo.dispose());
      rivetedTex.dispose();
      floorTex.dispose();
      dialTextures.forEach((t) => t.dispose());
      dialMaterials.forEach((m) => m.dispose());
      [ironMat, copperMat, brassMat, mahoganyMat, floorMat, pitGlowMat, viewportGlassMat].forEach((m) =>
        m.dispose()
      );
      renderer.dispose();
      container.remove();
    },
  };
}