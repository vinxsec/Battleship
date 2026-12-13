import './styles.css';
import { createGameController } from './game.controller.js';
import { createDomRenderer } from './dom.js';

const game = createGameController();

const randomizeBtn = document.querySelector('#randomize-btn');
const startBtn = document.querySelector('#start-battle-btn');

const renderer = createDomRenderer({
  playerBoardEl: document.querySelector('#player-board'),
  enemyBoardEl: document.querySelector('#enemy-board'),
  statusEl: document.querySelector('#status'),
  randomizeBtn,
  startBtn,
  onRandomizeClick() {
    if (typeof game.randomizeFleet === 'function') {
      game.randomizeFleet();
      renderer.renderGame(game);
    }
  },
  onStartBattleClick() {
    if (typeof game.startBattle === 'function') {
      game.startBattle();
      renderer.renderGame(game);
    }
  },
  onEnemyCellClick(coord) {
    const outcome = game.playTurn(coord);
    if (outcome && outcome.ok) {
      renderer.renderGame(game);
    }
  },
});

renderer.renderGame(game);