import { createGameboard } from './gameboard.js';

const BOARD_SIZE = 10;

export function createPlayer(type = 'human') {
  if (type !== 'human' && type !== 'computer') {
    throw new Error('Player type must be "human" or "computer"');
  }

  const gameboard = createGameboard();
  const attackedTargets = new Set();

  function trackAndAttack(enemyBoard, coord) {
    const key = `${coord.row},${coord.col}`;
    if (attackedTargets.has(key)) {
      throw new Error('Coordinate already targeted by this player');
    }

    const result = enemyBoard.receiveAttack(coord);
    attackedTargets.add(key);
    return result;
  }

  return {
    get type() {
      return type;
    },
    gameboard,
    attack(enemyBoard, coord) {
      return trackAndAttack(enemyBoard, coord);
    },
    randomAttack(enemyBoard) {
      const available = [];
      for (let row = 0; row < BOARD_SIZE; row += 1) {
        for (let col = 0; col < BOARD_SIZE; col += 1) {
          const key = `${row},${col}`;
          if (!attackedTargets.has(key)) {
            available.push({ row, col });
          }
        }
      }

      if (available.length === 0) {
        throw new Error('No remaining coordinates available to attack');
      }

      const pick = available[Math.floor(Math.random() * available.length)];
      return trackAndAttack(enemyBoard, pick);
    },
  };
}