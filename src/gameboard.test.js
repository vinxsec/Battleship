import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGameboard } from '../src/game.board.js';

describe('createGameboard', () => {
  it('places a ship horizontally and registers a hit on its coordinates', () => {
    const board = createGameboard();
    board.placeShip(3, { row: 0, col: 2 }, 'horizontal');

    const result = board.receiveAttack({ row: 0, col: 3 });
    assert.equal(result, 'hit');
    assert.equal(board.getShipAt({ row: 0, col: 3 })?.hits, 1);
  });

  it('records missed attacks separately', () => {
    const board = createGameboard();
    board.placeShip(2, { row: 1, col: 1 }, 'vertical');

    const result = board.receiveAttack({ row: 5, col: 5 });
    assert.equal(result, 'miss');
    assert.equal(
      board.missedAttacks.some((c) => c.row === 5 && c.col === 5),
      true
    );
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

  it('exposes placements with orientation, length, hits, sunk, and live ship references', () => {
    const board = createGameboard();
    const sub = board.placeShip(3, { row: 1, col: 2 }, 'horizontal');
    const cruiser = board.placeShip(2, { row: 4, col: 6 }, 'vertical');

    board.receiveAttack({ row: 1, col: 2 });
    board.receiveAttack({ row: 4, col: 6 });
    board.receiveAttack({ row: 5, col: 6 });

    assert.equal(board.ships.length, 2);
    assert.equal(board.ships[0], sub);
    assert.equal(board.ships[1], cruiser);

    const [first, second] = board.placements;
    assert.equal(first.row, 1);
    assert.equal(first.col, 2);
    assert.equal(first.length, 3);
    assert.equal(first.orientation, 'horizontal');
    assert.equal(first.hits, 1);
    assert.equal(first.sunk, false);
    assert.equal(first.ship, sub);

    assert.equal(second.row, 4);
    assert.equal(second.col, 6);
    assert.equal(second.length, 2);
    assert.equal(second.orientation, 'vertical');
    assert.equal(second.hits, 2);
    assert.equal(second.sunk, true);
    assert.equal(second.ship, cruiser);
  });

  it('returns cloned placement coordinates so external mutation does not corrupt the board', () => {
    const board = createGameboard();
    board.placeShip(2, { row: 0, col: 0 }, 'horizontal');

    const snapshot = board.placements;
    snapshot[0].coords[0].row = 9;
    snapshot[0].hits = 99;

    assert.equal(board.placements[0].coords[0].row, 0);
    assert.equal(board.placements[0].hits, 0);
  });
});