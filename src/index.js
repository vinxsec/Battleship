import './styles.css';
import { createGameController } from './game.controller.js';
import { createDomRenderer } from './dom.js';
import { decorateShipCell } from './ship.renderer.js';

const game = createGameController();

const playerBoardEl = document.querySelector('#player-board');
const enemyBoardEl = document.querySelector('#enemy-board');
const statusEl = document.querySelector('#status');
const randomizeBtn = document.querySelector('#randomize-btn');
const startBtn = document.querySelector('#start-battle-btn');
const resetBtn = document.querySelector('#reset-btn');

const renderer = createDomRenderer({
  playerBoardEl,
  enemyBoardEl,
  statusEl,
  randomizeBtn,
  startBtn,
  resetBtn,
  shipRenderer: { decorateShipCell },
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
  onResetClick() {
    if (typeof game.resetGame === 'function') {
      game.resetGame();
      renderer.renderGame(game);
    } else if (typeof game.restart === 'function') {
      game.restart();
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