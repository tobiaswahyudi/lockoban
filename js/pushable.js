class Pushable {
  constructor(cells = [], number) {
    this.id = Math.random().toString(16).substr(2, 6);
    this.relativeCells = cells;
    // Which cell is the pickable
    this.displacement = new Position(0, 0);
    // pushable number 9 is the wincon
    // pushables 2 and 3 are key pieces
    this.number = number;

    const cellMap = {};
    const cellPos = cells.map(([r, c]) => new Position(c, r));
    cellPos.forEach((p) => (cellMap[p.toString()] = true));
    const checkCell = (p) => cellMap[p.toString()];

    this.relCellPos = cellPos;

    const dirChecks = {};
    NEWS.forEach((dir) => {
      const vec = DirVec[dir];
      const shiftedCells = cellPos.map((c) => c.add(vec));
      const absentCells = shiftedCells.filter((c) => !checkCell(c));

      dirChecks[dir] = absentCells;
    });
    this.relDirChecks = dirChecks;

    this.outlinePath = makeOutline(cells);

    let minX = 1000;
    let minY = 1000;
    let maxX = -1;
    let maxY = -1;

    this.cells.forEach((p) => {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    });

    this.center = new Position(minX + maxX, minY + maxY).scale(0.5);
    this.maxY = maxY;
  }

  get hasMoved() {
    return this.displacement.x != 0 || this.displacement.y != 0;
  }

  clone() {
    const c = new Pushable(this.relativeCells, this.number);
    c.displacement = this.displacement.clone();
    return c;
  }

  get cells() {
    return this.relativeCells.map(([r, c]) =>
      new Position(c, r).add(this.displacement),
    );
  }

  get dirChecks() {
    return Object.fromEntries(
      Object.entries(this.relDirChecks).map(([k, v]) => [
        k,
        v.map((p) => p.add(this.displacement)),
      ]),
    );
  }

  boundsForDir(dir) {
    const axis =
      dir == Direction.UP || dir == Direction.DOWN
        ? this.colBounds
        : this.rowBounds;

    const otherAxis =
      dir == Direction.UP || dir == Direction.DOWN
        ? this.rowBounds
        : this.colBounds;

    const axisMaker =
      dir == Direction.UP || dir == Direction.DOWN
        ? (c, v) => new Position(c, v)
        : (c, v) => new Position(v, c);

    const end = dir == Direction.UP || dir == Direction.LEFT ? "lo" : "hi";
    const getter = (v) => axisMaker(v, axis[v][end]);
    const otherAxisBounds = Object.keys(otherAxis);

    return otherAxisBounds.map(getter);
  }

  render(game) {
    game.ctx.save();
    game.ctx.translate(
      ...positionToArray(this.displacement.clone().scale(cellW, cellH)),
    );
    game.drawPath(this.outlinePath, {
      fill: COLORS.RED,
    });
    if (this.number == 2 || this.number == 3) {
      this.relCellPos.forEach((pt) => {
        game.drawBayer(...positionToArray(toPixelPos(pt)), cellW, cellH, 0.9);
      });
    }
    game.ctx.clip(this.outlinePath);
    game.drawPath(this.outlinePath, {
      fill: undefined,
      stroke: COLORS.SCARLET,
      strokeWidth: 4,
    });

    game.ctx.restore();
  }
}
