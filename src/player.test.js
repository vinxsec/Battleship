import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer } from '../src/player.js';

describe('createPlayer', () => {
  it('initializes with a player type and its own gameboard', () => {
    const human = createPlayer('human');
    const computer = createPlayer('computer');

    assert.equal(human.type, 'human');
    assert.equal(computer.type, 'computer');
    assert.equal(typeof human.gameboard.placeShip, 'function');
    assert.equal(typeof computer.gameboard.receiveAttack, 'function');
  });

  it('allows attacking an enemy gameboard and rejects duplicate attacks', () => {
    const human = createPlayer('human');
    const enemy = createPlayer('computer');
    enemy.gameboard.placeShip(2, { row: 0, col: 0 }, 'horizontal');

    assert.equal(human.attack(enemy.gameboard, { row: 0, col: 0 }), 'hit');
    assert.equal(human.attack(enemy.gameboard, { row: 1, col: 1 }), 'miss');
    assert.throws(() => human.attack(enemy.gameboard, { row: 0, col: 0 }));
  });

  it('lets a computer player make valid random attacks without repeating cells', () => {
    const computer = createPlayer('computer');
    const targetBoard = createPlayer('human').gameboard;
    targetBoard.placeShip(3, { row: 2, col: 2 }, 'horizontal');

    const totalCells = 100;
    for (let i = 0; i < totalCells; i += 1) {
      const outcome = computer.randomAttack(targetBoard);
      assert.ok(outcome === 'hit' || outcome === 'miss');
    }

    assert.throws(() => computer.randomAttack(targetBoard));
  });
});