import * as THREE from "three";

export const GAME_PHASES = Object.freeze({
  TITLE: "title",
  SLOT_SELECT: "slot_select",
  FLEET_SETUP: "fleet_setup",
  ENGAGED: "engaged",
  SURFACED: "surfaced",
});

const CONTROL_SPECS = [
  {
    id: "startGame",
    label: "START GAME",
    sublabel: "OPEN SLOTS",
    phases: [
      GAME_PHASES.TITLE,
      GAME_PHASES.SLOT_SELECT,
      GAME_PHASES.FLEET_SETUP,
      GAME_PHASES.ENGAGED,
      GAME_PHASES.SURFACED,
    ],
    shutterType: "hinge",
    initiallyUncovered: true,
  },
  {
    id: "chooseSlot",
    label: "CHOOSE SLOT",
    sublabel: "SELECT LOG",
    phases: [
      GAME_PHASES.SLOT_SELECT,
      GAME_PHASES.FLEET_SETUP,
      GAME_PHASES.ENGAGED,
      GAME_PHASES.SURFACED,
    ],
    shutterType: "slide",
    initiallyUncovered: false,
  },
  {
    id: "chartFleet",
    label: "CHART FLEET",
    sublabel: "RANDOMIZE",
    phases: [GAME_PHASES.FLEET_SETUP, GAME_PHASES.SURFACED],
    shutterType: "slide",
    initiallyUncovered: false,
  },
  {
    id: "saveGame",
    label: "SAVE GAME",
    sublabel: "STORE LOG",
    phases: [GAME_PHASES.FLEET_SETUP, GAME_PHASES.ENGAGED, GAME_PHASES.SURFACED],
    shutterType: "hinge",
    initiallyUncovered: false,
  },
  {
    id: "diveAndEngage",
    label: "DIVE",
    sublabel: "ENGAGE",
    phases: [GAME_PHASES.FLEET_SETUP, GAME_PHASES.SURFACED],
    shutterType: "hinge",
    initiallyUncovered: false,
  },
  {
    id: "surfaceAndReset",
    label: "RESURFACE",
    sublabel: "RESET",
    phases: [GAME_PHASES.ENGAGED, GAME_PHASES.SURFACED],
    shutterType: "slide",
    initiallyUncovered: false,
  },
];

function createWindowInteriorTexture(label, sublabel, { active = false, slotLabel = "" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(256, 220, 30, 256, 256, 256);
  grad.addColorStop(0, active ? "#1d5b6b" : "#112b34");
  grad.addColorStop(0.7, "#091920");
  grad.addColorStop(1, "#050d12");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = active ? "rgba(150, 232, 245, 0.45)" : "rgba(120, 175, 190, 0.2)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 185, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(256, 256, 145, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(24, 16, 11, 0.88)";
  ctx.fillRect(54, 196, 404, 120);
  ctx.strokeStyle = active ? "#e2b26b" : "#8c6638";
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 196, 404, 120);

  ctx.fillStyle = "#f7ead2";
  ctx.font = '700 42px Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 242);

  ctx.fillStyle = active ? "#9ce2ee" : "#b99c72";
  ctx.font = '600 22px Georgia, "Times New Roman", serif';
  const detail = slotLabel ? `${sublabel} • ${slotLabel.toUpperCase()}` : sublabel;
  ctx.fillText(detail, 256, 286);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createShutterTexture(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1c140e";
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "#9e713c";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 226, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#291d14";
  ctx.fillRect(76, 206, 360, 100);
  ctx.strokeStyle = "#c49354";
  ctx.lineWidth = 3;
  ctx.strokeRect(76, 206, 360, 100);

  ctx.fillStyle = "#e8d6b7";
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildNemoCabinet(totalWidth, totalHeight, mahoganyMat, darkWoodMat, brassMat) {
  const cabinet = new THREE.Group();
  cabinet.name = "nemo_cabinet_shelves";

  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.4, totalHeight + 0.3, 0.08),
    darkWoodMat
  );
  backPanel.position.set(0, 0, -0.22);
  cabinet.add(backPanel);

  const topShelf = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.7, 0.28, 0.52),
    mahoganyMat
  );
  topShelf.position.set(0, totalHeight * 0.5 + 0.1, -0.02);

  const topBrassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.72, 0.055, 0.54),
    brassMat
  );
  topBrassTrim.position.set(0, totalHeight * 0.5 - 0.05, 0.01);

  const bottomShelf = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.76, 0.32, 0.6),
    mahoganyMat
  );
  bottomShelf.position.set(0, -(totalHeight * 0.5 + 0.12), 0.02);

  const bottomBrassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.78, 0.06, 0.62),
    brassMat
  );
  bottomBrassTrim.position.set(0, -(totalHeight * 0.5 + 0.28), 0.04);

  cabinet.add(topShelf, topBrassTrim, bottomShelf, bottomBrassTrim);

  const dividerCount = 7;
  for (let i = 0; i < dividerCount; i++) {
    const frac = i / (dividerCount - 1) - 0.5;
    const x = frac * (totalWidth + 0.35);
    const isOuter = i === 0 || i === dividerCount - 1;

    const post = new THREE.Mesh(
      new THREE.BoxGeometry(isOuter ? 0.28 : 0.14, totalHeight + 0.1, isOuter ? 0.46 : 0.3),
      isOuter ? mahoganyMat : darkWoodMat
    );
    post.position.set(x, 0, isOuter ? -0.04 : -0.1);
    cabinet.add(post);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(isOuter ? 0.16 : 0.095, 16, 16),
      brassMat
    );
    finial.position.set(x, totalHeight * 0.5 + 0.3, isOuter ? 0.06 : 0.02);
    cabinet.add(finial);

    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.34, 0.38),
      mahoganyMat
    );
    bracket.position.set(x, -(totalHeight * 0.5 + 0.42), 0.06);
    cabinet.add(bracket);
  }

  return cabinet;
}

