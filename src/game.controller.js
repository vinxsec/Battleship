import { createPlayer } from './player.js';

const DEFAULT_FLEET = [
  { length: 5, start: { row: 0, col: 0 }, orientation: 'horizontal' },
  { length: 4, start: { row: 2, col: 1 }, orientation: 'horizontal' },
  { length: 3, start: { row: 4, col: 3 }, orientation: 'vertical' },
  { length: 3, start: { row: 6, col: 6 }, orientation: 'horizontal' },
  { length: 2, start: { row: 8, col: 0 }, orientation: 'horizontal' },
];

export function createGameController(fleet = DEFAULT_FLEET) {
  const human = createPlayer('human');
  const computer = createPlayer('computer');

  for (const shipSpec of fleet) {
    human.gameboard.placeShip(shipSpec.length, shipSpec.start, shipSpec.orientation);
    computer.gameboard.placeShip(shipSpec.length, shipSpec.start, shipSpec.orientation);
  }

  let currentTurn = 'human';
  let winner = null;
  let statusMessage = 'Your turn — click a coordinate on the enemy board.';

  function checkGameOver() {
    if (computer.gameboard.allShipsSunk()) {
      winner = 'human';
      currentTurn = null;
      statusMessage = 'Victory! All enemy ships have been sunk.';
      return true;
    }

    if (human.gameboard.allShipsSunk()) {
      winner = 'computer';
      currentTurn = null;
      statusMessage = 'Defeat! All your ships have been sunk.';
      return true;
    }

    return false;
  }

  function playTurn(coord) {
    if (winner || currentTurn !== 'human') {
      return { ok: false, reason: 'not-human-turn' };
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

  return {
    get human() {
      return human;
    },
    get computer() {
      return computer;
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
    playTurn,
  };
}