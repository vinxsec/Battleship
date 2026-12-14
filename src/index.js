import './style/styles.css';
import './style/eyes2oceans.css';
import './style/chronicle.css';
import './style/intro.overlay.css';

import { createGameController } from './game.controller.js';
import { createDomRenderer } from './dom.js';

function ensureBoardLayout() {
  let main = document.querySelector('main');
  if (!main) {
    main = document.createElement('main');
    document.body.appendChild(main);
  }

  let heading = main.querySelector('h1');
  if (!heading) {
    heading = document.createElement('h1');
    heading.textContent = '20,000 Leagues: Hunt of the Nautilus';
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
    h2.textContent = 'Nautilus & Allied Craft';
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
    h2.textContent = 'Hostile Waters';
    enemyBoardEl = document.createElement('div');
    enemyBoardEl.id = 'enemy-board';
    enemyBoardEl.className = 'board';
    sec.append(h2, enemyBoardEl);
    boardsWrap.appendChild(sec);
  }

  return { playerBoardEl, enemyBoardEl, statusEl };
}

function applyPortholeButtons() {
  document.querySelectorAll('.controls button').forEach((btn) => {
    btn.classList.add('porthole-eye');
  });
}

const { playerBoardEl, enemyBoardEl, statusEl } = ensureBoardLayout();
const game = createGameController();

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
    renderWithPortholes();
  },
  onSaveClick: () => {
    game.saveGame();
    renderWithPortholes();
  },
  onResetClick: () => {
    game.reset();
    renderWithPortholes();
  },
  onEnemyCellClick: (coord) => {
    const outcome = game.playTurn(coord);
    if (outcome.ok) {
      renderWithPortholes();
    }
  },
});

function renderWithPortholes() {
  renderer.renderGame(game);
  applyPortholeButtons();
}

renderWithPortholes();