function createNautilusPorthole({
  id,
  label,
  sublabel,
  radius = 1.15,
  shutterType = "slide",
  brassMat,
}) {
  const root = new THREE.Group();
  root.name = `nautilus_porthole_${id}`;

  const hullIronMat = new THREE.MeshStandardMaterial({
    color: 0x2f241c,
    metalness: 0.75,
    roughness: 0.38,
  });

  const interiorTex = createWindowInteriorTexture(label, sublabel, { active: false });
  const interiorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.09, 56),
    new THREE.MeshBasicMaterial({ map: interiorTex })
  );
  interiorMesh.position.z = -0.02;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x79d5e6,
    transparent: true,
    opacity: 0.18,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const glassPane = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.09, 56),
    glassMat
  );
  glassPane.position.z = 0.01;

  const outerCasing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.14, 20, 56),
    hullIronMat
  );
  const innerBezel = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.1, 0.055, 16, 56),
    brassMat
  );
  innerBezel.position.z = 0.05;

  const boltGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.06, 12);
  boltGeo.rotateX(Math.PI / 2);
  const boltCount = 16;
  for (let i = 0; i < boltCount; i++) {
    const angle = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, brassMat);
    bolt.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
      0.12
    );
    bolt.rotation.z = angle;
    root.add(bolt);
  }

  const shutterTex = createShutterTexture(label);
  const shutterPivot = new THREE.Group();
  const shutterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.06, 56),
    new THREE.MeshStandardMaterial({
      map: shutterTex,
      metalness: 0.65,
      roughness: 0.42,
    })
  );

  const shutterRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.07, 0.032, 12, 56),
    brassMat
  );
  shutterRim.position.z = 0.015;

  if (shutterType === "hinge") {
    shutterPivot.position.set(-(radius - 0.06), 0, 0.09);
    shutterDisc.position.set(radius - 0.06, 0, 0);
    shutterRim.position.set(radius - 0.06, 0, 0.015);
    shutterPivot.add(shutterDisc, shutterRim);
  } else {
    shutterPivot.position.set(0, 0, 0.09);
    shutterPivot.add(shutterDisc, shutterRim);
  }

  [
    interiorMesh,
    glassPane,
    outerCasing,
    innerBezel,
    shutterDisc,
    shutterRim,
  ].forEach((mesh) => {
    mesh.userData.portholeId = id;
    mesh.userData.portholeLabel = label;
  });

  root.add(interiorMesh, glassPane, outerCasing, innerBezel, shutterPivot);

  let targetOpen = 0;
  let currentOpen = 0;
  let hovered = false;
  let enabled = false;
  let slotLabel = "";

  function refreshInterior() {
    const nextTex = createWindowInteriorTexture(label, sublabel, {
      active: enabled || hovered,
      slotLabel,
    });
    interiorMesh.material.map = nextTex;
    interiorMesh.material.needsUpdate = true;
    interiorTex.dispose();
  }

  function setUncovered(isOpen) {
    targetOpen = isOpen ? 1 : 0;
  }

  function setHovered(isHovered) {
    const next = Boolean(isHovered);
    if (next !== hovered) {
      hovered = next;
      brassMat.emissive.setHex(hovered ? 0x5c3b14 : 0x000000);
      brassMat.emissiveIntensity = hovered ? 0.65 : 0;
      refreshInterior();
    }
  }

  function setEnabled(isEnabled, nextSlot = "") {
    const changed = Boolean(isEnabled) !== enabled || nextSlot !== slotLabel;
    enabled = Boolean(isEnabled);
    slotLabel = nextSlot || "";
    hullIronMat.color.setHex(enabled ? 0x3b2c20 : 0x1d1713);
    if (changed) {
      refreshInterior();
    }
  }

  function update(dt) {
    const speed = 8.0;
    currentOpen += (targetOpen - currentOpen) * Math.min(1, dt * speed);

    if (shutterType === "hinge") {
      shutterPivot.rotation.y = -currentOpen * (Math.PI * 0.72);
    } else {
      shutterPivot.position.x = -currentOpen * (radius * 2.15);
    }
  }

  function dispose() {
    interiorMesh.material.map?.dispose();
    shutterTex.dispose();
  }

  return {
    id,
    label,
    mesh: root,
    setUncovered,
    setHovered,
    setEnabled,
    update,
    dispose,
  };
}

