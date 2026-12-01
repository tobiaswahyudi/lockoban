const DEBUG_DRAW_VICINITY = false;

const TOOLS_BUTTON = {
  top: 119,
  left: 0,
  width: 266,
  height: 462,
};

const CLOSE_DRAW_BUTTON = {
  top: 310,
  left: 40,
  width: 168,
  height: 72,
  offset: 12,
};

const TOOLS_HINT = {
  top: 50,
  left: 20,
};

const PICK_HINT = {
  top: 590,
  left: 640,
};

// With the outer walls and such
const LOCK_POS = {
  top: 32,
  left: 352,
  width: 576,
  height: 480,
  wall: 32,
};

// lock inner
const LOCK_SIZE = {
  left: LOCK_POS.left + LOCK_POS.wall,
  top: LOCK_POS.top + LOCK_POS.wall,
  width: LOCK_POS.width - 2 * LOCK_POS.wall,
  height: LOCK_POS.height - LOCK_POS.wall,
};

const cellW = LOCK_SIZE.width / LOCK_MAP_SIZE.width;
const cellH = LOCK_SIZE.height / LOCK_MAP_SIZE.height;

const LOCK_BARS = {
  width: 128,
  left: 48,
};

const FILTER_RATIO = 4;

const HANDLE_Y_TO = 160;

const toPixelPos = (corner) => {
  return {
    x: LOCK_SIZE.left + cellW * (corner.x - 2),
    y: LOCK_SIZE.top + cellH * (corner.y - 2),
  };
};

const lockLowerMiddle = new Position(
  Math.floor(LOCK_MAP_SIZE.width / 2),
  Math.floor(LOCK_MAP_SIZE.height) + 3,
);

const drawArrow = (path, tail, head, arrowWidth) => {
  const arrowLeft = head.add(new Position(-arrowWidth, -arrowWidth));
  const arrowRight = head.add(new Position(arrowWidth, -arrowWidth));

  path.moveTo(...positionToArray(toPixelPos(tail)));
  path.lineTo(...positionToArray(toPixelPos(head)));
  path.lineTo(...positionToArray(toPixelPos(arrowLeft)));
  path.moveTo(...positionToArray(toPixelPos(head)));
  path.lineTo(...positionToArray(toPixelPos(arrowRight)));
};

class LevelState {
  constructor() {
    this.pickPoints = [];
    this.pickEndDir = Direction.UP;
    this.currentPickPosition = lockLowerMiddle.clone();
    this.locks = [];
    this.pushables = [];
    this.firstDraw = true;
  }

  clone() {
    const c = new LevelState();
    c.pickPoints = this.pickPoints;
    c.pickEndDir = this.pickEndDir;
    c.currentPickPosition = this.currentPickPosition.clone();
    c.locks = this.locks.map((x) => x.clone());
    c.pushables = this.pushables.map((x) => x.clone());
    c.firstDraw = this.firstDraw;

    return c;
  }
}

