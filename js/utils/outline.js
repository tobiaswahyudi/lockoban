/**
 *
 * @param {Position[]} cells
 */
const makeOutline = (cells) => {
  // the leftmost cell on topmost row will always have its top left corner in the outline.
  const cellMap = {};
  const cellPos = cells.map(([r, c]) => new Position(c, r));
  cellPos.forEach((p) => (cellMap[p.toString()] = true));

  const checkCell = (p) => cellMap[p.toString()];

  const lineDirection = {};

  cellPos.forEach((c) => {
    const tl = c.clone();
    const tr = c.add(new Position(1, 0));
    const br = c.add(new Position(1, 1));
    const bl = c.add(new Position(0, 1));
    // if there is no cell above, draw top left to top right.
    if (!checkCell(c.add(DirVec[Direction.UP])))
      lineDirection[tl.toString()] = tr;
    // if there is no cell right, draw top right to bottom right.
    if (!checkCell(c.add(DirVec[Direction.RIGHT])))
      lineDirection[tr.toString()] = br;
    // if there is no cell under, draw bottom right to bottom left.
    if (!checkCell(c.add(DirVec[Direction.DOWN])))
      lineDirection[br.toString()] = bl;
    // if there is no cell left, draw bottom left to top left.
    if (!checkCell(c.add(DirVec[Direction.LEFT])))
      lineDirection[bl.toString()] = tl;
  });

  let minY = 1000;
  let minX = 1000;

  cellPos.forEach((cell) => {
    if (cell.y < minY) {
      minY = cell.y;
      minX = cell.x;
    } else if (cell.y == minY) {
      minX = Math.min(minX, cell.x);
    }
  });

  const path = new Path2D();
  let curPos = new Position(minX, minY);
  path.moveTo(...positionToArray(toPixelPos(curPos)));

  const startTime = new Date().getTime();

  while (true) {
    curPos = lineDirection[curPos.toString()];
    if (curPos.x == minX && curPos.y == minY) break;

    if(new Date().getTime() - startTime > 50) break;
    path.lineTo(...positionToArray(toPixelPos(curPos)));
  }

  path.closePath();

  return path;
};
