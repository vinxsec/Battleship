import './style/styles.css';
import './style/eyes2oceans.css';
import './style/chronicle.css';
import './style/intro.overlay.css';

import * as THREE from 'three';
import nautilusGlbUrl from './assets/nautilus.glb';
import { createGameController } from './game.controller.js';
import { createDomRenderer } from './dom.js';
import { createNautilusMenu, GAME_PHASES } from './menu.js';
import { mountWheelhouseBackground } from './ships/wheelhouse.bg.js';
import { createBoardThreeShipLayer } from './ships/ship.renderer.js';
import { buildNautilusMesh } from './ships/nauti.js';

const GAME_TITLE = 'Battleship: 20,000 Leagues Under the Sea × One Piece';

function createNovelPageTexture(titleText) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');

  // Rich aged novel page with warm parchment shading
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, '#e3cca2');
  grad.addColorStop(0.5, '#f4e6c9');
  grad.addColorStop(1, '#d6b988');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper grain & foxing
  for (let i = 0; i < 360; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const r = 0.8 + Math.random() * 2.4;
    ctx.fillStyle =
      Math.random() > 0.5
        ? 'rgba(65, 38, 16, 0.08)'
        : 'rgba(255, 252, 242, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp double book-page border
  ctx.strokeStyle = 'rgba(58, 34, 14, 0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 22, canvas.width - 56, canvas.height - 44);

  ctx.strokeStyle = 'rgba(138, 42, 30, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 36, canvas.width - 84, canvas.height - 72);

  // Large, legible letterpress typography
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const parts = titleText.split('×');
  const mainLine = (parts[0] || titleText).trim().toUpperCase();
  const subLine = parts[1] ? `× ${parts[1].trim().toUpperCase()}` : '';

  ctx.fillStyle = 'rgba(30, 16, 6, 0.25)';
  ctx.font = '700 88px Georgia, "Times New Roman", serif';
  ctx.fillText(mainLine, canvas.width * 0.5 + 3, subLine ? 148 : 212);

  ctx.fillStyle = '#1d1007';
  ctx.font = '700 88px Georgia, "Times New Roman", serif';
  ctx.fillText(mainLine, canvas.width * 0.5, subLine ? 145 : 210);

  if (subLine) {
    ctx.fillStyle = '#6e1d14';
    ctx.font = '700 72px Georgia, "Times New Roman", serif';
    ctx.fillText(subLine, canvas.width * 0.5, 255);
  }

  ctx.fillStyle = '#4a2d14';
  ctx.font = 'italic 700 28px Georgia, "Times New Roman", serif';
  ctx.fillText('TWENTY THOUSAND LEAGUES UNDER THE SEA', canvas.width * 0.5, 345);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function mountDynamicNovelPageTitle(headingEl) {
  const hostParent = headingEl?.parentNode || document.body;
  let wrap = document.querySelector('#novel-page-title-3d');
  if (wrap) return wrap;

  wrap = document.createElement('div');
  wrap.id = 'novel-page-title-3d';
  Object.assign(wrap.style, {
    position: 'relative',
    width: 'min(96vw, 1120px)',
    height: '220px',
    margin: '6px auto 8px',
    pointerEvents: 'none',
    zIndex: '3',
  });

  if (headingEl) {
    headingEl.style.position = 'absolute';
    headingEl.style.width = '1px';
    headingEl.style.height = '1px';
    headingEl.style.overflow = 'hidden';
    headingEl.style.clipPath = 'inset(50%)';
    headingEl.style.whiteSpace = 'nowrap';
    headingEl.insertAdjacentElement('afterend', wrap);
  } else {
    hostParent.prepend(wrap);
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
  camera.position.set(0, 0.08, 5.4);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xfff6e5, 1.55));
  const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.4);
  keyLight.position.set(2, 3, 6);
  scene.add(keyLight);

  const pageTex = createNovelPageTexture(GAME_TITLE);
  const pageGeo = new THREE.PlaneGeometry(5.4, 1.45, 48, 12);
  const basePos = Float32Array.from(pageGeo.attributes.position.array);

  const pageMat = new THREE.MeshStandardMaterial({
    map: pageTex,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const pageMesh = new THREE.Mesh(pageGeo, pageMat);
  scene.add(pageMesh);

  // Brass corner pins anchoring the novel page
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    metalness: 0.88,
    roughness: 0.25,
  });
  const pinGeo = new THREE.SphereGeometry(0.052, 14, 14);
  [
    [-2.52, 0.58, 0.06],
    [2.52, 0.58, 0.06],
    [-2.52, -0.58, 0.06],
    [2.52, -0.58, 0.06],
  ].forEach(([px, py, pz]) => {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.set(px, py, pz);
    scene.add(pin);
  });

  function resizePage() {
    const w = Math.max(280, wrap.clientWidth || 960);
    const h = Math.max(120, wrap.clientHeight || 220);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  const ro = new ResizeObserver(resizePage);
  ro.observe(wrap);
  resizePage();

  const t0 = performance.now();

  function tick(now) {
    const t = (now - t0) / 1000;
    const attr = pageGeo.attributes.position;

    for (let i = 0; i < attr.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const edgeLift = Math.pow(Math.abs(bx) / 2.7, 2.2) * 0.08;
      const waveZ =
        Math.sin(bx * 1.4 + t * 2.0) * 0.035 +
        Math.cos(by * 2.5 - t * 1.5) * 0.016 +
        edgeLift;
      attr.setXYZ(i, bx, by, waveZ);
    }
    attr.needsUpdate = true;
    pageGeo.computeVertexNormals();

    pageMesh.rotation.y = Math.sin(t * 0.85) * 0.035;
    pageMesh.rotation.x = -0.04 + Math.cos(t * 1.1) * 0.015;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
  return wrap;
}

function syncGameTitle() {
  document.title = GAME_TITLE;
  const heading = document.querySelector('h1');
  if (heading && heading.textContent !== GAME_TITLE) {
    heading.textContent = GAME_TITLE;
  }
}

function injectNautilusCurtainStyles() {
  if (document.querySelector('#nautilus-curtain-styles')) return;
  const style = document.createElement('style');
  style.id = 'nautilus-curtain-styles';
  style.textContent = `
    #nautilus-menu-toggle {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin: 8px auto 14px;
      padding: 13px 34px 15px;
      min-width: 190px;
      color: #f6e7c8;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.9);
      cursor: pointer;
      border: 2px solid #b88642;
      border-top: 5px solid #d4a359;
      border-bottom: 4px solid #8f6229;
      border-radius: 3px 3px 10px 10px;
      background-color: #3d0d11;
      background-image:
        repeating-linear-gradient(
          90deg,
          rgba(16, 3, 5, 0.62) 0px,
          rgba(88, 18, 24, 0.35) 9px,
          rgba(128, 28, 36, 0.25) 16px,
          rgba(16, 3, 5, 0.65) 24px
        ),
        radial-gradient(ellipse at top, rgba(168, 42, 50, 0.45), rgba(26, 5, 7, 0.92));
      box-shadow:
        0 8px 20px rgba(0, 0, 0, 0.72),
        inset 0 2px 6px rgba(255, 224, 170, 0.22),
        inset 0 -6px 10px rgba(0, 0, 0, 0.65);
      transition: transform 180ms ease, box-shadow 220ms ease, filter 220ms ease;
    }

    #nautilus-menu-toggle::before {
      content: "";
      position: absolute;
      top: -7px;
      left: -14px;
      right: -14px;
      height: 5px;
      border-radius: 999px;
      background: linear-gradient(180deg, #f0cb88 0%, #b88642 55%, #664419 100%);
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.85);
      pointer-events: none;
    }

    #nautilus-menu-toggle::after {
      content: "";
      position: absolute;
      left: 6px;
      right: 6px;
      bottom: -6px;
      height: 5px;
      background-image: repeating-linear-gradient(
        90deg,
        #d4a359 0px,
        #d4a359 3px,
        transparent 3px,
        transparent 6px
      );
      opacity: 0.9;
      pointer-events: none;
    }

    #nautilus-menu-toggle:hover {
      transform: translateY(-1px);
      filter: brightness(1.12);
      box-shadow:
        0 10px 24px rgba(0, 0, 0, 0.82),
        0 0 14px rgba(212, 163, 89, 0.35),
        inset 0 2px 8px rgba(255, 232, 185, 0.32);
    }

    #nautilus-menu-toggle:active,
    #nautilus-menu-toggle[aria-expanded="true"] {
      transform: translateY(1px);
      background-image:
        repeating-linear-gradient(
          90deg,
          rgba(16, 3, 5, 0.72) 0px,
          rgba(110, 24, 31, 0.42) 6px,
          rgba(145, 34, 43, 0.3) 11px,
          rgba(16, 3, 5, 0.75) 16px
        ),
        radial-gradient(ellipse at center, rgba(185, 52, 60, 0.5), rgba(24, 5, 7, 0.95));
    }

    #nautilus-menu-close {
      position: fixed;
      top: 18px;
      right: 24px;
      z-index: 60;
      padding: 11px 24px 12px;
      color: #f6e7c8;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      cursor: pointer;
      border: 2px solid #b88642;
      border-top: 4px solid #d4a359;
      border-radius: 3px 3px 8px 8px;
      background-color: #3d0d11;
      background-image: repeating-linear-gradient(
        90deg,
        rgba(16, 3, 5, 0.62) 0px,
        rgba(96, 20, 27, 0.38) 8px,
        rgba(16, 3, 5, 0.65) 16px
      );
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.8);
    }

    #nautilus-menu-close:hover {
      filter: brightness(1.15);
    }
  `;
  document.head.appendChild(style);
}

function ensureBoardLayout() {
  let main = document.querySelector('main');
  if (!main) {
    main = document.createElement('main');
    document.body.appendChild(main);
  }
  main.style.position = 'relative';
  main.style.zIndex = '1';

  let heading = main.querySelector('h1');
  if (!heading) {
    heading = document.createElement('h1');
    main.appendChild(heading);
  }
  heading.textContent = GAME_TITLE;
  document.title = GAME_TITLE;
  mountDynamicNovelPageTitle(heading);

  let statusEl = document.querySelector('#status');
  if (!statusEl) {
    statusEl = document.createElement('div');
    statusEl.id = 'status';
    main.appendChild(statusEl);
  }

  let boardsWrap = main.querySelector('.boards');
  if (!boardsWrap) {
    boardsWrap = document.createElement('div');
    boardsWrap.className = 'boards';
    main.appendChild(boardsWrap);
  }

  let playerBoardEl = document.querySelector('#player-board');
  if (!playerBoardEl) {
    const sec = document.createElement('section');
    const h2 = document.createElement('h2');
    h2.textContent = 'Player Fleet';
    playerBoardEl = document.createElement('div');
    playerBoardEl.id = 'player-board';
    playerBoardEl.className = 'board';
    sec.append(h2, playerBoardEl);
    boardsWrap.appendChild(sec);
  }

  let enemyBoardEl = document.querySelector('#enemy-board');
  if (!enemyBoardEl) {
    const sec = document.createElement('section');
    const h2 = document.createElement('h2');
    h2.textContent = 'Enemy Waters';
    enemyBoardEl = document.createElement('div');
    enemyBoardEl.id = 'enemy-board';
    enemyBoardEl.className = 'board';
    sec.append(h2, enemyBoardEl);
    boardsWrap.appendChild(sec);
  }

  return { playerBoardEl, enemyBoardEl, statusEl };
}

function removeDuplicateControls() {
  document.querySelectorAll('.controls').forEach((bar) => {
    bar.remove();
  });
}

function extractBoardShips(boardLike) {
  if (!boardLike) return [];
  if (Array.isArray(boardLike.placements)) return boardLike;
  if (Array.isArray(boardLike)) return boardLike;
  if (Array.isArray(boardLike.ships)) return boardLike.ships;
  if (boardLike.ships instanceof Map) return Array.from(boardLike.ships.values());
  if (boardLike.board) return extractBoardShips(boardLike.board);
  if (boardLike.gameboard) return extractBoardShips(boardLike.gameboard);
  return [];
}

function syncThreeShipLayers(controller, playerLayer, enemyLayer) {
  const state = controller.getState?.() ?? controller.state ?? controller;

  const playerSource =
    controller.getPlayerBoard?.() ??
    state?.human?.board ??
    state?.human?.gameboard ??
    state?.player?.board ??
    state?.player?.gameboard ??
    controller.humanBoard ??
    controller.playerBoard ??
    controller.getPlayerShips?.() ??
    state?.human?.ships ??
    state?.player?.ships ??
    controller.playerShips;

  const enemySource =
    controller.getEnemyBoard?.() ??
    state?.ai?.board ??
    state?.ai?.gameboard ??
    state?.enemy?.board ??
    state?.enemy?.gameboard ??
    controller.aiBoard ??
    controller.enemyBoard ??
    controller.getRevealedEnemyShips?.() ??
    state?.ai?.ships ??
    state?.enemy?.ships ??
    controller.enemyShips;

  playerLayer?.syncShips(extractBoardShips(playerSource), {
    previewNautilus: true,
    nautilusModelUrl: nautilusGlbUrl,
  });
  enemyLayer?.syncShips(extractBoardShips(enemySource), {
    nautilusModelUrl: nautilusGlbUrl,
  });
}

function ensureMenuTrigger(onToggle) {
  injectNautilusCurtainStyles();
  let btn = document.querySelector('#nautilus-menu-toggle');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'nautilus-menu-toggle';
    btn.type = 'button';
    btn.textContent = 'Menu';
    btn.setAttribute('aria-expanded', 'false');
    const titleBanner =
      document.querySelector('#novel-page-title-3d') || document.querySelector('h1');
    if (titleBanner && titleBanner.parentNode) {
      titleBanner.insertAdjacentElement('afterend', btn);
    } else {
      document.body.prepend(btn);
    }
  }
  btn._nautilusToggleHandler = onToggle;
  if (!btn.dataset.wired) {
    btn.dataset.wired = 'true';
    btn.addEventListener('click', () => {
      btn._nautilusToggleHandler?.();
    });
  }
  return btn;
}

