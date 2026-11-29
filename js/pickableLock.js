class PLock {
  constructor(keyholes, cells) {
    this.cells = cells;
    // Which cell is the pickable
    this.keyholes = keyholes;

    const [[y1, x1], [y2, x2]] = keyholes;

    this.renderLockPos = new Position(x1 + x2, y1 + y2).scale(0.5);

    this.outlinePath = makeOutline(cells);
  }

  clone() {
    return new PLock(this.keyholes, this.cells);
  }

  render(game) {
    this.cells.forEach(([ridx, cidx]) => {
      game.drawRect(
        ...positionToArray(toPixelPos(new Position(cidx, ridx))),
        cellW,
        cellH,
        {
          fill: COLORS.PINK,
        },
      );
    });
    game.drawImage(
      ASSETS.KEYHOLE,
      ...positionToArray(toPixelPos(this.renderLockPos)),
      cellW,
      cellH,
    );

    game.ctx.save();
    game.ctx.clip(this.outlinePath);
    game.drawPath(this.outlinePath, {
      fill: undefined,
      stroke: COLORS.SCARLET,
      strokeWidth: 4
    })

    game.ctx.restore();
  }
}
