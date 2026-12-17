import * as THREE from "three";

export const SHIP_ARCHETYPES = Object.freeze({
  NAUTILUS: "nautilus",
  POLAR_TANG: "polar_tang",
  NOSTRA_CASTELLO: "nostra_castello",
  SHARK_SUBMERGE: "shark_submerge",
});

const ARCHETYPE_ORDER = [
  SHIP_ARCHETYPES.NAUTILUS,
  SHIP_ARCHETYPES.POLAR_TANG,
  SHIP_ARCHETYPES.NOSTRA_CASTELLO,
  SHIP_ARCHETYPES.SHARK_SUBMERGE,
];

function createSharkTeethTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#eef2f6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#181d24";
  const count = 8;
  const w = canvas.width / count;
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.moveTo(i * w + 4, 0);
    ctx.lineTo(i * w + w * 0.5, 30);
    ctx.lineTo(i * w + w - 4, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(i * w + 4, canvas.height);
    ctx.lineTo(i * w + w * 0.5, canvas.height - 30);
    ctx.lineTo(i * w + w - 4, canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpotTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f7c916";
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = "#1a1816";
  const spots = [
    [60, 65, 28],
    [168, 58, 24],
    [122, 132, 32],
    [58, 192, 26],
    [184, 186, 28],
  ];
  for (const [x, y, r] of spots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function resolveArchetypeForIndex(index, explicitArchetype) {
  if (explicitArchetype && Object.values(SHIP_ARCHETYPES).includes(explicitArchetype)) {
    return explicitArchetype;
  }
  return ARCHETYPE_ORDER[index % ARCHETYPE_ORDER.length];
}

function parseCoordPair(item) {
  if (Array.isArray(item) && item.length >= 2) {
    return [Number(item[0]), Number(item[1])];
  }
  if (item && typeof item === "object") {
    if (typeof item.row === "number" && typeof item.col === "number") {
      return [item.row, item.col];
    }
    if (typeof item.y === "number" && typeof item.x === "number") {
      return [item.y, item.x];
    }
    if (typeof item.coord === "string" && item.coord.length >= 2) {
      const colLetter = item.coord[0].toUpperCase();
      const rowNum = parseInt(item.coord.slice(1), 10);
      const col = colLetter.charCodeAt(0) - 65;
      const row = Number.isNaN(rowNum) ? 0 : rowNum > 0 ? rowNum - 1 : rowNum;
      if (col >= 0 && row >= 0) return [row, col];
    }
  }
  return null;
}

export function extractVessels(source) {
  if (!source) return [];

  let rawList = [];
  if (Array.isArray(source)) {
    rawList = source;
  } else if (Array.isArray(source.placements)) {
    rawList = source.placements;
  } else if (Array.isArray(source.ships)) {
    rawList = source.ships;
  } else if (source.ships instanceof Map) {
    rawList = Array.from(source.ships.values());
  } else if (Array.isArray(source.fleet)) {
    rawList = source.fleet;
  } else if (Array.isArray(source.vessels)) {
    rawList = source.vessels;
  } else if (source.board) {
    rawList = extractVessels(source.board);
  } else if (typeof source.getShips === "function") {
    rawList = extractVessels(source.getShips());
  }

  if (rawList.length === 0 && Array.isArray(source.grid)) {
    const seen = new Map();
    source.grid.forEach((rowArr, r) => {
      if (!Array.isArray(rowArr)) return;
      rowArr.forEach((cell, c) => {
        if (!cell) return;
        const shipObj = typeof cell === "object" ? cell.ship ?? cell : null;
        if (!shipObj) return;
        const key = shipObj.id ?? shipObj;
        if (!seen.has(key)) {
          seen.set(key, {
            ship: shipObj,
            coords: [[r, c]],
            length: shipObj.length ?? 1,
            orientation: shipObj.orientation,
          });
        } else {
          seen.get(key).coords.push([r, c]);
        }
      });
    });
    rawList = Array.from(seen.values());
  }

  return rawList
    .map((entry, idx) => {
      if (!entry) return null;
      const shipObj = entry.ship && typeof entry.ship === "object" ? entry.ship : entry;

      const rawCoords = Array.isArray(entry.coords)
        ? entry.coords
        : Array.isArray(entry.cells)
        ? entry.cells
        : Array.isArray(shipObj.coords)
        ? shipObj.coords
        : Array.isArray(shipObj.cells)
        ? shipObj.cells
        : null;

      const parsedCoords = rawCoords ? rawCoords.map(parseCoordPair).filter(Boolean) : [];

      let row = Number(entry.row ?? shipObj.row ?? entry.y ?? shipObj.y ?? 0);
      let col = Number(entry.col ?? shipObj.col ?? entry.x ?? shipObj.x ?? 0);
      let orientation = entry.orientation ?? shipObj.orientation;

      if (parsedCoords.length > 0) {
        row = Math.min(...parsedCoords.map(([r]) => r));
        col = Math.min(...parsedCoords.map(([, c]) => c));
      }

      if (!orientation) {
        if (
          entry.vertical === true ||
          shipObj.vertical === true ||
          entry.direction === "vertical" ||
          shipObj.direction === "vertical" ||
          entry.isVertical === true ||
          shipObj.isVertical === true
        ) {
          orientation = "V";
        } else if (
          entry.horizontal === true ||
          shipObj.horizontal === true ||
          entry.direction === "horizontal" ||
          shipObj.direction === "horizontal" ||
          entry.isVertical === false ||
          shipObj.isVertical === false
        ) {
          orientation = "H";
        } else if (parsedCoords.length >= 2) {
          const sameRow = parsedCoords.every(([r]) => r === parsedCoords[0][0]);
          orientation = sameRow ? "H" : "V";
        } else {
          orientation = "H";
        }
      } else {
        orientation = String(orientation).toUpperCase().startsWith("V") ? "V" : "H";
      }

      const length = Number(
        entry.length ??
          shipObj.length ??
          entry.size ??
          shipObj.size ??
          (parsedCoords.length > 0 ? parsedCoords.length : 3)
      );

      const hits = Number(
        entry.hits ??
          shipObj.hits ??
          (Array.isArray(shipObj.hitCoords) ? shipObj.hitCoords.length : 0)
      );

      const sunk = Boolean(
        entry.sunk ??
          shipObj.sunk ??
          (typeof entry.isSunk === "function" ? entry.isSunk() : false) ??
          (typeof shipObj.isSunk === "function" ? shipObj.isSunk() : false) ??
          (length > 0 && hits >= length)
      );

      return {
        id: entry.id ?? shipObj.id ?? `vessel_${idx}`,
        name: entry.name ?? shipObj.name ?? `Vessel ${idx + 1}`,
        row: Number.isFinite(row) ? row : 0,
        col: Number.isFinite(col) ? col : 0,
        length: Math.max(1, Number.isFinite(length) ? length : 3),
        orientation,
        archetype: resolveArchetypeForIndex(idx, entry.archetype ?? shipObj.archetype),
        hits: Number.isFinite(hits) ? hits : 0,
        sunk,
      };
    })
    .filter(Boolean);
}

/**
 * Overlapping ocean swell height at world position (x, z) and elapsed time t.
 */
export function sampleWaveHeight(x, z, t) {
  const primary = Math.sin(x * 1.15 + z * 0.78 + t * 2.2) * 0.095;
  const cross = Math.cos(x * 0.68 - z * 1.25 + t * 1.65) * 0.055;
  const ripple = Math.sin((x - z) * 2.1 - t * 3.1) * 0.025;
  return primary + cross + ripple;
}

function buildOceanGridLines(boardSpan, gridSize, segmentsPerCell = 2) {
  const totalSegs = gridSize * segmentsPerCell;
  const step = boardSpan / totalSegs;
  const half = boardSpan * 0.5;
  const positions = [];
  const lineMeta = [];

  for (let iz = 0; iz <= totalSegs; iz++) {
    const z = -half + iz * step;
    const isMajor = iz % segmentsPerCell === 0;
    for (let ix = 0; ix < totalSegs; ix++) {
      const x0 = -half + ix * step;
      const x1 = x0 + step;
      positions.push(x0, 0, z, x1, 0, z);
      lineMeta.push({ x0, z0: z, x1, z1: z, isMajor });
    }
  }

  for (let ix = 0; ix <= totalSegs; ix++) {
    const x = -half + ix * step;
    const isMajor = ix % segmentsPerCell === 0;
    for (let iz = 0; iz < totalSegs; iz++) {
      const z0 = -half + iz * step;
      const z1 = z0 + step;
      positions.push(x, 0, z0, x, 0, z1);
      lineMeta.push({ x0: x, z0, x1: x, z1, isMajor });
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

  const mat = new THREE.LineBasicMaterial({
    color: 0x9cf6ff,
    transparent: true,
    opacity: 0.36,
  });

  const lines = new THREE.LineSegments(geo, mat);

  function update(elapsed) {
    const attr = geo.attributes.position;
    let vIdx = 0;
    for (let i = 0; i < lineMeta.length; i++) {
      const m = lineMeta[i];
      const y0 = sampleWaveHeight(m.x0, m.z0, elapsed) + 0.015;
      const y1 = sampleWaveHeight(m.x1, m.z1, elapsed) + 0.015;
      attr.setY(vIdx++, y0);
      attr.setY(vIdx++, y1);
    }
    attr.needsUpdate = true;
  }

  return {
    mesh: lines,
    update,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function buildDynamicShipMesh(archetype = SHIP_ARCHETYPES.NAUTILUS, length = 3) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const materials = [];
  const registerMat = (mat) => {
    materials.push(mat);
    return mat;
  };

  if (archetype === SHIP_ARCHETYPES.POLAR_TANG) {
    const yellowHull = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xffcf14,
        metalness: 0.35,
        roughness: 0.34,
      })
    );
    const spotHull = registerMat(
      new THREE.MeshStandardMaterial({
        map: createSpotTexture(),
        metalness: 0.3,
        roughness: 0.38,
      })
    );
    const darkAccent = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a1816,
        metalness: 0.65,
        roughness: 0.4,
      })
    );

    const hull = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 0.56, 12, 24),
      yellowHull
    );
    hull.rotation.x = Math.PI / 2;
    hull.position.y = 0.28;

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.36, 0.32),
      spotHull
    );
    tower.position.set(0, 0.6, -0.05);

    const periscope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.038, 0.26, 12),
      darkAccent
    );
    periscope.position.set(0, 0.86, -0.04);

    const rearFin = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.05, 0.18),
      darkAccent
    );
    rearFin.position.set(0, 0.28, -0.45);

    body.add(hull, tower, periscope, rearFin);
  } else if (archetype === SHIP_ARCHETYPES.NOSTRA_CASTELLO) {
    const crimsonHull = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xb52626,
        metalness: 0.55,
        roughness: 0.36,
      })
    );
    const treadIron = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x221f1d,
        metalness: 0.85,
        roughness: 0.45,
      })
    );
    const brassTrim = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xdca856,
        metalness: 0.88,
        roughness: 0.24,
      })
    );

    const citadel = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.44, 0.86),
      crimsonHull
    );
    citadel.position.y = 0.32;

    const keep = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.32, 0.46),
      crimsonHull
    );
    keep.position.set(0, 0.66, -0.05);

    [-0.34, 0.34].forEach((tx) => {
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.26, 0.94),
        treadIron
      );
      tread.position.set(tx, 0.15, 0);
      body.add(tread);
    });

    [-0.15, 0.15].forEach((cx) => {
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.042, 0.32, 12),
        brassTrim
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(cx, 0.38, 0.5);
      body.add(barrel);
    });

    body.add(citadel, keep);
  } else if (archetype === SHIP_ARCHETYPES.SHARK_SUBMERGE) {
    const subWhite = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5f8fb,
        metalness: 0.42,
        roughness: 0.28,
      })
    );
    const sharkFinMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b3e52,
        metalness: 0.55,
        roughness: 0.35,
      })
    );
    const teethMat = registerMat(
      new THREE.MeshStandardMaterial({
        map: createSharkTeethTexture(),
        roughness: 0.45,
      })
    );

    const fuselage = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 0.54, 12, 24),
      subWhite
    );
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = 0.28;

    const fin = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.46, 4),
      sharkFinMat
    );
    fin.rotation.x = -0.35;
    fin.position.set(0, 0.66, -0.04);

    const jawBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.16, 24, 1, true),
      teethMat
    );
    jawBand.rotation.x = Math.PI / 2;
    jawBand.position.set(0, 0.28, 0.25);

    body.add(fuselage, fin, jawBand);
  } else {
    const hullIron = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x453b34,
        metalness: 0.8,
        roughness: 0.32,
      })
    );
    const brassSpine = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xe3b15c,
        metalness: 0.88,
        roughness: 0.24,
      })
    );
    const viewportGlow = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x62e6fa,
        emissive: 0x22abc4,
        emissiveIntensity: 1.1,
      })
    );

    const hull = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 0.58, 12, 24),
      hullIron
    );
    hull.rotation.x = Math.PI / 2;
    hull.position.y = 0.28;

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 0.92),
      brassSpine
    );
    spine.position.set(0, 0.54, 0);

    const ram = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.38, 16),
      brassSpine
    );
    ram.rotation.x = Math.PI / 2;
    ram.position.set(0, 0.28, 0.58);

    [-0.16, 0.16].forEach((ex) => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 12),
        viewportGlow
      );
      eye.position.set(ex, 0.32, 0.35);
      body.add(eye);
    });

    body.add(hull, spine, ram);
  }

  const safeLength = Math.max(1, Number(length) || 3);
  root.scale.set(0.84, 0.95, safeLength * 0.82);

  let isSunk = false;

  function setDamageState({ hits = 0, sunk = false } = {}) {
    isSunk = Boolean(sunk);
    const emissiveHex = isSunk ? 0x8a1414 : hits > 0 ? 0x703800 : 0x000000;
    const emissiveAmt = isSunk ? 0.45 : hits > 0 ? 0.28 : 0;
    for (const mat of materials) {
      if (mat.emissive && mat !== materials.find((m) => m.color?.getHex?.() === 0x62e6fa)) {
        mat.emissive.setHex(emissiveHex);
        mat.emissiveIntensity = emissiveAmt;
      }
    }
  }

  function applyWaveMotion(baseX, baseZ, yaw, elapsed, phaseOffset) {
    const t = elapsed + phaseOffset;
    const hCenter = sampleWaveHeight(baseX, baseZ, t);
    const hBow = sampleWaveHeight(
      baseX + Math.sin(yaw) * 0.75,
      baseZ + Math.cos(yaw) * 0.75,
      t
    );
    const hPort = sampleWaveHeight(
      baseX - Math.cos(yaw) * 0.45,
      baseZ + Math.sin(yaw) * 0.45,
      t
    );

    if (isSunk) {
      root.position.y = 0.02 + hCenter * 0.35;
      root.rotation.x = 0.06;
      root.rotation.z = 0.24 + Math.sin(t * 1.4) * 0.03;
      return;
    }

    root.position.y = 0.1 + hCenter;
    root.rotation.x = Math.atan2(hBow - hCenter, 0.75) * 1.05;
    root.rotation.z = Math.atan2(hPort - hCenter, 0.45) * 0.9;
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        obj.geometry.dispose();
      }
    });
    for (const mat of materials) {
      mat.map?.dispose();
      mat.dispose();
    }
  }

  return {
    mesh: root,
    archetype,
    length: safeLength,
    setDamageState,
    applyWaveMotion,
    dispose,
  };
}

