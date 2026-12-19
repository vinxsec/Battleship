import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createShip } from '../src/ship.js';

describe('createShip', () => {
  it('initializes with length, zero hits, and not sunk', () => {
    const ship = createShip(3);
    assert.equal(ship.length, 3);
    assert.equal(ship.hits, 0);
    assert.equal(ship.isSunk(), false);
  });

  it('increments hits when hit() is called', () => {
    const ship = createShip(4);
    ship.hit();
    assert.equal(ship.hits, 1);
    assert.equal(ship.isSunk(), false);
  });

  it('marks the ship as sunk once hits reach length', () => {
    const ship = createShip(2);
    ship.hit();
    ship.hit();
    assert.equal(ship.isSunk(), true);
  });

  it('does not exceed length when hit() is called after sinking', () => {
    const ship = createShip(2);
    ship.hit();
    ship.hit();
    ship.hit();
    assert.equal(ship.hits, 2);
    assert.equal(ship.isSunk(), true);
  });
});