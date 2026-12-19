import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildNautilusMesh } from "./nauti.js";

const DEFAULT_NAUTILUS_GLB_URL = new URL(
  "../assets/nautilus.glb",
  import.meta.url
).href;

const glbTemplateCache = new Map();

function loadNautilusGlbTemplate(modelUrl) {
  const url = modelUrl || DEFAULT_NAUTILUS_GLB_URL;
  if (glbTemplateCache.has(url)) {
    return glbTemplateCache.get(url);
  }

  const promise = new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;

        // Normalize bounding box so the hull fits cell width cleanly
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        root.position.sub(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = 1.0 / maxDim;
        root.scale.setScalar(normScale);

        // Apply dark iron/gunmetal hull material so it reads like Verne's sub
        root.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.material = new THREE.MeshStandardMaterial({
              color: 0x28323b,
              metalness: 0.78,
              roughness: 0.38,
            });
          }
        });

        resolve(root);
      },
      undefined,
      (err) => {
        glbTemplateCache.delete(url);
        reject(err);
      }
    );
  });

  glbTemplateCache.set(url, promise);
  return promise;
}

export const SHIP_ARCHETYPES = Object.freeze({
  NAUTILUS: "nautilus",
});

export function resolveArchetypeForIndex() {
  return SHIP_ARCHETYPES.NAUTILUS;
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
      const shipObj =
        entry.ship && typeof entry.ship === "object" ? entry.ship : entry;

      const rawCoords = Array.isArray(entry.coords)
        ? entry.coords
        : Array.isArray(entry.cells)
        ? entry.cells
        : Array.isArray(shipObj.coords)
        ? shipObj.coords
        : Array.isArray(shipObj.cells)
        ? shipObj.cells
        : null;

      const parsedCoords = rawCoords
        ? rawCoords.map(parseCoordPair).filter(Boolean)
        : [];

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
        orientation = String(orientation).toUpperCase().startsWith("V")
          ? "V"
          : "H";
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
        id: entry.id ?? shipObj.id ?? `nautilus_${idx}`,
        name: entry.name ?? shipObj.name ?? `Nautilus ${idx + 1}`,
        row: Number.isFinite(row) ? row : 0,
        col: Number.isFinite(col) ? col : 0,
        length: Math.max(1, Number.isFinite(length) ? length : 3),
        orientation,
        archetype: SHIP_ARCHETYPES.NAUTILUS,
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
    opacity: 0.2,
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

function applyDamageTint(mesh, { hits = 0, sunk = false } = {}) {
  if (!mesh) return;
  mesh.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const mat of mats) {
      if (!mat.emissive) continue;
      if (sunk) {
        mat.emissive.setHex(0x4a0c0c);
        mat.emissiveIntensity = 0.65;
      } else if (hits > 0) {
        mat.emissive.setHex(0x6e2b09);
        mat.emissiveIntensity = 0.35;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
  });
}

function defaultWaveMotion(mesh, baseX, baseZ, yaw, elapsed, phaseOffset) {
  if (!mesh) return;
  const waveY = sampleWaveHeight(baseX, baseZ, elapsed);
  const bob = Math.sin(elapsed * 2.1 + phaseOffset) * 0.03;
  const pitch = Math.sin(elapsed * 1.6 + phaseOffset) * 0.045;
  const roll = Math.cos(elapsed * 1.9 + phaseOffset) * 0.055;

  mesh.position.set(baseX, 0.14 + waveY + bob, baseZ);
  mesh.rotation.set(pitch, yaw, roll);
}

