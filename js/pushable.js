class Pushable {
  constructor(cells = []) {
    this.relativeCells = cells;
    // Which cell is the pickable
    this.displacement = new Position(0, 0);

    const cellMap = {};
    const cellPos = cells.map(([r, c]) => new Position(c, r));
    cellPos.forEach((p) => (cellMap[p.toString()] = true));
    const checkCell = (p) => cellMap[p.toString()];

    const dirChecks = {};
    NEWS.forEach((dir) => {
      const vec = DirVec[dir];
      const shiftedCells = cellPos.map((c) => c.add(vec));
      const absentCells = shiftedCells.filter((c) => !checkCell(c));

      dirChecks[dir] = absentCells;
    });
    this.relDirChecks = dirChecks;

    this.outlinePath = makeOutline(cells);
  }

  clone() {
    const c = new Pushable(this.relativeCells);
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
    this.cells.forEach((pt) => {
      game.drawRect(...positionToArray(toPixelPos(pt)), cellW, cellH, {
        fill: COLORS.RED,
      });
    });

    game.ctx.save();
    game.ctx.translate(...positionToArray(this.displacement.clone().scale(cellW, cellH)));
    game.ctx.clip(this.outlinePath);
    game.drawPath(this.outlinePath, {
      fill: undefined,
      stroke: COLORS.SCARLET,
      strokeWidth: 4,
    });

    game.ctx.restore();
  }
}
