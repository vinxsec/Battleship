export function createShip(length) {
  if (!Number.isInteger(length) || length < 1) {
    throw new Error('Ship length must be a positive integer');
  }

  let hits = 0;

  return {
    get length() {
      return length;
    },
    get hits() {
      return hits;
    },
    hit() {
      if (!this.isSunk()) {
        hits += 1;
      }
      return hits;
    },
    isSunk() {
      return hits >= length;
    },
  };
}