export function buildDynamicShipMesh(
  _archetype = SHIP_ARCHETYPES.NAUTILUS,
  length = 3,
  options = {}
) {
  const buildFallback = options.buildNautilusMesh || buildNautilusMesh;
  const raw = buildFallback(length);
  const isDescriptor = raw && typeof raw === "object" && "mesh" in raw;
  const mesh = isDescriptor ? raw.mesh : raw;
  const resolvedLength = isDescriptor
    ? Number(raw.length ?? length)
    : Number(length);

  if (!isDescriptor && mesh && typeof mesh.scale?.set === "function") {
    const lengthScale = Math.max(0.65, resolvedLength / 3);
    mesh.scale.set(1, 1, lengthScale);
  }

  return {
    mesh,
    archetype: SHIP_ARCHETYPES.NAUTILUS,
    length: resolvedLength,
    setDamageState:
      isDescriptor && typeof raw.setDamageState === "function"
        ? raw.setDamageState
        : (state) => applyDamageTint(mesh, state),
    applyWaveMotion: (baseX, baseZ, yaw, elapsed, phaseOffset) => {
      if (isDescriptor && typeof raw.applyWaveMotion === "function") {
        return raw.applyWaveMotion(
          sampleWaveHeight,
          baseX,
          baseZ,
          yaw,
          elapsed,
          phaseOffset
        );
      }
      return defaultWaveMotion(mesh, baseX, baseZ, yaw, elapsed, phaseOffset);
    },
    dispose:
      isDescriptor && typeof raw.dispose === "function"
        ? raw.dispose
        : () => {
            mesh?.parent?.remove(mesh);
          },
  };
}

