import { createPlayer } from './player.js';

const BOARD_SIZE = 10;
const FLEET_LENGTHS = [5, 4, 3, 3, 2];
const DEFAULT_HUMAN_FLEET = [
  { length: 5, start: { row: 0, col: 0 }, orientation: 'horizontal' },
  { length: 4, start: { row: 2, col: 1 }, orientation: 'horizontal' },
  { length: 3, start: { row: 4, col: 3 }, orientation: 'vertical' },
  { length: 3, start: { row: 6, col: 6 }, orientation: 'horizontal' },
  { length: 2, start: { row: 8, col: 0 }, orientation: 'horizontal' },
];
const SAVE_STORAGE_KEY = 'battleship_nautilus_save_v1';

function generateRandomFleet(lengths = FLEET_LENGTHS) {
  const tempBoard = createPlayer('human').gameboard;
  const placed = [];

  for (const length of lengths) {
    let placedShip = null;
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const orientation = Math.random() < 0.5 ? 'horizontal' : 'vertical';
      const maxRow = orientation === 'vertical' ? BOARD_SIZE - length : BOARD_SIZE - 1;
      const maxCol = orientation === 'horizontal' ? BOARD_SIZE - length : BOARD_SIZE - 1;
      const start = {
        row: Math.floor(Math.random() * (maxRow + 1)),
        col: Math.floor(Math.random() * (maxCol + 1)),
      };

      try {
        tempBoard.placeShip(length, start, orientation);
        placedShip = { length, start, orientation };
        break;
      } catch {
        // Retry on overlap
      }
    }

    if (!placedShip) {
      return generateRandomFleet(lengths);
    }
    placed.push(placedShip);
  }

  return placed;
}

export function createGameController(lengths = FLEET_LENGTHS) {
  let human = createPlayer('human');
  let computer = createPlayer('computer');
  let humanFleetSpecs = DEFAULT_HUMAN_FLEET.map((s) => ({ ...s, start: { ...s.start } }));
  let computerFleetSpecs = generateRandomFleet(lengths);

  let phase = 'placement'; // 'placement' | 'battle' | 'gameover'
  let currentTurn = 'human';
  let winner = null;
  let statusMessage = 'Place or randomize your fleet, then click Start Game.';

  function applyFleet(player, fleetSpecs) {
    for (const spec of fleetSpecs) {
      player.gameboard.placeShip(spec.length, spec.start, spec.orientation);
    }
  }

  function initMatch(customHumanSpecs = DEFAULT_HUMAN_FLEET) {
    human = createPlayer('human');
    computer = createPlayer('computer');
    humanFleetSpecs = customHumanSpecs.map((s) => ({ ...s, start: { ...s.start } }));
    computerFleetSpecs = generateRandomFleet(lengths);
    applyFleet(human, humanFleetSpecs);
    applyFleet(computer, computerFleetSpecs);
    phase = 'placement';
    currentTurn = 'human';
    winner = null;
    statusMessage = 'Place or randomize your fleet, then click Start Game.';
  }

  initMatch(DEFAULT_HUMAN_FLEET);

  function randomizeHumanFleet() {
    if (phase !== 'placement') {
      return false;
    }
    const freshHuman = createPlayer('human');
    const nextSpecs = generateRandomFleet(lengths);
    applyFleet(freshHuman, nextSpecs);
    human.gameboard = freshHuman.gameboard;
    humanFleetSpecs = nextSpecs;
    statusMessage = 'Randomized your fleet. Click Start Game when ready.';
    return true;
  }

  function startBattle() {
    if (phase !== 'placement') {
      return false;
    }
    phase = 'battle';
    currentTurn = 'human';
    statusMessage = 'Battle started — your turn! Click an enemy coordinate.';
    return true;
  }

  function checkGameOver() {
    if (computer.gameboard.allShipsSunk()) {
      phase = 'gameover';
      winner = 'human';
      currentTurn = null;
      statusMessage = 'Victory! All enemy ships have been sunk.';
      return true;
    }

    if (human.gameboard.allShipsSunk()) {
      phase = 'gameover';
      winner = 'computer';
      currentTurn = null;
      statusMessage = 'Defeat! All your ships have been sunk.';
      return true;
    }

    return false;
  }

  function playTurn(coord) {
    if (phase !== 'battle' || winner || currentTurn !== 'human') {
      return { ok: false, reason: 'not-battle-human-turn' };
    }

    let humanResult;
    try {
      humanResult = human.attack(computer.gameboard, coord);
    } catch {
      return { ok: false, reason: 'invalid-move' };
    }

    if (checkGameOver()) {
      return { ok: true, humanResult, computerResult: null, winner };
    }

    currentTurn = 'computer';
    const computerResult = computer.randomAttack(human.gameboard);

    if (checkGameOver()) {
      return { ok: true, humanResult, computerResult, winner };
    }

    currentTurn = 'human';
    statusMessage = `You scored a ${humanResult}; computer scored a ${computerResult}. Your turn.`;

    return { ok: true, humanResult, computerResult, winner: null };
  }

  function reset() {
    initMatch(DEFAULT_HUMAN_FLEET);
    return true;
  }

  function saveGame() {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const payload = {
      phase,
      currentTurn,
      winner,
      statusMessage,
      humanFleetSpecs,
      computerFleetSpecs,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    statusMessage = 'Game saved.';
    return true;
  }

  function hasSavedGame() {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
  }

  return {
    get human() {
      return human;
    },
    get computer() {
      return computer;
    },
    get phase() {
      return phase;
    },
    get currentTurn() {
      return currentTurn;
    },
    get winner() {
      return winner;
    },
    get statusMessage() {
      return statusMessage;
    },
    randomizeHumanFleet,
    startBattle,
    playTurn,
    reset,
    saveGame,
    hasSavedGame,
  };
}