export function createBoardThreeShipLayer(targetEl, { gridSize = 10 } = {}) {
  const isCanvasTarget = targetEl.tagName === "CANVAS";
  const hostEl = isCanvasTarget ? targetEl.parentElement || targetEl : targetEl;
  const canvas = isCanvasTarget ? targetEl : document.createElement("canvas");

  if (getComputedStyle(hostEl).position === "static") {
    hostEl.style.position = "relative";
  }

  canvas.classList.add("three-ship-canvas");
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "5",
    background: "transparent",
  });

  if (!isCanvasTarget && !canvas.parentElement) {
    hostEl.appendChild(canvas);
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 8.2, 4.8);
  camera.lookAt(0, 0.06, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(new THREE.AmbientLight(0xd9f2ff, 1.45));
  const dirLight = new THREE.DirectionalLight(0xfff6e0, 2.5);
  dirLight.position.set(3, 10, 5);
  scene.add(dirLight);

  const rimLight = new THREE.PointLight(0x6ae8ff, 2.4, 28);
  rimLight.position.set(-2.5, 4.5, -2.5);
  scene.add(rimLight);

  const boardSpan = 5.4;
  const cellSize = boardSpan / gridSize;

  // Vertex-colored 3D Ocean wave plane with linear colors so swells and crests stand out clearly
  const waveGeo = new THREE.PlaneGeometry(boardSpan, boardSpan, 56, 56);
  waveGeo.rotateX(-Math.PI / 2);

  const initialColors = new Float32Array(waveGeo.attributes.position.count * 3);
  waveGeo.setAttribute("color", new THREE.BufferAttribute(initialColors, 3));

  const waveMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  scene.add(waveMesh);

  const troughColor = new THREE.Color(0x063852).convertSRGBToLinear();
  const midColor = new THREE.Color(0x12789c).convertSRGBToLinear();
  const crestColor = new THREE.Color(0x7af2ff).convertSRGBToLinear();
  const tempColor = new THREE.Color();

  // Wave-conforming grid lines so the ocean swells read clearly across squares
  const gridLines = buildOceanGridLines(boardSpan, gridSize, 2);
  scene.add(gridLines.mesh);

  const shipsGroup = new THREE.Group();
  scene.add(shipsGroup);

  const activeShips = [];
  let lastShips = [];

  function resize() {
    const w = Math.max(120, canvas.clientWidth || hostEl.clientWidth || 320);
    const h = Math.max(120, canvas.clientHeight || hostEl.clientHeight || 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function updateOceanAndShips(elapsed) {
    const pos = waveGeo.attributes.position;
    const colAttr = waveGeo.attributes.color;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const h = sampleWaveHeight(vx, vz, elapsed);
      pos.setY(i, h);

      const k = Math.max(0, Math.min(1, (h + 0.175) / 0.35));
      if (k < 0.5) {
        tempColor.lerpColors(troughColor, midColor, k * 2);
      } else {
        tempColor.lerpColors(midColor, crestColor, (k - 0.5) * 2);
      }
      colAttr.setXYZ(i, tempColor.r, tempColor.g, tempColor.b);
    }
    pos.needsUpdate = true;
    colAttr.needsUpdate = true;
    waveGeo.computeVertexNormals();

    gridLines.update(elapsed);

    for (const entry of activeShips) {
      entry.built.applyWaveMotion(
        entry.baseX,
        entry.baseZ,
        entry.yaw,
        elapsed,
        entry.phaseOffset
      );
    }
  }

  function clearShips() {
    for (const entry of activeShips) {
      shipsGroup.remove(entry.built.mesh);
      entry.built.dispose();
    }
    activeShips.length = 0;
  }

  function syncShips(ships = [], { preserveIfEmpty = false } = {}) {
    const parsed = extractVessels(ships);
    if (parsed.length === 0 && preserveIfEmpty && lastShips.length > 0) {
      resize();
      updateOceanAndShips(0);
      renderer.render(scene, camera);
      return;
    }

    lastShips = parsed;
    clearShips();

    lastShips.forEach((ship, idx) => {
      const length = Number(ship.length ?? ship.size ?? 3);
      const archetype = resolveArchetypeForIndex(idx, ship.archetype);
      const built = buildDynamicShipMesh(archetype, length);

      const isVertical = ship.orientation === "V";
      const row = Math.max(0, Math.min(gridSize - 1, Number(ship.row ?? 0)));
      const col = Math.max(0, Math.min(gridSize - 1, Number(ship.col ?? 0)));

      const spanOffset = ((length - 1) * cellSize) * 0.5;
      const startX = -boardSpan * 0.5 + (col + 0.5) * cellSize;
      const startZ = -boardSpan * 0.5 + (row + 0.5) * cellSize;

      const baseX = isVertical ? startX : startX + spanOffset;
      const baseZ = isVertical ? startZ + spanOffset : startZ;
      const yaw = isVertical ? 0 : Math.PI * 0.5;

      built.mesh.position.set(baseX, 0.1, baseZ);
      built.mesh.rotation.y = yaw;
      built.setDamageState({
        hits: Number(ship.hits ?? 0),
        sunk: Boolean(ship.sunk),
      });
      built.applyWaveMotion(baseX, baseZ, yaw, 0, idx * 0.85);

      shipsGroup.add(built.mesh);
      activeShips.push({ built, baseX, baseZ, yaw, phaseOffset: idx * 0.85 });
    });

    resize();
    updateOceanAndShips(0);
    renderer.render(scene, camera);
  }

  const resizeObserver = new ResizeObserver(() => {
    resize();
    renderer.render(scene, camera);
  });
  resizeObserver.observe(hostEl);

  let rafId = null;
  const t0 = performance.now();

  function tick(now) {
    const elapsed = (now - t0) / 1000;
    updateOceanAndShips(elapsed);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);
  resize();

  return {
    syncShips,
    resize,
    refresh: () => syncShips(lastShips),
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      clearShips();
      gridLines.dispose();
      waveGeo.dispose();
      waveMat.dispose();
      renderer.dispose();
      if (!isCanvasTarget) {
        canvas.remove();
      }
    },
  };
}

const layersByTarget = new WeakMap();

export function renderFleetCanvas(targetEl, fleetOrBoardData, sizeOrOptions = {}) {
  if (!targetEl) return null;

  const keyEl =
    targetEl.tagName === "CANVAS" ? targetEl.parentElement || targetEl : targetEl;
  const gridSize =
    typeof sizeOrOptions === "number"
      ? sizeOrOptions
      : Number(sizeOrOptions?.gridSize ?? 10);

  let layer = layersByTarget.get(keyEl);
  if (!layer) {
    layer = createBoardThreeShipLayer(targetEl, { gridSize });
    layersByTarget.set(keyEl, layer);
  }

  layer.syncShips(fleetOrBoardData, { preserveIfEmpty: true });
  return layer;
}