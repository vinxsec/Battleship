import { createShip } from './ships/ship.js';

const BOARD_SIZE = 10;

function isInsideBoard({ row, col }) {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < BOARD_SIZE &&
    col >= 0 &&
    col < BOARD_SIZE
  );
}

function getCoordinates(length, start, orientation) {
  if (orientation !== 'horizontal' && orientation !== 'vertical') {
    throw new Error('Orientation must be "horizontal" or "vertical"');
  }

  const coords = [];
  for (let i = 0; i < length; i += 1) {
    const next =
      orientation === 'horizontal'
        ? { row: start.row, col: start.col + i }
        : { row: start.row + i, col: start.col };

    if (!isInsideBoard(next)) {
      throw new Error('Ship placement is out of bounds');
    }
    coords.push(next);
  }
  return coords;
}

export function createGameboard() {
  const placements = [];
  const missedAttacks = [];
  const attackedKeys = new Set();

  const keyOf = ({ row, col }) => `${row},${col}`;

  function getShipAt(coord) {
    const match = placements.find((entry) =>
      entry.coords.some((c) => c.row === coord.row && c.col === coord.col)
    );
    return match ? match.ship : null;
  }

  return {
    placeShip(length, start, orientation = 'horizontal') {
      const coords = getCoordinates(length, start, orientation);
      const overlaps = coords.some((c) => getShipAt(c) !== null);
      if (overlaps) {
        throw new Error('Ship placement overlaps an existing ship');
      }

      const ship = createShip(length);
      placements.push({ ship, coords });
      return ship;
    },

    receiveAttack(coord) {
      if (!isInsideBoard(coord)) {
        throw new Error('Attack coordinate is out of bounds');
      }

      const key = keyOf(coord);
      if (attackedKeys.has(key)) {
        throw new Error('Coordinate has already been attacked');
      }
      attackedKeys.add(key);

      const ship = getShipAt(coord);
      if (ship) {
        ship.hit();
        return 'hit';
      }

      missedAttacks.push({ row: coord.row, col: coord.col });
      return 'miss';
    },

    get missedAttacks() {
      return missedAttacks.map((c) => ({ ...c }));
    },

    get placements() {
      return placements.map(({ ship, coords }, index) => {
        const first = coords[0];
        const second = coords[1];
        const orientation =
          second && second.row === first.row ? 'horizontal' : 'vertical';

        return {
          id: `ship_${index}`,
          ship,
          row: first.row,
          col: first.col,
          length: ship.length,
          hits: ship.hits,
          sunk: ship.isSunk(),
          orientation,
          coords: coords.map((c) => ({ ...c })),
        };
      });
    },

    get ships() {
      return placements.map(({ ship }) => ship);
    },

    getShipAt,

    allShipsSunk() {
      return placements.length > 0 && placements.every(({ ship }) => ship.isSunk());
    },
  };
}