class Level {
  constructor(game) {
    this.game = game;

    this.isEditingPick = false;

    this.states = [];
    this.animations = new AnimationManager(game);

    this.states.push(new LevelState());

    const parsedMap = parseMap();

    this.map = parsedMap.walls;
    this.mapGrid = parsedMap.mapGrid;

    this.state.pickPoints = [new Position(0, 0), new Position(0, HANDLE_Y_TO)];
    this.state.pickEndDir = Direction.UP;
    this.state.currentPickPosition = lockLowerMiddle.clone();
    this.state.locks = parsedMap.locks;
    this.state.pushables = parsedMap.pushables;

    this.bayerFog = new BayerFog(
      game,
      this.map,
      this.state.locks,
      this.state.pushables,
    );

    this.pickEditingPoints = [];
    this.lastPickEditPoint = undefined;

    this.lastMoveDir = Direction.UP;

    this.toolsButton = new CanvasButton(
      game,
      TOOLS_BUTTON.left,
      TOOLS_BUTTON.top,
      {
        width: TOOLS_BUTTON.width,
        height: TOOLS_BUTTON.height,
        handler: this.startPickEditorMode.bind(this),
        normalSprite: ASSETS.UI.TOOLS.DEFAULT,
        hoverSprite: ASSETS.UI.TOOLS.HOVER,
        disabledSprite: undefined,
        spriteOffset: {
          x: 0,
          y: -12,
        },
      },
    );

    this.finishDrawButton = new CanvasButton(
      game,
      CLOSE_DRAW_BUTTON.left,
      CLOSE_DRAW_BUTTON.top,
      {
        width: CLOSE_DRAW_BUTTON.width,
        height: CLOSE_DRAW_BUTTON.height,
        handler: () => {
          this.isEditingPick = false;
          this.cloneState();
          this.state.firstDraw = false;

          this.state.pickPoints = this.pickEditingPoints.map(
            (p) => new Position(p.x, p.y),
          );

          const [p1, p2, ..._] = this.state.pickPoints;
          const endDisplacement = p1.add(p2.negate()).normalize();
          this.state.pickEndDir =
            VecToDir[strPosition(endDisplacement.x, endDisplacement.y)];
          console.log(`after edit ped = ${this.state.pickEndDir}`);

          // Find the lock's highest point = lowest y
          // and find the lock's horizontal span
          let lowestY = 1000;

          this.pickEditingPoints.forEach((pt) => {
            lowestY = Math.min(lowestY, pt.y);
          });

          this.state.currentPickPosition = new Position(
            this.pickEditingPoints[0].x,
            lockLowerMiddle.y + this.pickEditingPoints[0].y - lowestY,
          );
        },
        spriteOffset: {
          x: -12,
          y: -12,
        },
        text: ["Done, use", "new lockpick"],
        textOffset: {
          x: 0,
          y: -24,
        },
      },
    );

    this.cancelDrawButton = new CanvasButton(
      game,
      CLOSE_DRAW_BUTTON.left,
      CLOSE_DRAW_BUTTON.top + 100,
      {
        width: CLOSE_DRAW_BUTTON.width,
        height: CLOSE_DRAW_BUTTON.height,
        handler: () => {
          this.isEditingPick = false;
        },
        spriteOffset: {
          x: -12,
          y: -12,
        },
        text: ["Cancel, use", "old lockpick"],
        textOffset: {
          x: 0,
          y: -24,
        },
      },
    );

    this.connectHandleButton = new CanvasButton(
      game,
      PICK_HINT.left - CLOSE_DRAW_BUTTON.width / 2,
      PICK_HINT.top - 32,
      {
        width: CLOSE_DRAW_BUTTON.width,
        height: CLOSE_DRAW_BUTTON.height,
        handler: this.finishCurrentPickEditing.bind(this),
        spriteOffset: {
          x: -12,
          y: -12,
        },
        text: ["Connect to", "Handle"],
        textOffset: {
          x: 0,
          y: -24,
        },
      },
    );

    this.buttons = [
      this.toolsButton,
      this.finishDrawButton,
      this.cancelDrawButton,
      this.connectHandleButton,
    ];

    this.transparency = { v: 1 };

    this.moveableBarTranslate = { y: 0 };

    this.moveableLockBar = new Path2D();
    this.moveableLockBar.moveTo(0, 0);
    this.moveableLockBar.lineTo(128, 0);
    this.moveableLockBar.lineTo(128, 64);
    this.moveableLockBar.lineTo(64, 64);
    this.moveableLockBar.lineTo(64, 80);
    this.moveableLockBar.lineTo(128, 80);
    this.moveableLockBar.lineTo(128, 112);
    this.moveableLockBar.lineTo(0, 112);

    this.hasWon = false;
  }

  get state() {
    return this.states[this.states.length - 1];
  }

  cloneState() {
    this.states.push(this.state.clone());
  }

  popState() {
    if (this.states.length > 1) this.states.splice(this.states.length - 1, 1);
  }

  checkWalls(r, c) {
    if (r < 0 || r >= this.map.length) return false;
    if (c < 0 || c >= this.map[0].length) return false;
    return this.map[r][c];
  }

  checkLocks(r, c) {
    return this.state.locks.some((l) => {
      return l.cells.some(([cr, cc]) => cr == r && cc == c);
    });
  }

  findLockWithKeyhole(r, c) {
    return this.state.locks.find((l) => {
      const [khr, khc] = l.keyhole;
      return khr == r && khc == c;
    });
  }

  findPushable(r, c) {
    return this.state.pushables.find((l) => {
      return l.cells.some((pt) => pt.y == r && pt.x == c);
    });
  }

  checkMap(r, c) {
    return this.checkWalls(r, c) || this.checkLocks(r, c);
  }