export function createNautilusMenu(actions = {}) {
  const state = {
    isOpen: false,
    phase: GAME_PHASES.TITLE,
    activeSlot: null,
    controls: {},
  };

  function revealChooseSlot() {
    state.phase = GAME_PHASES.SLOT_SELECT;
    if (state.controls.chooseSlot) {
      state.controls.chooseSlot.uncovered = true;
    }
    syncVisuals();
    actions.onStartGame?.(state.activeSlot);
  }

  function revealActionWindows() {
    state.phase = GAME_PHASES.FLEET_SETUP;
    ["chartFleet", "saveGame", "diveAndEngage", "surfaceAndReset"].forEach((id) => {
      if (state.controls[id]) {
        state.controls[id].uncovered = true;
      }
    });
    syncVisuals();
    actions.onChooseSlot?.(state.activeSlot);
  }

  const actionMap = {
    startGame: revealChooseSlot,
    chooseSlot: revealActionWindows,
    chartFleet: () => actions.onChartFleet?.(),
    saveGame: () => actions.onSaveGame?.(state.activeSlot),
    diveAndEngage: () => {
      state.phase = GAME_PHASES.ENGAGED;
      syncVisuals();
      actions.onDiveAndEngage?.();
    },
    surfaceAndReset: () => {
      state.phase = GAME_PHASES.FLEET_SETUP;
      syncVisuals();
      actions.onSurfaceAndReset?.();
    },
  };

  const portholes = new Map();
  const group = new THREE.Group();
  group.name = "nautilus_menu_portholes";
  group.visible = false;

  const portholeRadius = actions.portholeRadius ?? 1.15;
  const spacing = actions.spacing ?? 2.35;
  const totalWidth = (CONTROL_SPECS.length - 1) * spacing + portholeRadius * 2.3;
  const totalHeight = portholeRadius * 2.45;

  const mahoganyMat = new THREE.MeshStandardMaterial({
    color: 0x3b1d12,
    metalness: 0.22,
    roughness: 0.42,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x1d110c,
    metalness: 0.18,
    roughness: 0.55,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc49149,
    metalness: 0.85,
    roughness: 0.28,
  });

  const cabinet = buildNemoCabinet(
    totalWidth,
    totalHeight,
    mahoganyMat,
    darkWoodMat,
    brassMat
  );
  group.add(cabinet);

  CONTROL_SPECS.forEach((spec, index) => {
    state.controls[spec.id] = {
      id: spec.id,
      label: spec.label,
      uncovered: Boolean(spec.initiallyUncovered),
      phases: spec.phases,
      action: actionMap[spec.id],
    };

    const porthole = createNautilusPorthole({
      id: spec.id,
      label: spec.label,
      sublabel: spec.sublabel,
      radius: portholeRadius,
      shutterType: spec.shutterType,
      brassMat,
    });

    const offsetX = (index - (CONTROL_SPECS.length - 1) / 2) * spacing;
    porthole.mesh.position.set(offsetX, 0, 0.04);

    portholes.set(spec.id, porthole);
    group.add(porthole.mesh);
  });

  function syncVisuals() {
    group.visible = state.isOpen;
    const snap = getSnapshot();
    for (const ctrl of snap.controls) {
      const p = portholes.get(ctrl.id);
      if (!p) continue;
      p.setUncovered(ctrl.uncovered);
      p.setEnabled(ctrl.enabled, ctrl.id === "chooseSlot" ? state.activeSlot : "");
    }
    actions.onMenuChange?.(snap);
  }

  function openMenu() {
    state.isOpen = true;
    syncVisuals();
  }

  function closeMenu() {
    state.isOpen = false;
    setHovered(null);
    syncVisuals();
  }

  function toggleMenu() {
    state.isOpen = !state.isOpen;
    if (!state.isOpen) {
      setHovered(null);
    }
    syncVisuals();
    return state.isOpen;
  }

  function isOpen() {
    return state.isOpen;
  }

  function setUncovered(controlId, uncovered = true) {
    const ctrl = state.controls[controlId];
    if (!ctrl) return null;
    ctrl.uncovered = Boolean(uncovered);
    syncVisuals();
    return ctrl;
  }

  function toggleCover(controlId) {
    const ctrl = state.controls[controlId];
    if (!ctrl) return null;
    ctrl.uncovered = !ctrl.uncovered;
    syncVisuals();
    return ctrl;
  }

  function uncoverAll(uncovered = true) {
    Object.values(state.controls).forEach((ctrl) => {
      ctrl.uncovered = Boolean(uncovered);
    });
    syncVisuals();
  }

  function triggerControl(controlId) {
    const ctrl = state.controls[controlId];
    if (!ctrl || !ctrl.uncovered) return false;
    if (!ctrl.phases.includes(state.phase)) return false;
    ctrl.action?.();
    return true;
  }

  function handlePortholeClick(controlId) {
    const ctrl = state.controls[controlId];
    if (!ctrl) return false;
    if (!ctrl.uncovered) {
      setUncovered(controlId, true);
      return false;
    }
    return triggerControl(controlId);
  }

  function setHovered(controlId) {
    for (const [id, porthole] of portholes.entries()) {
      porthole.setHovered(id === controlId);
    }
  }

  function setPhase(nextPhase) {
    state.phase = nextPhase;
    syncVisuals();
  }

  function setSlot(slotId) {
    state.activeSlot = slotId;
    syncVisuals();
  }

  function getSnapshot() {
    return {
      isOpen: state.isOpen,
      phase: state.phase,
      activeSlot: state.activeSlot,
      controls: Object.values(state.controls).map((c) => ({
        ...c,
        enabled: c.uncovered && c.phases.includes(state.phase),
      })),
    };
  }

  function update(dt) {
    if (!state.isOpen && !group.visible) return;
    for (const porthole of portholes.values()) {
      porthole.update(dt);
    }
  }

  function dispose() {
    for (const porthole of portholes.values()) {
      porthole.dispose();
    }
    mahoganyMat.dispose();
    darkWoodMat.dispose();
    brassMat.dispose();
  }

  syncVisuals();

  return {
    group,
    portholes,
    openMenu,
    closeMenu,
    toggleMenu,
    isOpen,
    getSnapshot,
    setPhase,
    setSlot,
    setUncovered,
    toggleCover,
    uncoverAll,
    triggerControl,
    handlePortholeClick,
    setHovered,
    update,
    dispose,
  };
}