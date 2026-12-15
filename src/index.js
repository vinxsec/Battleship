import './style/styles.css';
import './style/eyes2oceans.css';
import './style/chronicle.css';
import './style/intro.overlay.css';

import * as THREE from 'three';
import { createGameController } from './game.controller.js';
import { createDomRenderer } from './dom.js';
import { createNautilusMenu, GAME_PHASES } from './menu.js';

function ensureBoardLayout() {
  let main = document.querySelector('main');
  if (!main) {
    main = document.createElement('main');
    document.body.appendChild(main);
  }

  let heading = main.querySelector('h1');
  if (!heading) {
    heading = document.createElement('h1');
    heading.textContent = 'Battleship';
    main.appendChild(heading);
  }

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

function ensureMenuTrigger(onToggle) {
  let btn = document.querySelector('#nautilus-menu-toggle');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'nautilus-menu-toggle';
    btn.type = 'button';
    btn.textContent = 'Menu';
    const heading = document.querySelector('h1');
    if (heading && heading.parentNode) {
      heading.insertAdjacentElement('afterend', btn);
    } else {
      document.body.prepend(btn);
    }
  }
  btn.addEventListener('click', onToggle);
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
    closeBtn.textContent = 'Close Menu';
    Object.assign(closeBtn.style, {
      position: 'fixed',
      top: '18px',
      right: '22px',
      zIndex: '60',
      padding: '10px 16px',
      background: '#26150f',
      color: '#f4e7ce',
      border: '2px solid #c49149',
      fontFamily: 'Georgia, serif',
      fontSize: '14px',
      cursor: 'pointer',
      display: 'none',
    });
    closeBtn.addEventListener('click', onClose);

    document.body.append(carpet, closeBtn);
  }

  const closeBtn = document.querySelector('#nautilus-menu-close');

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
const game = createGameController();

let nautilusMenu = null;
let mountEl = null;
let renderer3D = null;
let camera3D = null;
let scene3D = null;
let carpetCtrl = null;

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
    renderWithPortholes();
  },
  onStartBattleClick: () => {
    game.startBattle();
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
      renderWithPortholes();
    }
  },
});

nautilusMenu = createNautilusMenu({
  onStartGame: (slotId) => {
    game.startGame?.(slotId);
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
    renderWithPortholes();
  },
  onSaveGame: (slotId) => {
    game.saveGame(slotId);
    renderWithPortholes();
  },
  onDiveAndEngage: () => {
    game.startBattle();
    nautilusMenu.setPhase(GAME_PHASES.ENGAGED);
    renderWithPortholes();
  },
  onSurfaceAndReset: () => {
    game.reset();
    nautilusMenu.setPhase(GAME_PHASES.FLEET_SETUP);
    renderWithPortholes();
  },
  onMenuChange: (snap) => {
    carpetCtrl?.setCarpetOpen(snap.isOpen);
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
  removeDuplicateControls();
}

carpetCtrl = createNemoCarpetOverlay(() => {
  nautilusMenu.closeMenu();
});

ensureMenuTrigger(() => {
  nautilusMenu.toggleMenu();
});

mountThreeMenu(nautilusMenu);
renderWithPortholes();