  drawLockpickPath(points, displace = new Position()) {
    const pickPath = new Path2D();

    // Draw line
    points.forEach((pt, idx) => {
      if (idx == 0) {
        pickPath.moveTo(...positionToArray(toPixelPos(displace.add(pt))));
      } else {
        pickPath.lineTo(...positionToArray(toPixelPos(displace.add(pt))));
      }
    });
    this.game.drawPath(pickPath, {
      stroke: COLORS.SLATE,
      strokeWidth: 3,
      fill: undefined,
    });
  }

  startPickEditorMode() {
    console.log("start pick editor; clear stuff");
    this.isEditingPick = true;
    this.finishDrawButton.disabled = true;

    this.pickEditingPoints = [];
    this.lastPickEditPoint = undefined;
  }

  // startLevelEditorMode() {
  //   this.isLevelEditorMode = !this.isLevelEditorMode;
  //   if (this.isLevelEditorMode) {
  //     // this.map.forEach((row) => row.forEach((_, idx) => (row[idx] = false)));
  //   } else {
  //     console.log(
  //       this.map
  //         .map((row) => row.map((c) => (c ? "#" : ".")).join(""))
  //         .join("\n"),
  //     );
  //   }
  // }

  finishCurrentPickEditing() {
    if (this.pickEditingPoints.length == 0) return;
    // When finish pick editing, we just connect the last point downwards to +128
    // move the mouse just for a bit.
    const curMouse = { ...this.game.mouse };
    this.game.mouse.y += HANDLE_Y_TO * cellH;
    const goodToAdd = this.addNewPickPoint();
    this.game.mouse = curMouse;

    if (!goodToAdd) return;

    // Finish pick editing.
    this.finishDrawButton.disabled = false;
    this.lastPickEditPoint = undefined;
  }

  handleInput(keyCode) {
    if (this.hasWon) return false;

    let intentMoveDir;
    switch (keyCode) {
      case "ArrowUp":
      case "KeyW": {
        intentMoveDir = Direction.UP;
        break;
      }
      case "ArrowDown":
      case "KeyS": {
        intentMoveDir = Direction.DOWN;
        break;
      }
      case "ArrowLeft":
      case "KeyA": {
        intentMoveDir = Direction.LEFT;
        break;
      }
      case "ArrowRight":
      case "KeyD": {
        intentMoveDir = Direction.RIGHT;
        break;
      }
      case "KeyZ": {
        if (this.isEditingPick) {
          // remove last point
          this.pickEditingPoints.pop();
          this.lastPickEditPoint =
            this.pickEditingPoints[this.pickEditingPoints.length - 1];
          this.finishDrawButton.disabled = true;
        } else {
          this.animations.clear();
          this.popState();
          this.bayerFog.recomputeAlphaMap(
            this.state.locks,
            this.state.pushables,
          );
        }
        return true;
      }
      case "Space":
      case "KeyR":
      case "Escape":
      default:
        console.log(`${keyCode} pressed; no handler`);
        return false;
    }

    if (this.isEditingPick) return false;
    this.cloneState();

    const displacement = this.pickDisplacement;
    const good = this.canThePickMoveWithDir(intentMoveDir, displacement);

    this.lastMoveDir = intentMoveDir;

    if (good) {
      this.state.currentPickPosition = this.state.currentPickPosition.add(
        DirVec[this.lastMoveDir],
      );
    } else {
      this.popState();
    }
    return true;
  }

  doPickEditChecks(cur) {
    const pc = this.pickEditingPoints.length;
    // If there's 0 or 1 point then there's no segments so it's good
    if (pc < 2) return true;

    // cant coincide with any existing point
    const anyPointCoincide = this.pickEditingPoints.some(
      (p) => p.x == cur.x && p.y == cur.y,
    );
    if (anyPointCoincide) return false;

    // Cant intersect any
    const pM1 = this.pickEditingPoints[pc - 1];
    const pM2 = this.pickEditingPoints[pc - 2];

    const lastLine = parseLine(pM1, pM2);
    const newLine = parseLine(cur, pM1);

    let anyCross = false;

    this.pickEditingPoints.forEach((p1, idx, arr) => {
      // Do for all except last segment
      if (idx >= pc - 2) return;
      const p2 = arr[idx + 1];

      const crosses = checkIntersect(newLine, true)(parseLine(p1, p2));
      anyCross = anyCross || crosses;
    });

    if (anyCross) return false;

    // check last seg with not strict (otherwise will fail cos same corner)
    return !checkIntersect(newLine, false)(lastLine);
  }

