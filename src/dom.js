import { extractVessels, renderFleetCanvas } from './ship.renderer.js';

const BOARD_SIZE = 10;

function normalizeVessel(vessel, index) {
  if (!vessel || typeof vessel !== 'object') return null;

  const ship = vessel.ship && typeof vessel.ship === 'object' ? vessel.ship : vessel;
  const length =
    vessel.length ??
    ship.length ??
    (Array.isArray(vessel.coords) ? vessel.coords.length : 1);

  const label =
    vessel.label ??
    ship.label ??
    vessel.name ??
    ship.name ??
    `Vessel ${index + 1} (${length})`;

  const sunk =
    typeof vessel.isSunk === 'function'
      ? vessel.isSunk()
      : typeof ship.isSunk === 'function'
        ? ship.isSunk()
        : Boolean(vessel.sunk ?? ship.sunk);

  return {
    ...vessel,
    ship,
    length,
    label,
    sunk,
  };
}

function ensureControlsBar(statusEl, { startBtn, randomizeBtn, resetBtn, saveBtn }) {
  if (startBtn || randomizeBtn || resetBtn || saveBtn) {
    return { startBtn, randomizeBtn, resetBtn, saveBtn };
  }

  const host = statusEl?.parentElement || document.querySelector('main') || document.body;
  let bar = host.querySelector('.controls');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'controls';
    if (statusEl && statusEl.parentElement === host) {
      statusEl.insertAdjacentElement('afterend', bar);
    } else {
      host.prepend(bar);
    }
  }

  const makeBtn = (id, text) => {
    let btn = document.querySelector(`#${id}`);
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = id;
      btn.textContent = text;
      bar.appendChild(btn);
    }
    return btn;
  };

  return {
    startBtn: makeBtn('start-btn', 'Start Game'),
    randomizeBtn: makeBtn('randomize-btn', 'Randomize Fleet'),
    saveBtn: makeBtn('save-btn', 'Save Game'),
    resetBtn: makeBtn('reset-btn', 'Reset'),
  };
}

function ensureGridAndCanvas(boardEl) {
  if (!boardEl) return { gridEl: null, canvasEl: null };

  let gridEl = boardEl.querySelector('.board-grid');
  if (!gridEl) {
    gridEl = document.createElement('div');
    gridEl.className = 'board-grid';
    boardEl.appendChild(gridEl);
  }

  let canvasEl = boardEl.querySelector('.fleet-canvas');
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.className = 'fleet-canvas';
    boardEl.appendChild(canvasEl);
  }

  return { gridEl, canvasEl };
}

function readCellState(board, row, col) {
  if (!board) return { hasShip: false, hit: false, miss: false };

  const shipAt = typeof board.getShipAt === 'function' ? board.getShipAt({ row, col }) : null;
  const hasShip = Boolean(shipAt);

  const misses = Array.isArray(board.missedAttacks) ? board.missedAttacks : [];
  const miss = misses.some((m) => m && m.row === row && m.col === col);

  let hit = false;
  if (Array.isArray(board.attacks)) {
    hit = board.attacks.some(
      (a) => a && a.row === row && a.col === col && a.result === 'hit'
    );
  } else if (Array.isArray(board.hits)) {
    hit = board.hits.some((h) => h && h.row === row && h.col === col);
  } else if (shipAt && Array.isArray(shipAt.hits)) {
    hit = Boolean(shipAt.hits.find((h) => h && h.row === row && h.col === col));
  } else if (shipAt && typeof shipAt.isHitAt === 'function') {
    hit = Boolean(shipAt.isHitAt({ row, col }));
  }

  return { hasShip, hit, miss };
}

export function createDomRenderer(options = {}) {
  const {
    playerBoardEl,
    enemyBoardEl,
    statusEl,
    onRandomizeClick,
    onStartBattleClick,
    onResetClick,
    onSaveClick,
    onEnemyCellClick,
  } = options;

  const btns = ensureControlsBar(statusEl, options);

  if (btns.randomizeBtn && typeof onRandomizeClick === 'function') {
    btns.randomizeBtn.addEventListener('click', onRandomizeClick);
  }
  if (btns.startBtn && typeof onStartBattleClick === 'function') {
    btns.startBtn.addEventListener('click', onStartBattleClick);
  }
  if (btns.saveBtn && typeof onSaveClick === 'function') {
    btns.saveBtn.addEventListener('click', onSaveClick);
  }
  if (btns.resetBtn && typeof onResetClick === 'function') {
    btns.resetBtn.addEventListener('click', onResetClick);
  }

  function renderBoard(boardEl, board, { isEnemy = false, showShips = false, interactive = false } = {}) {
    if (!boardEl) return;
    const { gridEl, canvasEl } = ensureGridAndCanvas(boardEl);
    if (!gridEl) return;

    gridEl.innerHTML = '';

    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        const { hasShip, hit, miss } = readCellState(board, row, col);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);

        if (showShips && hasShip) {
          cell.classList.add('has-ship');
        }
        if (hit) {
          cell.classList.add('hit');
          cell.textContent = '✕';
        } else if (miss) {
          cell.classList.add('miss');
          cell.textContent = '•';
        }

        if (isEnemy && interactive && !hit && !miss && typeof onEnemyCellClick === 'function') {
          cell.addEventListener('click', (event) => {
            onEnemyCellClick({ row, col }, event);
          });
        } else {
          cell.disabled = !isEnemy;
        }

        gridEl.appendChild(cell);
      }
    }

    if (canvasEl) {
      if (showShips) {
        renderFleetCanvas(canvasEl, board, BOARD_SIZE);
      } else {
        const ctx = canvasEl.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
        }
      }
    }
  }

  function renderGame(game) {
    if (!game) return;

    const playerBoard = game.human?.gameboard ?? game.playerBoard ?? null;
    const enemyBoard = game.computer?.gameboard ?? game.enemyBoard ?? null;
    const phase = game.phase ?? 'placement';
    const isBattle = phase === 'battle';
    const isOver = phase === 'gameover' || Boolean(game.winner);

    if (btns.randomizeBtn) btns.randomizeBtn.disabled = isBattle || isOver;
    if (btns.startBtn) btns.startBtn.disabled = isBattle || isOver;
    if (btns.saveBtn) btns.saveBtn.disabled = false;
    if (btns.resetBtn) btns.resetBtn.disabled = false;

    renderBoard(playerBoardEl, playerBoard, {
      isEnemy: false,
      showShips: true,
      interactive: false,
    });

    renderBoard(enemyBoardEl, enemyBoard, {
      isEnemy: true,
      showShips: false,
      interactive: isBattle && !isOver,
    });

    if (statusEl) {
      const baseMsg =
        typeof game.statusMessage === 'string' && game.statusMessage.trim()
          ? game.statusMessage
          : isOver
            ? 'Game over.'
            : isBattle
              ? 'Battle in progress — click an enemy coordinate.'
              : 'Place or randomize your fleet, then click Start Game.';

      const vessels = extractVessels(playerBoard, BOARD_SIZE)
        .map((v, i) => normalizeVessel(v, i))
        .filter(Boolean);

      statusEl.textContent =
        vessels.length > 0 ? `${baseMsg} • ${vessels.map((v) => v.label).join(', ')}` : baseMsg;
    }
  }

  return {
    renderGame,
  };
}