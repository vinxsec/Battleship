const BOARD_SIZE = 10;

export function getShipMetrics(gameboard, ship, row, col) {
  const up = row > 0 ? gameboard.getShipAt({ row: row - 1, col }) : null;
  const down =
    row < BOARD_SIZE - 1 ? gameboard.getShipAt({ row: row + 1, col }) : null;
  const left = col > 0 ? gameboard.getShipAt({ row, col: col - 1 }) : null;
  const right =
    col < BOARD_SIZE - 1 ? gameboard.getShipAt({ row, col: col + 1 }) : null;

  const vertical = up === ship || down === ship;
  const horizontal = left === ship || right === ship;

  let length = 1;
  if (vertical) {
    let r = row - 1;
    while (r >= 0 && gameboard.getShipAt({ row: r, col }) === ship) {
      length += 1;
      r -= 1;
    }
    r = row + 1;
    while (r < BOARD_SIZE && gameboard.getShipAt({ row: r, col }) === ship) {
      length += 1;
      r += 1;
    }

    if (up !== ship && down === ship) {
      return { classes: ['ship-vertical', 'ship-bow'], length };
    }
    if (up === ship && down !== ship) {
      return { classes: ['ship-vertical', 'ship-stern'], length };
    }
    return { classes: ['ship-vertical', 'ship-mid'], length };
  }

  if (horizontal) {
    let c = col - 1;
    while (c >= 0 && gameboard.getShipAt({ row, col: c }) === ship) {
      length += 1;
      c -= 1;
    }
    c = col + 1;
    while (c < BOARD_SIZE && gameboard.getShipAt({ row, col: c }) === ship) {
      length += 1;
      c += 1;
    }

    if (left !== ship && right === ship) {
      return { classes: ['ship-horizontal', 'ship-bow'], length };
    }
    if (left === ship && right !== ship) {
      return { classes: ['ship-horizontal', 'ship-stern'], length };
    }
    return { classes: ['ship-horizontal', 'ship-mid'], length };
  }

  return { classes: ['ship-horizontal', 'ship-single'], length: 1 };
}

export function decorateShipCell(cell, gameboard, ship, row, col, isSunk) {
  const { classes, length } = getShipMetrics(gameboard, ship, row, col);
  cell.classList.add('has-ship', ...classes);
  cell.dataset.shipLength = String(length);
  if (isSunk) {
    cell.classList.add('sunk');
  }
}