  // Returns false if point was not added
  addNewPickPoint() {
    // add new at current isometric position.
    if (this.isEditingPick) {
      if (!this.lastPickEditPoint) {
        this.finishDrawButton.disabled = true;
        this.lastPickEditPoint = this.mouseCorner;
        this.pickEditingPoints = [];
        this.pickEditingPoints.push(this.lastPickEditPoint);
        return true;
      } else {
        const newPoint = this.isometricCorner();
        if (!this.doPickEditChecks(newPoint)) {
          // Collision!
          console.log("Collision!! Bad!");
          return false;
        }
        this.lastPickEditPoint = newPoint;
        this.pickEditingPoints.push(this.lastPickEditPoint);
        return true;
      }
    }
  }

  handleMouseClick() {
    // Check buttons first -- but if any are clicked; don't do other checks
    let anyButtonClicked = false;
    const checkButton = (b) => {
      b.checkHovered(this.game.mouse.x, this.game.mouse.y);
      if (b.hovered && b.handler) {
        anyButtonClicked = true;
        b.handler();
      }
    };

    this.buttons.forEach(checkButton);

    this.currentMouseDown = this.mouseCorner;

    if (anyButtonClicked) return;
    if (this.mouseOutsideLockBounds) return;
    this.addNewPickPoint();
  }

  handleMouseUp() {
    // If editing lockpick; put line
    this.currentMouseDown = undefined;
  }

  drawFilter() {
    const dw = this.game.width / FILTER_RATIO;
    const dh = this.game.height / FILTER_RATIO;
    for (let i = 0; i < FILTER_RATIO; i++) {
      for (let j = 0; j < FILTER_RATIO; j++) {
        this.game.drawImage(ASSETS.UI.FILTER, dw * i, dh * j, dw, dh);
      }
    }
  }

  drawLockWalls() {
    // this.game.drawRect(
    //   LOCK_POS.left + LOCK_BARS.left,
    //   0,
    //   LOCK_BARS.width,
    //   LOCK_POS.top,
    //   {
    //     fill: COLORS.SLATE,
    //   },
    // );

    this.game.drawRect(
      LOCK_POS.left + LOCK_POS.width - LOCK_BARS.left - LOCK_BARS.width,
      0,
      LOCK_BARS.width,
      LOCK_POS.top,
      {
        fill: COLORS.SLATE,
      },
    );

    // this.game.drawRect(
    //   LOCK_POS.left,
    //   LOCK_POS.top,
    //   LOCK_POS.width,
    //   LOCK_POS.height,
    //   {
    //     fill: wallColor,
    //   },
    // );

    this.game.drawRect(
      LOCK_SIZE.left,
      LOCK_SIZE.top,
      LOCK_SIZE.width,
      LOCK_SIZE.height,
      {
        fill: COLORS.CREAM,
      },
    );

    this.game.drawRect(
      LOCK_POS.left + 32 + 128,
      LOCK_POS.top + 32,
      LOCK_POS.width - 2 * (32 + 128),
      LOCK_POS.height + 32,
      {
        fill: COLORS.CREAM,
      },
    );

    this.game.drawText(
      ["WASD or Arrows to move lockpick  |  Z to undo"],
      PICK_HINT.left,
      PICK_HINT.top,
      {
        color: COLORS.RED,
        font: "600 30px Daruma",
        lineSpacing: 30,
        align: "center",
      },
    );
  }

  drawLockMap() {
    this.map.forEach((row, ridx) => {
      row.forEach((cell, cidx) => {
        const cellLetter = this.mapGrid[ridx][cidx];
        if (cell) {
          this.game.drawRect(
            ...positionToArray(toPixelPos(new Position(cidx, ridx))),
            cellW,
            cellH,
            {
              fill: cellLetter == "%" ? undefined : COLORS.BLACK,
            },
          );
        } else {
          if ((ridx + cidx) % 2 == 1) {
            this.game.drawRect(
              ...positionToArray(toPixelPos(new Position(cidx, ridx))),
              cellW,
              cellH,
              {
                fill: COLORS.WHITE,
              },
            );
          }
        }
      });
    });
  }

