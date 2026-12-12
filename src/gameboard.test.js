import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGameboard } from '../src/gameboard.js';

describe('createGameboard', () => {
  it('places a ship horizontally and registers a hit on its coordinates', () => {
    const board = createGameboard();
    board.placeShip(3, { row: 0, col: 2 }, 'horizontal');

    const result = board.receiveAttack({ row: 0, col: 3 });
    assert.equal(result, 'hit');
    assert.deepEqual(board.getShipAt({ row: 0, col: 3 })?.hits, 1);
  });

  it('records missed attacks separately', () => {
    const board = createGameboard();
    board.placeShip(2, { row: 1, col: 1 }, 'vertical');

    const result = board.receiveAttack({ row: 5, col: 5 });
    assert.equal(result, 'miss');
    assert.equal(board.missedAttacks.some((c) => c.row === 5 && c.col === 5), true);
  });

  it('rejects out-of-bounds or overlapping ship placement', () => {
    const board = createGameboard();
    assert.throws(() => board.placeShip(4, { row: 0, col: 8 }, 'horizontal'));

    board.placeShip(3, { row: 2, col: 2 }, 'vertical');
    assert.throws(() => board.placeShip(3, { row: 3, col: 0 }, 'horizontal'));
  });

  it('reports allShipsSunk() accurately as ships get sunk', () => {
    const board = createGameboard();
    board.placeShip(2, { row: 4, col: 4 }, 'horizontal');

    assert.equal(board.allShipsSunk(), false);
    board.receiveAttack({ row: 4, col: 4 });
    assert.equal(board.allShipsSunk(), false);
    board.receiveAttack({ row: 4, col: 5 });
    assert.equal(board.allShipsSunk(), true);
  });
});