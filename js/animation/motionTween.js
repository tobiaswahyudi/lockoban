const MOTION_TWEEN_RENDER = (tgt, key, from, to, frames, ease = 1) => {
  return (game, frame) => {
    const delta = to - from;
    const progress = Math.pow(frame / frames, ease);
    const res = from + delta * progress;
    tgt[key] = res;
  };
};

class LerpAnimation extends GSAnimation {
  constructor(tgt, key, from, to, frames, options) {
    super({
      ...getAnimationOptions(options),
      frames: frames,
      render: MOTION_TWEEN_RENDER(tgt, key, from, to, frames, options?.ease),
    });

    this.tgt = tgt;
    this.key;
    this.from = from;
    this.to = to;
  }
}