  drawToolButton() {
    this.game.drawText(
      ["Click tools to", "modify pick shape"],
      TOOLS_HINT.left,
      TOOLS_HINT.top,
      {
        color: COLORS.RED,
        font: "600 32px Daruma",
        lineSpacing: 30,
      },
    );
  }

  drawPickEditOverlay() {
    if (!this.isEditingPick) return;
    this.drawFilter();

    this.finishDrawButton.render();
    this.cancelDrawButton.render();
    this.connectHandleButton.render();

    // Draw line
    this.drawLockpickPath(this.pickEditingPoints);

    if (this.state.firstDraw) {
      const newPath = new Path2D();

      const hint1 = new Position(6, 25);
      const hint2 = new Position(4, 25);
      const hint3 = new Position(18, 32);
      const hint4 = new Position(-14, 16);

      drawArrow(newPath, hint1.add(new Position(0.5, -7)), hint1, 0.3);
      drawArrow(newPath, hint2.add(new Position(-0.5, -3)), hint2, 0.3);
      drawArrow(newPath, hint3.add(new Position(0.5, -6)), hint3, 0.3);
      drawArrow(newPath, hint4.add(new Position(0, -3)), hint4, 0.3);
      this.game.drawPath(newPath, {
        stroke: COLORS.BLACK,
        strokeWidth: 3,
        fill: undefined,
      });

      this.game.drawText(["MINI TUTORIAL", "1. click here"], 440, 258, {
        color: COLORS.BLACK,
        font: "600 24px Daruma",
        lineSpacing: 30,
      });

      this.game.drawText(["2. then click here"], 260, 358, {
        color: COLORS.BLACK,
        font: "600 24px Daruma",
        lineSpacing: 30,
      });

      this.game.drawText(["3. Click connect to handle"], 580, 380, {
        color: COLORS.BLACK,
        font: "600 24px Daruma",
        lineSpacing: 30,
      });

      this.game.drawText(["4. Click done"], 80, 200, {
        color: COLORS.BLACK,
        font: "600 24px Daruma",
        lineSpacing: 30,
      });
      this.game.drawText(["press Z if you", "make a mistake"], 320, 530, {
        color: COLORS.BLACK,
        font: "600 24px Daruma",
        lineSpacing: 30,
      });
    } else {
      this.game.drawText(
        [
          "1. draw inside lock",
          "    (start from the end",
          "    of new lockpick)",
          "2. connect to handle",
          "3. click done",
        ],
        8,
        140,
        {
          color: COLORS.BLACK,
          font: "600 26px Daruma",
          lineSpacing: 30,
        },
      );
      this.game.drawText(["Z to undo"], 320, 530, {
        color: COLORS.BLACK,
        font: "600 24px Daruma",
        lineSpacing: 30,
      });
    }

    if (!this.mouseOutsideLockBounds) {
      this.game.drawCircle(
        ...positionToArray(toPixelPos(this.mouseCorner)),
        4,
        COLORS.RED,
        true,
      );
      if (!!this.lastPickEditPoint) {
        const newPath = new Path2D();
        newPath.moveTo(...positionToArray(toPixelPos(this.lastPickEditPoint)));
        newPath.lineTo(...positionToArray(toPixelPos(this.isometricCorner())));
        this.game.drawPath(newPath, {
          stroke: COLORS.SCARLET,
          strokeWidth: 3,
          fill: undefined,
        });
      }
    } else {
      if (!!this.lastPickEditPoint) {
        // draw arrow down
        const newPath = new Path2D();
        const lastPoint = new Position(
          this.lastPickEditPoint.x,
          this.lastPickEditPoint.y,
        );
        const arrowTip = lastPoint.add(new Position(0, 3));

        drawArrow(newPath, lastPoint, arrowTip, 0.5);
        this.game.drawPath(newPath, {
          stroke: COLORS.SCARLET,
          strokeWidth: 3,
          fill: undefined,
        });
      }
    }
  }

  get mouseCorner() {
    return {
      x: Math.round((this.game.mouse.x - LOCK_SIZE.left) / cellW) + 2,
      y: Math.round((this.game.mouse.y - LOCK_SIZE.top) / cellH) + 2,
    };
  }

  get mouseOutsideLockBounds() {
    const cr = this.mouseCorner;
    return (
      !inside(0, this.mapGrid[0].length)(cr.x) ||
      !inside(0, this.mapGrid.length)(cr.y)
    );
  }