function createNemoCarpetOverlay(onClose) {
  let carpet = document.querySelector('#nemo-carpet-overlay');
  if (!carpet) {
    carpet = document.createElement('div');
    carpet.id = 'nemo-carpet-overlay';
    Object.assign(carpet.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '40',
      pointerEvents: 'none',
      opacity: '0',
      transform: 'scaleY(0)',
      transformOrigin: 'top center',
      transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease',
      backgroundColor: '#1b0d0a',
      backgroundImage: `
        repeating-linear-gradient(
          90deg,
          rgba(196, 145, 73, 0.14) 0px,
          rgba(196, 145, 73, 0.14) 2px,
          transparent 2px,
          transparent 48px
        ),
        repeating-linear-gradient(
          0deg,
          rgba(196, 145, 73, 0.12) 0px,
          rgba(196, 145, 73, 0.12) 2px,
          transparent 2px,
          transparent 48px
        ),
        radial-gradient(circle at center, rgba(64, 24, 16, 0.75) 0%, rgba(18, 9, 7, 0.98) 100%)
      `,
      borderBottom: '8px solid #b88642',
      boxShadow: '0 18px 48px rgba(0, 0, 0, 0.85)',
    });

    const closeBtn = document.createElement('button');
    closeBtn.id = 'nautilus-menu-close';
    closeBtn.type = 'button';
    closeBtn.textContent = 'Draw Curtain';
    closeBtn.style.display = 'none';
    closeBtn.addEventListener('click', () => {
      closeBtn._nautilusCloseHandler?.();
    });

    document.body.append(carpet, closeBtn);
  }

  const closeBtn = document.querySelector('#nautilus-menu-close');
  if (closeBtn) {
    closeBtn._nautilusCloseHandler = onClose;
  }

  function setCarpetOpen(open) {
    if (open) {
      carpet.style.pointerEvents = 'auto';
      carpet.style.opacity = '1';
      carpet.style.transform = 'scaleY(1)';
      if (closeBtn) closeBtn.style.display = 'block';
    } else {
      carpet.style.pointerEvents = 'none';
      carpet.style.transform = 'scaleY(0)';
      carpet.style.opacity = '0';
      if (closeBtn) closeBtn.style.display = 'none';
    }
  }

  return { setCarpetOpen };
}

