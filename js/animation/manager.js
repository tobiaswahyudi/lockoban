class AnimationManager {
  constructor(game) {
    this.game = game;
    this.animations = [];
  }

  clear() {
    this.animations = [];
  }

  push(anim) {
    this.animations.push(anim);
  }

  get inputBlockedByAnimation() {
    return this.animations.some((a) => a.blocksInput);
  }

  handleInput(keyCode) {
    this.animations.forEach((a) => {
      if (a.needsInput) a.handleInput(keyCode);
    });
  }

  get needsRerender() {
    return this.animations.length > 0;
  }

  get length() {
    return this.animations.length;
  }

  tick() {
    this.animations.forEach((anim) => anim.tick(this.game));
    this.animations = this.animations.filter((anim) => !anim.finished);
  }
}
