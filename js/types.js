const THUNK = () => {};

const Direction = {
  UP: "u",
  DOWN: "d",
  LEFT: "l",
  RIGHT: "r",
};

const NEWS = Object.values(Direction);

const oppositeDirection = (direction) => {
  switch (direction) {
    case Direction.UP:
      return Direction.DOWN;
    case Direction.DOWN:
      return Direction.UP;
    case Direction.LEFT:
      return Direction.RIGHT;
    case Direction.RIGHT:
      return Direction.LEFT;
  }
  return direction;
};

const isOutOfBounds = (size, x, y) => {
  return x < 0 || x >= size || y < 0 || y >= size;
};

const strPosition = (x, y) => `${x},${y}`;

const strToPosition = (s) => new Position(...s.split(",").map(Number));

const positionToArray = (pos) => {
  return [pos.x, pos.y];
};

class Position {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  toString() {
    return strPosition(this.x, this.y);
  }

  clone() {
    return new Position(this.x, this.y);
  }

  add(other) {
    if (!other) return this.clone();
    return new Position(this.x + other.x, this.y + other.y);
  }

  negate() {
    return this.clone().scale(-1);
  }

  zero() {
    this.x = 0;
    this.y = 0;
    return this;
  }

  randomize() {
    this.x = Math.random() * 2 - 1;
    this.y = Math.random() * 2 - 1;
    return this;
  }

  normalize() {
    const len = Math.hypot(this.x, this.y);
    this.x /= len;
    this.y /= len;
    return this;
  }

  scale(factor, factorY = factor) {
    this.x *= factor;
    this.y *= factorY;
    return this;
  }
}

const DirVec = {
  [Direction.UP]: new Position(0, -1),
  [Direction.DOWN]: new Position(0, 1),
  [Direction.LEFT]: new Position(-1, 0),
  [Direction.RIGHT]: new Position(1, 0),
};

const VecToDir = Object.fromEntries(
  Object.entries(DirVec).map(([k, v]) => [strPosition(v.x, v.y), k]),
);

const clamp = (lo, hi) => (v) => Math.max(lo, Math.min(hi, v));
const inside = (lo, hi) => (v) => lo <= v && v <= hi;