export function createBoardThreeShipLayer(
  targetEl,
  {
    gridSize = 10,
    nautilusModelUrl = DEFAULT_NAUTILUS_GLB_URL,
    buildNautilusMesh: customBuildNautilusMesh,
  } = {}
) {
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
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.set(0, 7.8, 0.25);
  camera.lookAt(0, 0.04, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene.add(new THREE.AmbientLight(0x69a8c4, 0.9));
  const dirLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
  dirLight.position.set(4, 9, 5);
  scene.add(dirLight);

  const rimLight = new THREE.PointLight(0x38bdf8, 1.8, 22);
  rimLight.position.set(-3, 3.5, -3);
  scene.add(rimLight);

  const boardSpan = 5.4;
  const cellSize = boardSpan / gridSize;

  const oceanSpan = boardSpan * 1.34;
  const waveGeo = new THREE.PlaneGeometry(oceanSpan, oceanSpan, 96, 96);
  waveGeo.rotateX(-Math.PI / 2);

  const initialColors = new Float32Array(waveGeo.attributes.position.count * 3);
  waveGeo.setAttribute("color", new THREE.BufferAttribute(initialColors, 3));

  const waveMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.32,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  scene.add(waveMesh);

  const troughColor = new THREE.Color(0x042336).convertSRGBToLinear();
  const midColor = new THREE.Color(0x0b5878).convertSRGBToLinear();
  const crestColor = new THREE.Color(0x52c7e8).convertSRGBToLinear();
  const tempColor = new THREE.Color();

  const gridLines = buildOceanGridLines(boardSpan, gridSize, 2);
  scene.add(gridLines.mesh);

  const shipsGroup = new THREE.Group();
  scene.add(shipsGroup);

  const activeShips = [];
  let lastShips = [];
  let activeModelUrl = nautilusModelUrl;
  let glbTemplate = null;
  let disposed = false;

  // Kick off GLB load immediately and swap existing ships once ready
  loadNautilusGlbTemplate(activeModelUrl)
    .then((template) => {
      if (disposed) return;
      glbTemplate = template;
      if (lastShips.length > 0) {
        rebuildShips();
      }
    })
    .catch((err) => {
      console.warn("Falling back to procedural Nautilus mesh:", err);
    });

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
      entry.built.dispose?.();
    }
    activeShips.length = 0;
  }

  function createVesselVisual(length) {
    if (glbTemplate) {
      const clone = glbTemplate.clone(true);
      // Clone materials per vessel so damage tinting doesn't leak across ships
      clone.traverse((child) => {
        if (child.isMesh && child.material) {
          child.material = child.material.clone();
        }
      });

      const wrapper = new THREE.Group();
      const spanScale = Math.max(0.75, length * 0.72);
      clone.scale.multiply(new THREE.Vector3(spanScale, 0.7, 0.75));
      wrapper.add(clone);

      return {
        mesh: wrapper,
        setDamageState: (state) => applyDamageTint(wrapper, state),
        applyWaveMotion: (baseX, baseZ, yaw, elapsed, phaseOffset) =>
          defaultWaveMotion(wrapper, baseX, baseZ, yaw, elapsed, phaseOffset),
        dispose: () => {
          wrapper.traverse((child) => {
            if (child.isMesh && child.material) {
              const mats = Array.isArray(child.material)
                ? child.material
                : [child.material];
              mats.forEach((m) => m.dispose?.());
            }
          });
        },
      };
    }

    return buildDynamicShipMesh(SHIP_ARCHETYPES.NAUTILUS, length, {
      buildNautilusMesh: customBuildNautilusMesh,
    });
  }

  function placeVesselOnGrid(ship, idx) {
    const length = Number(ship.length ?? ship.size ?? 3);
    const built = createVesselVisual(length);

    const isVertical = ship.orientation === "V";
    const row = Math.max(0, Math.min(gridSize - 1, Number(ship.row ?? 0)));
    const col = Math.max(0, Math.min(gridSize - 1, Number(ship.col ?? 0)));

    const spanOffset = (length - 1) * cellSize * 0.5;
    const startX = -boardSpan * 0.5 + (col + 0.5) * cellSize;
    const startZ = -boardSpan * 0.5 + (row + 0.5) * cellSize;

    const baseX = isVertical ? startX : startX + spanOffset;
    const baseZ = isVertical ? startZ + spanOffset : startZ;
    const yaw = isVertical ? 0 : Math.PI * 0.5;

    built.mesh.position.set(baseX, 0.14, baseZ);
    built.mesh.rotation.y = yaw;
    built.setDamageState({
      hits: Number(ship.hits ?? 0),
      sunk: Boolean(ship.sunk),
    });
    built.applyWaveMotion(baseX, baseZ, yaw, 0, idx * 0.85);

    shipsGroup.add(built.mesh);
    activeShips.push({ built, baseX, baseZ, yaw, phaseOffset: idx * 0.85 });
  }

  function rebuildShips() {
    clearShips();
    if (lastShips.length > 0) {
      lastShips.forEach((ship, idx) => placeVesselOnGrid(ship, idx));
    }
  }

  function syncShips(
    ships = [],
    {
      preserveIfEmpty = false,
      previewNautilus = false,
      nautilusModelUrl: nextUrl,
    } = {}
  ) {
    if (nextUrl && nextUrl !== activeModelUrl) {
      activeModelUrl = nextUrl;
      loadNautilusGlbTemplate(activeModelUrl)
        .then((template) => {
          if (disposed) return;
          glbTemplate = template;
          rebuildShips();
        })
        .catch((err) => {
          console.warn("Falling back to procedural Nautilus mesh:", err);
        });
    }

    const parsed = extractVessels(ships);
    if (parsed.length === 0 && preserveIfEmpty && lastShips.length > 0) {
      resize();
      updateOceanAndShips(0);
      renderer.render(scene, camera);
      return;
    }

    lastShips = parsed;
    clearShips();

    if (lastShips.length > 0) {
      lastShips.forEach((ship, idx) => placeVesselOnGrid(ship, idx));
    } else if (previewNautilus) {
      placeVesselOnGrid(
        {
          id: "nautilus_preview",
          name: "Nautilus",
          row: 4,
          col: 2,
          length: 4,
          orientation: "H",
          hits: 0,
          sunk: false,
        },
        0
      );
    }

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
      disposed = true;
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
    layer = createBoardThreeShipLayer(targetEl, {
      gridSize,
      nautilusModelUrl: sizeOrOptions?.nautilusModelUrl,
    });
    layersByTarget.set(keyEl, layer);
  }

  layer.syncShips(fleetOrBoardData, {
    preserveIfEmpty: true,
    previewNautilus: Boolean(sizeOrOptions?.previewNautilus),
    nautilusModelUrl: sizeOrOptions?.nautilusModelUrl,
  });
  return layer;
}