  get pickDisplacement() {
    const pickEnd = this.state.pickPoints[0];
    return pickEnd.negate().add(this.state.currentPickPosition);
  }

  isometricCorner(bounded = false) {
    const curCorner = this.mouseCorner;
    if (!this.lastPickEditPoint) return curCorner;
    const xDelta = Math.abs(this.lastPickEditPoint.x - curCorner.x);
    const yDelta = Math.abs(this.lastPickEditPoint.y - curCorner.y);

    const xDir = (this.lastPickEditPoint.x - curCorner.x) / xDelta;
    const yDir = (this.lastPickEditPoint.y - curCorner.y) / yDelta;

    if (xDelta > yDelta) {
      return {
        x: bounded ? this.lastPickEditPoint.x + xDir : curCorner.x,
        y: this.lastPickEditPoint.y,
      };
    } else {
      return {
        y: bounded ? this.lastPickEditPoint.y + yDir : curCorner.y,
        x: this.lastPickEditPoint.x,
      };
    }
  }

  getPickVicinity(dir, displacement = new Position(0, 0)) {
    const pc = this.state.pickPoints.length;

    return (
      this.state.pickPoints
        // line pairs
        .flatMap((p1, idx, arr) => {
          // Do for all except last segment
          if (idx == pc - 1) return [];
          const p2 = arr[idx + 1];

          return [[p1, p2]];
        })
        .map(([p1, p2], idx) => {
          const vic = getLineVicinity(parseLine(p1, p2), dir, displacement);
          if (idx == 0) vic.end = true;
          return vic;
        })
    );
  }

  findLockFromKeyholePair([pa, pb]) {
    // dir = pickEndDir and the two blocks are the keyholes of a lock.
    const checkPair = ([[ar, ac], [br, bc]]) => {
      return (
        (ac == pa.x && ar == pa.y && bc == pb.x && br == pb.y) ||
        (ac == pb.x && ar == pb.y && bc == pa.x && br == pa.y)
      );
    };

    return this.state.locks.find((l) => checkPair(l.keyholes));
  }

  canThePickMoveWithDir(dir, displacement) {
    const vicinity = this.getPickVicinity(dir, displacement);

    /** check push
     *
     * can move if between obstacle and wall.
     * if cap both obstacles, then push
     * for along, always push. but check walls first
     *
     * i guess this means gotta check in the cases
     */

    const affectedPushables = [];
    let pushablesToCheck = [];
    const checkedPushables = {};

    let lockToOpen = undefined;

    const checkPushableCanMove = (pap) => {
      if (checkedPushables[pap.id]) return true;
      checkedPushables[pap.id] = true;

      const dirChecks = pap.dirChecks[dir];
      const anyCellBlocked = dirChecks.some(
        (p) => this.checkWalls(p.y, p.x) || this.checkLocks(p.y, p.x),
      );
      if (anyCellBlocked) return false;

      const chainedPushables = dirChecks
        .map((p) => this.findPushable(p.y, p.x))
        .filter((x) => !!x);

      // console.log(chainedPushables);

      affectedPushables.push(...chainedPushables);
      pushablesToCheck.push(...chainedPushables);

      return true;
    };

    const allGood = vicinity
      .map((vic) => {
        if (vic.type == "cap") {
          // obstacle and wall = no push
          const [pa, pb] = vic.points;
          // If it's the pick end AND the two cells are keyhole, assume yes. but other segments can still fail it
          const openingLock = this.findLockFromKeyholePair(vic.points);
          if (openingLock) {
            lockToOpen = openingLock;
            return true;
          }

          const pap = this.findPushable(pa.y, pa.x);
          const pbp = this.findPushable(pb.y, pb.x);
          const isBothPointsSamePushable = !!pap && pap == pbp;

          if (isBothPointsSamePushable) {
            // check later
            affectedPushables.push(pap);
          }

          // blocked if both cells are blocked.
          // aka good if any cell is not blocked.
          return vic.points.some((p) => !this.checkMap(p.y, p.x));
        } else {
          // instant fail if any cell is a wall.
          // pass only if every cell is not a wall.
          const anyWallOrLock = vic.points.some(
            (p) => this.checkWalls(p.y, p.x) || this.checkLocks(p.y, p.x),
          );

          if (anyWallOrLock) return false;

          const adjacentPushables = vic.points
            .map((pt) => this.findPushable(pt.y, pt.x))
            .filter((v) => !!v);

          const dedupedPushables = [...new Set(adjacentPushables)];
          affectedPushables.push(...dedupedPushables);

          return true;
        }
      })
      .every((vgood) => vgood);

    if (!allGood) return false;

    pushablesToCheck.push(...affectedPushables);

    while (pushablesToCheck.length) {
      const [curPushable] = pushablesToCheck.splice(0, 1);
      const canMove = checkPushableCanMove(curPushable);
      if (!canMove) return false;
    }

    // At this point it's actually good
    if (lockToOpen) {
      this.state.locks = this.state.locks.filter((l) => l != lockToOpen);
      this.animations.push(new FlyLockAnimation(lockToOpen));
    }

    const dedupedPushables = [...new Set(affectedPushables)];
    dedupedPushables.forEach((p) => {
      p.displacement = p.displacement.add(DirVec[dir]);
    });

    this.bayerFog.recomputeAlphaMap(
      this.state.locks,
      this.state.pushables,
      true,
    );

    const pushablesBelowLock = dedupedPushables.filter((p) => {
      return p.maxY + p.displacement.y > this.mapGrid.length;
    });

    const winCon = this.state.pushables.find((p) => p.number == 9);
    if (winCon.displacement.x == 4) {
      this.transitionToWinScreen();
    }

    pushablesBelowLock.forEach((p) => {
      this.animations.push(new FlyPushableAnimation(p));
      this.state.pushables = this.state.pushables.filter((l) => l != p);
    });

    this.push;

    return true;
  }

