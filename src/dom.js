import { decorateShipCell } from './ship.renderer.js';

const BOARD_SIZE = 10;

export function createDomRenderer({
  playerBoardEl,
  enemyBoardEl,
  statusEl,
  randomizeBtn,
  startBtn,
  onEnemyCellClick,
  onRandomizeClick,
  onStartBattleClick,
}) {
  if (randomizeBtn && onRandomizeClick) {
    randomizeBtn.addEventListener('click', onRandomizeClick);
  }
  if (startBtn && onStartBattleClick) {
    startBtn.addEventListener('click', onStartBattleClick);
  }

  function renderBoard(container, gameboard, { showShips, interactive }) {
    container.innerHTML = '';
    const missedSet = new Set(
      gameboard.missedAttacks.map((c) => `${c.row},${c.col}`)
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
        const ship = gameboard.getShipAt({ row, col });
        const isHit = hitSet.has(key);
        const isMissed = missedSet.has(key);
        const isSunk = Boolean(
          ship && typeof ship.isSunk === 'function' && ship.isSunk()
        );

        if (ship && (showShips || isSunk)) {
          decorateShipCell(cell, gameboard, ship, row, col, isSunk);
        }

        if (isHit) {
          cell.classList.add('hit');
        } else if (isMissed) {
          cell.classList.add('miss');
        }

        if (interactive && !isHit && !isMissed) {
          cell.classList.add('targetable');
          cell.addEventListener('click', () => {
            onEnemyCellClick({ row, col });
          });
        }

        container.appendChild(cell);
      }
    }
  }

  function renderGame(game) {
    const isPlacement = game.phase === 'placement';
    statusEl.textContent = game.statusMessage;

    if (randomizeBtn) {
      randomizeBtn.disabled = !isPlacement;
    }
    if (startBtn) {
      startBtn.disabled = !isPlacement;
    }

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