class FlyLockAnimation extends GSAnimation {
  constructor(lock, params = {}, callback) {

    params = {
      gravity: new Position(0, 0.8),
      ...params,
    };

    lock = lock.clone();

    let rotation = 0;
    const omega = randomRange(-0.05, 0.05);
    // randoms
    const vel = new Position(randomRange(-2, 2), -6);
    const pos = new Position();

    const render = (game, frame) => {
      const { gravity, shrink } = params;

      vel.x += gravity.x;
      vel.y += gravity.y;

      pos.x += vel.x;
      pos.y += vel.y;

      game.ctx.save();
      const displacement = toPixelPos(lock.center);
      //   first move back so lock is at zero
      game.ctx.translate(pos.x, pos.y);
      game.ctx.translate(displacement.x, displacement.y);
      game.ctx.rotate(rotation);
      game.ctx.translate(-displacement.x, -displacement.y);
      rotation += omega;
      lock.render(game);
      game.ctx.restore();
    };

    super({
      frames: 60,
      render,
      callback: callback,
      absoluteSize: true,
      ...params,
    });
  }
}

class FlyPushableAnimation extends GSAnimation {
  constructor(pushable, params = {}, callback) {

    params = {
      gravity: new Position(0, 0.8),
      ...params,
    };

    pushable = pushable.clone();

    const center = pushable.center;

    let rotation = 0;
    const omega = randomRange(-0.05, 0.05);
    // randoms
    const vel = new Position(randomRange(-2, 2), -6);
    const pos = new Position();

    const render = (game, frame) => {
      const { gravity, shrink } = params;

      vel.x += gravity.x;
      vel.y += gravity.y;

      pos.x += vel.x;
      pos.y += vel.y;

      game.ctx.save();
      const displacement = toPixelPos(center);
      //   first move back so lock is at zero
      game.ctx.translate(pos.x, pos.y);
      game.ctx.translate(displacement.x, displacement.y);
      game.ctx.rotate(rotation);
      game.ctx.translate(-displacement.x, -displacement.y);
      rotation += omega;
      pushable.render(game);
      game.ctx.restore();
    };

    super({
      frames: 60,
      render,
      callback: callback,
      absoluteSize: true,
      ...params,
    });
  }
}
