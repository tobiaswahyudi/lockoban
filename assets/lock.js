const LOCK_MAP_SIZE = {
  width: 32,
  height: 28,
};

const LOCK_LAYOUT = `
####################################
####################################
##.%%%%66666.....#####............##
##.%%%%%%%%6.....#####............##
##.%%%%%%%%..#########.55555555555##
##.%%%%%%%%..#########.5...5.5...5##
##ddddddddddd#########............##
##D......44444444444444...........##
##D......43333333333334...........##
###.111..43333333333324...........##
###11111..333333333322cccccccccccc##
##111111..333333333222Cccc#ccccccc##
###.......#22##222222aCcc##ccccccc##
###.......#222222222aacc##cccccccc##
###.......#22222222aaac##cccccccc###
###########..22222aaaa##cccccccc####
###########...22222aaa#cccccccc#####
###########2...22222aaaaaaaaaaaaaa##
###########2222222222a#........#AA##
####ccccccc2222222222a#........#..##
####ccCCccc2222222222a#dddddd..#..##
##ccccbbccc222222222aa#ddDDdd..#..##
##ccccbbccc22222222aaa#.....#.....##
##aaaabbeec22222222aaa#.....#.....##
##aaaaBbeecc2222222aaa#.....#.....##
##aaaaBbeEccc2222222a#............##
##aaaabbeEccc22222222#.....#......##
##aaaabbeecccc2222222#11111#......##
##aaaaeeeeccccc222222#.....#########
##AAaaeeeeeeeeeeeeeeeeeeeee#########
`;

const isLowerLetter = (c) => /[a-z]/.test(c);
const isUpperLetter = (c) => /[A-Z]/.test(c);
const isNumber = (c) => /[0-9]/.test(c);

const safeGet = (arr) => (r, c) => {
  if (r < 0 || c < 0) return "~";
  if (r >= arr.length || c >= arr[0].length) return "~";
  return arr[r][c];
};

// For now the locks cannot touch. We can fix this later its fine
// NOTE: toby, for next games dont do row major. I keep forgetting to flip r/c
//       and for convenience it's easier to spread
const parseMap = () => {
  const mapGrid = LOCK_LAYOUT.split("\n")
    .filter((r) => r.length > 0)
    .map((r) => r.split(""));

  const walls = mapGrid.map((r) => r.map((c) => c == "#" || c == "%"));

  const mapVis = mapGrid.map((r) => r.map((c) => false));
  /** @type [int, int][] */
  const lockKeyholes = [];
  const pushableCells = [];

  mapGrid.forEach((r, ridx) =>
    r.forEach((c, cidx) => {
      if (isUpperLetter(c)) {
        lockKeyholes.push([ridx, cidx]);
      }
      if (isNumber(c)) {
        pushableCells.push([ridx, cidx]);
      }
    }),
  );

  /** @type PLock[] */
  const locks = [];
  /** @type Pushable[] */
  const pushables = [];
  /** @type [int, int][] */
  let curDfsCells = [];

  // must do DFS
  const dfsSource = (cell, r, c) => {
    if (safeGet(mapGrid)(r, c) != cell) return;
    if (mapVis[r][c]) return;
    mapVis[r][c] = true;

    curDfsCells.push([r, c]);
    NEWS.forEach((dir) => {
      const { x, y } = DirVec[dir];
      dfsSource(cell, r + y, c + x);
    });
  };

  lockKeyholes.forEach((kh) => {
    curDfsCells = [];
    const [r, c] = kh;
    if (mapVis[r][c]) return;

    const lockLetter = mapGrid[r][c];
    const lowLetter = lockLetter.toLocaleLowerCase();
    // first find which direction is adjacent

    const lpDir = NEWS.map((d) => DirVec[d]).find(
      (v) => safeGet(mapGrid)(r + v.y, c + v.x) == lockLetter,
    );

    const lr = r + lpDir.y;
    const lc = c + lpDir.x;

    mapGrid[r][c] = lowLetter;
    mapGrid[lr][lc] = lowLetter;

    dfsSource(lowLetter, r, c);

    // direction = keyhole minus first cell;
    const khVec = new Position(c, r);
    const [fr, fc] = curDfsCells[0];
    const firstCellVec = new Position(fc, fr);

    const pushDir = VecToDir[strPosition(firstCellVec.add(khVec.negate()))];

    locks.push(new PLock([kh, [lr, lc]], curDfsCells));
  });

  pushableCells.forEach((oc) => {
    const [r, c] = oc;
    // absorbed in other stuff
    const char = mapGrid[r][c];
    if (mapVis[r][c]) return;

    curDfsCells = [];

    dfsSource(char, r, c);

    pushables.push(new Pushable(curDfsCells));
  });

  return {
    mapGrid,
    walls,
    locks,
    pushables,
  };
};
