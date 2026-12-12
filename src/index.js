import { createGameController } from './gameController.js';
import { createDomRenderer } from './dom.js';

const game = createGameController();

const renderer = createDomRenderer({
  playerBoardEl: document.querySelector('#player-board'),
  enemyBoardEl: document.querySelector('#enemy-board'),
  statusEl: document.querySelector('#status'),
  onEnemyCellClick(coord) {
    const outcome = game.playTurn(coord);
    if (outcome.ok) {
      renderer.renderGame(game);
    }
  },
});

renderer.renderGame(game);