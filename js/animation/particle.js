const PARTICLE_RENDER = (pos, color, frames) => {
  let rotation = randomRange(-2, 2);
  const omega = randomRange(-0.1, 0.1);

  const gravity = randomRange(2, 3);
  const absXVel = randomRange(1, 1.5);

  const vel = new Position(maybeFlip(absXVel), gravity);

  const width = 12;
  const height = 6;

  let scale = 1;
  const scaleDiff = 1 / frames;

  return (game, frame) => {
    if (frame % 5 == 0) if(Math.random() < 0.15) vel.x = -vel.x;

    // vel.y += gravity;
    pos.x += vel.x;
    pos.y += vel.y;

    game.ctx.save();
    game.ctx.translate(pos.x, pos.y);
    game.ctx.rotate(rotation);
    game.ctx.scale(scale, scale);
    scale -= scaleDiff;
    rotation += omega;

    game.drawRect(-width / 2, -height / 2, width, height, {
      fill: color,
    });
    game.ctx.restore();
  };
};

class ParticleAnimation extends GSAnimation {
  constructor(frames, pos, color) {
    super({
      frames: frames,
      render: PARTICLE_RENDER(pos, color, frames),
      absoluteSize: true
    });
  }
}
