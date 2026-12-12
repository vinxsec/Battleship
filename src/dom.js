const BOARD_SIZE = 10;

export function createDomRenderer({
  playerBoardEl,
  enemyBoardEl,
  statusEl,
  onEnemyCellClick,
}) {
  function renderBoard(container, gameboard, { showShips, interactive }) {
    container.innerHTML = '';
    const missedSet = new Set(
      gameboard.missedAttacks.map((c) => `${c.row},${c.col}`)
    );

    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);

        const ship = gameboard.getShipAt({ row, col });
        const isMissed = missedSet.has(`${row},${col}`);

        if (ship && showShips) {
          cell.classList.add('has-ship');
        }
        if (isMissed) {
          cell.classList.add('miss');
          cell.textContent = '•';
        }
        if (interactive) {
          cell.addEventListener('click', () => {
            onEnemyCellClick({ row, col });
          });
        }

        container.appendChild(cell);
      }
    }
  }

  function renderGame(game) {
    statusEl.textContent = game.statusMessage;
    renderBoard(playerBoardEl, game.human.gameboard, {
      showShips: true,
      interactive: false,
    });
    renderBoard(enemyBoardEl, game.computer.gameboard, {
      showShips: false,
      interactive: game.winner === null && game.currentTurn === 'human',
    });
  }

  return { renderGame };
}