const { playerBoardEl, enemyBoardEl, statusEl } = ensureBoardLayout();
const wheelhouseBg = mountWheelhouseBackground();
const shipLayerOptions = {
  gridSize: 10,
  nautilusModelUrl: nautilusGlbUrl,
  buildNautilusMesh,
};
const playerShipLayer = createBoardThreeShipLayer(playerBoardEl, shipLayerOptions);
const enemyShipLayer = createBoardThreeShipLayer(enemyBoardEl, shipLayerOptions);
const game = createGameController();

window.nautilusAssetUrl = nautilusGlbUrl;

let nautilusMenu = null;
let mountEl = null;
let renderer3D = null;
let camera3D = null;
let scene3D = null;
let carpetCtrl = null;
let menuTriggerBtn = null;

function resize3D() {
  if (!mountEl || !renderer3D || !camera3D) return;
  const w = Math.max(320, window.innerWidth);
  const h = Math.max(320, window.innerHeight);
  camera3D.aspect = w / h;
  camera3D.updateProjectionMatrix();
  renderer3D.setSize(w, h);

  if (nautilusMenu?.group) {
    const fitScale = Math.min(1, w / 1620);
    nautilusMenu.group.scale.setScalar(Math.max(0.45, fitScale));
  }
}

function mountThreeMenu(menuInstance) {
  mountEl = document.createElement('div');
  mountEl.id = 'nautilus-menu-drawer';
  Object.assign(mountEl.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    display: 'none',
    zIndex: '50',
    pointerEvents: 'none',
  });

  document.body.appendChild(mountEl);

  scene3D = new THREE.Scene();
  camera3D = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera3D.position.set(0, 0, 12.2);

  renderer3D = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer3D.outputColorSpace = THREE.SRGBColorSpace;
  mountEl.appendChild(renderer3D.domElement);

  scene3D.add(new THREE.AmbientLight(0xe6d6bc, 1.4));
  const keyLight = new THREE.DirectionalLight(0xfff4de, 2.1);
  keyLight.position.set(3, 4, 6);
  scene3D.add(keyLight);

  const rimLight = new THREE.PointLight(0x6bd0e2, 1.7, 20);
  rimLight.position.set(-3, -1, 4);
  scene3D.add(rimLight);

  scene3D.add(menuInstance.group);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function pickPorthole(clientX, clientY) {
    const rect = renderer3D.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera3D);
    const hits = raycaster.intersectObjects(menuInstance.group.children, true);
    for (const hit of hits) {
      if (hit.object?.userData?.portholeId) {
        return hit.object.userData.portholeId;
      }
    }
    return null;
  }

  renderer3D.domElement.addEventListener('pointermove', (e) => {
    const id = pickPorthole(e.clientX, e.clientY);
    menuInstance.setHovered(id);
    renderer3D.domElement.style.cursor = id ? 'pointer' : 'default';
  });

  renderer3D.domElement.addEventListener('click', (e) => {
    const id = pickPorthole(e.clientX, e.clientY);
    if (id) {
      menuInstance.handlePortholeClick(id);
    }
  });

  window.addEventListener('resize', resize3D);

  let lastTime = performance.now();
  const startTime = lastTime;

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    playerShipLayer?.update?.(dt, elapsed);
    enemyShipLayer?.update?.(dt, elapsed);

    if (menuInstance.isOpen()) {
      menuInstance.update(dt, elapsed);
      renderer3D.render(scene3D, camera3D);
    }
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

