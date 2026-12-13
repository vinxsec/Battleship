import { renderFleetCanvas } from './ship.renderer.js';

const BOARD_SIZE = 10;

export function createDomRenderer({
  playerBoardEl,
  enemyBoardEl,
  statusEl,
  randomizeBtn,
  startBtn,
  resetBtn,
  onEnemyCellClick,
  onRandomizeClick,
  onStartBattleClick,
  onResetClick,
}) {
  if (randomizeBtn && onRandomizeClick) {
    randomizeBtn.addEventListener('click', onRandomizeClick);
  }
  if (startBtn && onStartBattleClick) {
    startBtn.addEventListener('click', onStartBattleClick);
  }
  if (resetBtn && onResetClick) {
    resetBtn.addEventListener('click', onResetClick);
  }

  function ensureBoardLayers(container) {
    let gridEl = container.querySelector('.board-grid');
    let canvasEl = container.querySelector('.fleet-canvas');

    if (!gridEl || !canvasEl) {
      container.innerHTML = '';
      gridEl = document.createElement('div');
      gridEl.className = 'board-grid';

      canvasEl = document.createElement('canvas');
      canvasEl.className = 'fleet-canvas';

      container.append(gridEl, canvasEl);
    }

    return { gridEl, canvasEl };
  }

  function renderBoard(container, gameboard, { showShips, interactive }) {
    const { gridEl, canvasEl } = ensureBoardLayers(container);
    gridEl.innerHTML = '';

    const missedSet = new Set(
      (gameboard.missedAttacks || []).map((c) => `${c.row},${c.col}`)
    );
    const hitSet = new Set(
      (gameboard.hits || []).map((c) => `${c.row},${c.col}`)
    );

    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);

        const key = `${row},${col}`;
        const isHit = hitSet.has(key);
        const isMissed = missedSet.has(key);

        if (interactive && !isHit && !isMissed) {
          cell.classList.add('targetable');
          cell.addEventListener('click', () => {
            onEnemyCellClick({ row, col });
          });
        }

        gridEl.appendChild(cell);
      }
    }

    renderFleetCanvas(canvasEl, gameboard, { showShips });
  }

  function renderGame(game) {
    const isPlacement = game.phase === 'placement';
    statusEl.textContent = game.statusMessage;

    if (randomizeBtn) randomizeBtn.disabled = !isPlacement;
    if (startBtn) startBtn.disabled = !isPlacement;

    renderBoard(playerBoardEl, game.human.gameboard, {
      showShips: true,
      interactive: false,
    });
    renderBoard(enemyBoardEl, game.computer.gameboard, {
      showShips: false,
      interactive: game.phase === 'battle' && game.currentTurn === 'human',
    });
  }

  return { renderGame };
}