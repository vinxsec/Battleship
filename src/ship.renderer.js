import * as THREE from 'three';

function getShipLength(ship) {
  if (!ship) return 1;
  if (typeof ship.length === 'number') return ship.length;
  if (Array.isArray(ship.coords)) return ship.coords.length;
  return 1;
}

function getShipOrientation(coords, fallbackShip) {
  if (Array.isArray(coords) && coords.length > 1) {
    const first = coords[0];
    const second = coords[1];
    if (first.row !== second.row) return 'vertical';
    if (first.col !== second.col) return 'horizontal';
  }
  if (fallbackShip?.orientation === 'vertical' || fallbackShip?.direction === 'vertical') {
    return 'vertical';
  }
  return 'horizontal';
}

export function extractVessels(source, boardSize = 10) {
  if (!source) return [];

  if (Array.isArray(source)) {
    return source;
  }

  if (Array.isArray(source.placements)) {
    return source.placements.map(({ ship, coords }) => ({
      ship,
      row: coords?.[0]?.row ?? 0,
      col: coords?.[0]?.col ?? 0,
      length: coords?.length ?? getShipLength(ship),
      orientation: getShipOrientation(coords, ship),
      coords: coords ?? [],
      isSunk: typeof ship?.isSunk === 'function' ? () => ship.isSunk() : () => Boolean(ship?.sunk),
    }));
  }

  if (typeof source.getShipAt === 'function') {
    const grouped = new Map();

    for (let row = 0; row < boardSize; row += 1) {
      for (let col = 0; col < boardSize; col += 1) {
        const ship = source.getShipAt({ row, col });
        if (!ship) continue;

        if (!grouped.has(ship)) {
          grouped.set(ship, {
            ship,
            coords: [],
            isSunk:
              typeof ship.isSunk === 'function'
                ? () => ship.isSunk()
                : () => Boolean(ship.sunk),
          });
        }
        grouped.get(ship).coords.push({ row, col });
      }
    }

    return Array.from(grouped.values()).map((entry) => {
      const sorted = [...entry.coords].sort((a, b) =>
        a.row === b.row ? a.col - b.col : a.row - b.row
      );
      const start = sorted[0] ?? { row: 0, col: 0 };
      return {
        ship: entry.ship,
        row: start.row,
        col: start.col,
        length: getShipLength(entry.ship) || sorted.length,
        orientation: getShipOrientation(sorted, entry.ship),
        coords: sorted,
        isSunk: entry.isSunk,
      };
    });
  }

  if (Array.isArray(source.ships)) return source.ships;
  if (Array.isArray(source.vessels)) return source.vessels;
  return [];
}

const HULL_PALETTES = [
  { hull: 0x8b5a2b, deck: 0xc8963e, trim: 0xf3c669, accent: 0x38bdf8 },
  { hull: 0x2b4c65, deck: 0x527996, trim: 0x7dd3fc, accent: 0xf59e0b },
  { hull: 0x3b4252, deck: 0x64748b, trim: 0xeab308, accent: 0xef4444 },
  { hull: 0x5c3a21, deck: 0xb45309, trim: 0xfbbf24, accent: 0x38bdf8 },
];