const renderer = createDomRenderer({
  playerBoardEl,
  enemyBoardEl,
  statusEl,
  onRandomizeClick: () => {
    game.randomizeHumanFleet();
    wheelhouseBg?.spinHelm(1.2);
    renderWithPortholes();
  },
  onStartBattleClick: () => {
    game.startBattle();
    wheelhouseBg?.spinHelm(2.0);
    nautilusMenu?.setPhase(GAME_PHASES.ENGAGED);
    renderWithPortholes();
  },
  onSaveClick: () => {
    game.saveGame();
    renderWithPortholes();
  },
  onResetClick: () => {
    game.reset();
    nautilusMenu?.setPhase(GAME_PHASES.FLEET_SETUP);
    renderWithPortholes();
  },
  onEnemyCellClick: (coord) => {
    const outcome = game.playTurn(coord);
    if (outcome.ok) {
      wheelhouseBg?.spinHelm(1.4);
      renderWithPortholes();
    }
  },
});

nautilusMenu = createNautilusMenu({
  onStartGame: (slotId) => {
    game.startGame?.(slotId);
    wheelhouseBg?.spinHelm(1.4);
    renderWithPortholes();
  },
  onChooseSlot: (slotId) => {
    const slots = ['slot-1', 'slot-2', 'slot-3'];
    const nextIndex = slotId ? (slots.indexOf(slotId) + 1) % slots.length : 0;
    const nextSlot = slots[nextIndex];
    nautilusMenu.setSlot(nextSlot);
    game.chooseSlot?.(nextSlot);
    renderWithPortholes();
  },
  onChartFleet: () => {
    game.randomizeHumanFleet();
    wheelhouseBg?.spinHelm(1.2);
    renderWithPortholes();
  },
  onSaveGame: (slotId) => {
    game.saveGame(slotId);
    renderWithPortholes();
  },
  onDiveAndEngage: () => {
    game.startBattle();
    wheelhouseBg?.spinHelm(2.2);
    nautilusMenu.setPhase(GAME_PHASES.ENGAGED);
    renderWithPortholes();
  },
  onSurfaceAndReset: () => {
    game.reset();
    wheelhouseBg?.spinHelm(1.6);
    nautilusMenu.setPhase(GAME_PHASES.FLEET_SETUP);
    renderWithPortholes();
  },
  onMenuChange: (snap) => {
    carpetCtrl?.setCarpetOpen(snap.isOpen);
    if (menuTriggerBtn) {
      menuTriggerBtn.setAttribute('aria-expanded', snap.isOpen ? 'true' : 'false');
    }
    if (mountEl) {
      mountEl.style.display = snap.isOpen ? 'block' : 'none';
      mountEl.style.pointerEvents = snap.isOpen ? 'auto' : 'none';
      if (snap.isOpen) {
        resize3D();
      }
    }
  },
});

window.nautilusMenu = nautilusMenu;

function renderWithPortholes() {
  renderer.renderGame(game);
  syncGameTitle();
  removeDuplicateControls();
  syncThreeShipLayers(game, playerShipLayer, enemyShipLayer);
}

carpetCtrl = createNemoCarpetOverlay(() => {
  nautilusMenu.closeMenu();
});

menuTriggerBtn = ensureMenuTrigger(() => {
  nautilusMenu.toggleMenu();
});

mountThreeMenu(nautilusMenu);
renderWithPortholes();
