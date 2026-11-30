class BayerFog {
  /**
   *
   * @param {boolean[][]} walls
   * @param {PLock[]} locks
   * @param {Pushable[]} pushables
   */
  constructor(game, walls, locks, pushables) {
    this.walls = walls;

    this.alphaMap = [];

    this.animations = new AnimationManager(game);
    this.recomputeAlphaMap(locks, pushables);
  }

  makeFreshMap(locks, pushables) {
    // put one cell around the perimeter
    const NONE = 0;
    const LOCK = 1;
    const WALL = 2;

    const wallsAndLocks = this.walls.map((r) =>
      r.map((c) => (c ? WALL : NONE)),
    );
    locks.forEach((plock) => {
      plock.cells.forEach(([r, c]) => {
        wallsAndLocks[r][c] = LOCK;
      });
    });
    pushables.forEach((pble) => {
      if (pble.hasMoved) return;

      pble.cells.forEach((cell) => {
        wallsAndLocks[cell.y][cell.x] = LOCK;
      });
    });
    // pushables.forEach((pble) => {
    //   pble.cells.forEach(([r, c]) => {
    //     wallsAndLocks[r][c] = LOCK;
    //   });
    // });

    const mapWidth = this.walls[0].length;
    const mapWithOutside = [
      new Array(mapWidth + 2).fill(false),
      ...wallsAndLocks.map((r) => [false, ...r, false]),
      new Array(mapWidth + 2).fill(false),
    ];

    // console.log(
    //   mapWithOutside
    //     .map((r) => r.map((c) => (c ? c : " ")).join(""))
    //     .join("\n"),
    // );

    const isInRange = (r, c) => {
      if (r < 0 || c < 0) return false;
      if (r >= mapWithOutside.length) return false;
      if (c >= mapWithOutside[0].length) return false;
      return true;
    };

    const displaces = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];

    let vis;
    const clearVis = () => {
      vis = mapWithOutside.map((r) => r.map((c) => false));
    };
    const alpha = mapWithOutside.map((r) => r.map((c) => 1));
    const outsideQueue = [[0, 0]];
    const outsideWallQueue = [];
    const outsideLockQueue = [];

    // cb return false if shouldnt propagate
    const doBfs = (queue, curCb, pushCb) => {
      clearVis();
      while (queue.length) {
        const [r, c, ...rest] = queue.shift();
        if (vis[r][c]) continue;
        vis[r][c] = true;
        // console.log(`bfs r${r} c${c}`)
        if (!curCb(r, c, ...rest)) continue;
        displaces.forEach(([dr, dc]) => {
          if (!isInRange(r + dr, c + dc)) return;
          pushCb(r + dr, c + dc, ...rest);
        });
      }
    };

    doBfs(
      outsideQueue,
      (r, c) => {
        alpha[r][c] = 0;
        if (mapWithOutside[r][c] == WALL) {
          outsideWallQueue.push([r, c, 0]);
          return false;
        }
        if (mapWithOutside[r][c] == LOCK) {
          outsideLockQueue.push([r, c, 0]);
          return false;
        }
        return true;
      },
      (r, c) => outsideQueue.push([r, c]),
    );

    doBfs(
      outsideWallQueue,
      (r, c, depth) => {
        if (depth > 1) return false;
        alpha[r][c] = Math.min(alpha[r][c], 0);
        return true;
      },
      (r, c, depth) => outsideWallQueue.push([r, c, depth + 1]),
    );

    doBfs(
      outsideLockQueue,
      (r, c, depth) => {
        // if (depth == 3) {
        //   alpha[r][c] = Math.min(alpha[r][c], 0.8);
        //   return false;
        // }
        if (depth == 2) {
          alpha[r][c] = Math.min(alpha[r][c], 0.7);
          return false;
        }
        alpha[r][c] = 0;
        return true;
      },
      (r, c, depth) => outsideLockQueue.push([r, c, depth + 1]),
    );

    // console.log(
    //   alpha.map((r) => r.map((c) => (c < 0.5 ? " " : "#")).join("")).join("\n"),
    // );

    return alpha;
  }

  recomputeAlphaMap(locks, pushables, shouldAnimate) {
    const alpha = this.makeFreshMap(locks, pushables);
    if (!shouldAnimate) {
      this.alphaMap = alpha;
      return;
    }
    this.alphaMap.forEach((r, ridx) =>
      r.forEach((curVal, cidx) => {
        const newVal = alpha[ridx][cidx];
        if (newVal != curVal) {
          this.animations.push(
            new LerpAnimation(this.alphaMap[ridx], cidx, curVal, newVal, 24),
          );
        }
      }),
    );
  }

  render(game) {
    this.animations.tick();
    // shift by 2
    this.alphaMap.forEach((r, ridx) =>
      r.forEach((c, cidx) => {
        const pos = toPixelPos(new Position(cidx - 1, ridx - 1));
        game.drawBayer(pos.x, pos.y, cellW, cellH, 1 - c, true);
      }),
    );
  }
}
