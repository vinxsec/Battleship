import * as THREE from 'three';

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

  // Tick marks around dial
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

  // Needle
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
    new THREE.TorusGeometry(1.15, 0.085, 16, 48),
    mahoganyMat
  );
  const innerBrassRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.04, 12, 48),
    brassMat
  );
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.22, 24),
    brassMat
  );
  hub.rotation.x = Math.PI / 2;

  wheelGroup.add(outerRim, innerBrassRing, hub);

  const spokeCount = 8;
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.045, 2.75, 12),
      mahoganyMat
    );
    spoke.rotation.z = angle;

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 12, 12),
      brassMat
    );
    tip.position.set(
      -Math.sin(angle) * 1.38,
      Math.cos(angle) * 1.38,
      0
    );

    wheelGroup.add(spoke, tip);
  }

  return wheelGroup;
}

function buildGuardRailing(brassMat, ironMat) {
  const railGroup = new THREE.Group();
  railGroup.name = 'wheelhouse_guard_railing';

  // Curved upper & middle brass rails around command platform
  const topRail = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.045, 12, 64, Math.PI * 0.85),
    brassMat
  );
  topRail.rotation.x = Math.PI / 2;
  topRail.rotation.z = Math.PI * 0.075;
  topRail.position.set(0, -1.25, 1.35);

  const midRail = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.032, 12, 64, Math.PI * 0.85),
    brassMat
  );
  midRail.rotation.x = Math.PI / 2;
  midRail.rotation.z = Math.PI * 0.075;
  midRail.position.set(0, -1.75, 1.35);

  railGroup.add(topRail, midRail);

  const postCount = 6;
  for (let i = 0; i < postCount; i++) {
    const t = i / (postCount - 1);
    const angle = Math.PI * 0.075 + t * Math.PI * 0.85;
    const x = Math.cos(angle) * 2.7;
    const z = Math.sin(angle) * 2.7 + 1.35;

    const stanchion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, 1.25, 12),
      ironMat
    );
    stanchion.position.set(x, -1.85, z);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 14, 14),
      brassMat
    );
    ball.position.set(x, -1.22, z);

    railGroup.add(stanchion, ball);
  }

  return railGroup;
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
    });
    document.body.prepend(container);
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090c10, 0.042);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0.35, 9.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Materials
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1d1a18,
    metalness: 0.82,
    roughness: 0.46,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x7c4328,
    metalness: 0.78,
    roughness: 0.36,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc5934b,
    metalness: 0.88,
    roughness: 0.26,
  });

  const mahoganyMat = new THREE.MeshStandardMaterial({
    color: 0x3b1c11,
    metalness: 0.2,
    roughness: 0.45,
  });

  const viewportGlassMat = new THREE.MeshStandardMaterial({
    color: 0x165e8a,
    emissive: 0x146ea8,
    emissiveIntensity: 1.15,
    roughness: 0.15,
    metalness: 0.1,
  });

  const root = new THREE.Group();
  scene.add(root);

  // Curved iron bulkhead backdrop
  const bulkhead = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 8.5, 8.0, 48, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    ironMat
  );
  bulkhead.position.set(0, 0.4, 2.5);
  root.add(bulkhead);

  // Copper boiler / binnacle casing & glowing cobalt viewport in center
  const centerColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.9, 5.4, 32),
    copperMat
  );
  centerColumn.position.set(0, 0.3, -2.5);
  root.add(centerColumn);

  const forwardViewport = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 3.6, 0.35),
    viewportGlassMat
  );
  forwardViewport.position.set(-0.25, 0.45, -0.78);
  root.add(forwardViewport);

  const viewportFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 3.82, 0.24),
    brassMat
  );
  viewportFrame.position.set(-0.25, 0.45, -0.86);
  root.add(viewportFrame);

  // Upper semicircular brass port arches along the bulkhead
  [-3.2, -1.65, 1.55, 3.15].forEach((px, idx) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.08, 14, 32, Math.PI),
      brassMat
    );
    arch.rotation.z = Math.PI;
    arch.position.set(px, 2.35 - Math.abs(idx - 1.5) * 0.15, -1.6);
    root.add(arch);
  });

  // Helm wheel on the left + pedestal
  const wheel = buildHelmWheel(brassMat, mahoganyMat);
  wheel.position.set(-3.35, -0.45, 0.45);
  wheel.rotation.y = 0.38;
  root.add(wheel);

  const wheelPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 2.1, 20),
    ironMat
  );
  wheelPedestal.position.set(-3.55, -1.45, 0.25);
  root.add(wheelPedestal);

  // Guard railing in foreground
  const railing = buildGuardRailing(brassMat, ironMat);
  root.add(railing);

  // Right-side gauges, engine telegraph & copper pipes
  const dialTextures = [
    createGaugeDialTexture('DEPTH'),
    createGaugeDialTexture('SPEED'),
    createGaugeDialTexture('PRESSURE'),
  ];

  const gaugeCoords = [
    [1.65, 0.65, -0.5, 0.42],
    [2.55, 0.25, -0.2, 0.36],
    [2.25, 1.15, -0.35, 0.3],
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
      new THREE.MeshBasicMaterial({ map: dialTextures[idx] })
    );
    face.position.set(gx, gy, gz + 0.075);

    root.add(casing, face);
  });

  // Overhead & vertical copper conduit pipes
  const pipePositions = [
    [3.35, 0.2, 0.1, 0.14, 5.2, 0],
    [3.85, -0.1, 0.35, 0.18, 5.2, 0.12],
    [-4.35, 0.3, -0.3, 0.15, 5.4, -0.08],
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

  // Lighting: cool cobalt glow from the ocean viewport + warm brass salon lamps
  scene.add(new THREE.AmbientLight(0x8e7c68, 0.75));

  const oceanGlow = new THREE.PointLight(0x2898db, 4.5, 16);
  oceanGlow.position.set(-0.25, 0.5, 0.8);
  scene.add(oceanGlow);

  const warmLampLeft = new THREE.PointLight(0xffb45c, 3.2, 14);
  warmLampLeft.position.set(-3.6, 1.8, 2.5);
  scene.add(warmLampLeft);

  const warmLampRight = new THREE.PointLight(0xff9b42, 3.4, 14);
  warmLampRight.position.set(3.4, 1.4, 2.4);
  scene.add(warmLampRight);

  let wheelSpinBoost = 0;

  function spinHelm(impulse = 1.6) {
    wheelSpinBoost = Math.min(4.5, wheelSpinBoost + impulse);
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener('resize', onResize);

  let lastTime = performance.now();
  const startTime = lastTime;

  function animate(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    // Gentle submarine sway & helm wheel motion
    const baseSpin = 0.18 + wheelSpinBoost;
    wheel.rotation.z += dt * baseSpin;
    wheelSpinBoost = Math.max(0, wheelSpinBoost - dt * 1.4);

    oceanGlow.intensity = 4.2 + Math.sin(elapsed * 1.7) * 0.55;
    viewportGlassMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 1.7) * 0.15;

    root.position.y = Math.sin(elapsed * 0.9) * 0.04;
    root.rotation.z = Math.sin(elapsed * 0.6) * 0.008;

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);

  return {
    spinHelm,
    dispose() {
      window.removeEventListener('resize', onResize);
      dialTextures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}