function build3dShipMesh(length, palette, sunk) {
  const group = new THREE.Group();

  const totalLen = length * 0.86;
  const beam = 0.52;
  const hullHeight = 0.24;

  const hullMat = new THREE.MeshStandardMaterial({
    color: sunk ? 0x7f1d1d : palette.hull,
    roughness: 0.45,
    metalness: 0.65,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: sunk ? 0x991b1b : palette.deck,
    roughness: 0.35,
    metalness: 0.75,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: sunk ? 0xef4444 : palette.trim,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Main midship hull block (aligned along +X so +X is bow, -X is stern)
  const midLen = Math.max(0.3, totalLen - beam * 1.15);
  const midHull = new THREE.Mesh(new THREE.BoxGeometry(midLen, hullHeight, beam), hullMat);
  midHull.position.set(-beam * 0.2, hullHeight * 0.5, 0);
  midHull.castShadow = true;
  midHull.receiveShadow = true;
  group.add(midHull);

  // Tapered pointed bow cone/wedge pointing toward +X
  const bowLen = beam * 0.95;
  const bowGeo = new THREE.ConeGeometry(beam * 0.52, bowLen, 4);
  bowGeo.rotateZ(-Math.PI / 2);
  bowGeo.rotateX(Math.PI / 4);
  const bowMesh = new THREE.Mesh(bowGeo, hullMat);
  bowMesh.scale.set(1, hullHeight / (beam * 0.52), 1);
  bowMesh.position.set(midLen * 0.5 - beam * 0.2 + bowLen * 0.42, hullHeight * 0.5, 0);
  bowMesh.castShadow = true;
  group.add(bowMesh);

  // Stern taper & rudder fin
  const sternGeo = new THREE.ConeGeometry(beam * 0.46, beam * 0.65, 4);
  sternGeo.rotateZ(Math.PI / 2);
  sternGeo.rotateX(Math.PI / 4);
  const sternMesh = new THREE.Mesh(sternGeo, hullMat);
  sternMesh.scale.set(1, hullHeight / (beam * 0.46), 1);
  sternMesh.position.set(-midLen * 0.5 - beam * 0.2 - beam * 0.28, hullHeight * 0.5, 0);
  sternMesh.castShadow = true;
  group.add(sternMesh);

  // Raised deck plank
  const deckMesh = new THREE.Mesh(
    new THREE.BoxGeometry(midLen * 0.92, 0.04, beam * 0.82),
    deckMat
  );
  deckMesh.position.set(-beam * 0.2, hullHeight + 0.02, 0);
  group.add(deckMesh);

  // Bridge / Conning Superstructure
  const bridgeW = Math.min(0.42, midLen * 0.36);
  const bridgeH = 0.2;
  const bridgeD = beam * 0.48;
  const bridgeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(bridgeW, bridgeH, bridgeD),
    deckMat
  );
  bridgeMesh.position.set(-beam * 0.12, hullHeight + 0.04 + bridgeH * 0.5, 0);
  bridgeMesh.castShadow = true;
  group.add(bridgeMesh);

  // Mast & radar/lantern bar
  const mastH = 0.26;
  const mastMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.03, mastH, 8),
    trimMat
  );
  mastMesh.position.set(-beam * 0.12, hullHeight + 0.04 + bridgeH + mastH * 0.5, 0);
  group.add(mastMesh);

  const yardarm = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.025, beam * 0.68),
    trimMat
  );
  yardarm.position.set(-beam * 0.12, hullHeight + 0.04 + bridgeH + mastH * 0.72, 0);
  group.add(yardarm);

  // Forward & aft turret barrels for larger ships
  if (length >= 3) {
    const turret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10),
      trimMat
    );
    turret.position.set(midLen * 0.28, hullHeight + 0.07, 0);
    group.add(turret);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.022, 0.22, 8),
      trimMat
    );
    barrel.rotation.z = -Math.PI / 2;
    barrel.position.set(midLen * 0.28 + 0.11, hullHeight + 0.08, 0);
    group.add(barrel);
  }

  if (sunk) {
    group.rotation.z = 0.18;
    group.position.y -= 0.05;
  }

  return group;
}

const scenesByCanvas = new WeakMap();

function getOrCreateScene(canvas, boardSize) {
  let ctxState = scenesByCanvas.get(canvas);
  if (ctxState) return ctxState;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, boardSize * 0.92, boardSize * 0.82);
  camera.lookAt(0, 0, 0);

  const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
  dirLight.position.set(6, 12, 7);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
  rimLight.position.set(-7, 5, -6);
  scene.add(rimLight);

  const shipsGroup = new THREE.Group();
  scene.add(shipsGroup);

  ctxState = { renderer, scene, camera, shipsGroup };
  scenesByCanvas.set(canvas, ctxState);
  return ctxState;
}

export function renderFleetCanvas(canvas, source = [], boardSize = 10) {
  if (!canvas) return;

  const boardEl = canvas.parentElement;
  const gridEl = boardEl ? boardEl.querySelector('.board-grid') : null;
  const rect = (gridEl || canvas).getBoundingClientRect();
  const cssW = Math.max(120, Math.round(rect.width || canvas.clientWidth || 380));
  const cssH = Math.max(120, Math.round(rect.height || canvas.clientHeight || 380));

  const { renderer, scene, camera, shipsGroup } = getOrCreateScene(canvas, boardSize);

  renderer.setSize(cssW, cssH, false);
  camera.aspect = cssW / cssH;
  camera.updateProjectionMatrix();

  while (shipsGroup.children.length > 0) {
    shipsGroup.remove(shipsGroup.children[0]);
  }

  const vessels = extractVessels(source, boardSize);
  const half = boardSize / 2;

  vessels.forEach((vessel, idx) => {
    const len = Math.max(1, vessel.length || getShipLength(vessel.ship));
    const isVertical = vessel.orientation === 'vertical';
    const row = vessel.row ?? 0;
    const col = vessel.col ?? 0;
    const sunk = typeof vessel.isSunk === 'function' ? vessel.isSunk() : Boolean(vessel.sunk);

    const palette = HULL_PALETTES[idx % HULL_PALETTES.length];
    const shipMesh = build3dShipMesh(len, palette, sunk);

    // Center the ship across its occupied grid cells in world coordinates
    const centerCol = isVertical ? col + 0.5 : col + len / 2;
    const centerRow = isVertical ? row + len / 2 : row + 0.5;

    shipMesh.position.set(centerCol - half, 0.04, centerRow - half);
    if (isVertical) {
      shipMesh.rotation.y = Math.PI / 2;
    }

    shipsGroup.add(shipMesh);
  });

  renderer.render(scene, camera);
}