  transitionToWinScreen() {
    this.hasWon = true;
    this.animations.push(
      new LerpAnimation(this.moveableBarTranslate, "y", 0, -112, 90, {
        callback: () => {
          this.animations.push(
            new LerpAnimation(this.transparency, "v", 1, 0, 45, {
              callback: () => {
                this.game.scene = "winscreen";
              },
            }),
          );
        },
      }),
    );
  }

  // HELPER for collision checking
  drawPickVicinity(displacement) {
    if (!DEBUG_DRAW_VICINITY) return;

    const allVicinity = new Set(
      this.getPickVicinity(this.lastMoveDir, displacement)
        .flatMap((c) => c.points)
        .map(strPosition),
    );

    const dedupVicinity = [...allVicinity].map(strToPosition);

    dedupVicinity.forEach((p) => {
      const pp = toPixelPos(p.add(new Position(0.5, 0.5)));
      this.game.drawCircle(
        pp.x,
        pp.y,
        2,
        this.checkMap(p.y, p.x) ? COLORS.RED : "#00FF00",
        true,
      );
    });
  }
  // END HELPER

  render() {
    const { width, height } = this.game;
    // Game area background
    this.game.drawRect(0, 0, width, height, { fill: COLORS.CREAM });

    // this.finishDrawButton.disabled = !this.isEditingPick;
    this.toolsButton.disabled = this.isEditingPick;

    // get mouse position
    const mouseOnCellCorner = this.mouseCorner;

    this.toolsButton.render();
    this.drawLockWalls();

    // Lockpick
    const displacement = this.pickDisplacement;

    // move pick position
    // if (!this.isEditingPick)
    //   this.state.currentPickPosition = this.isometricCorner(true);

    this.drawToolButton();
    this.drawLockMap();

    this.state.locks.forEach((l) => l.render(this.game));
    this.state.pushables.forEach((l) => l.render(this.game));
    // draw thingy
    this.game.ctx.save();
    this.game.ctx.translate(16 + LOCK_SIZE.left, this.moveableBarTranslate.y);
    this.game.drawPath(this.moveableLockBar, {
      fill: COLORS.SLATE,
    });
    this.game.ctx.restore();

    this.drawLockpickPath(this.state.pickPoints, displacement);
    this.drawPickVicinity(displacement);

    this.bayerFog.render(this.game);

    this.drawPickEditOverlay();
    this.animations.tick();

    // Duplicated code whatev
    const bayerSize = 16;
    for (let x = 0; x < width; x += bayerSize) {
      for (let y = 0; y < height; y += bayerSize) {
        this.game.drawBayer(x, y, bayerSize, bayerSize, this.transparency.v);
      }
    }
  }
}
