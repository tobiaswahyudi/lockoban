class WinScreen {
  constructor(game) {
    this.animations = new AnimationManager(game);
    this.game = game;

    this.transparency = { v: 0 };
    this.animations.push(new LerpAnimation(this.transparency, "v", 0, 1, 45));
  }

  render() {
    const { width, height } = this.game;
    // Game area background
    this.game.drawImage(ASSETS.WIN.BOTTOM, 0, 0, width, height);
    // Flare and confetti
    this.animations.tick();

    let scale = 3.4 + 0.3 * Math.sin(new Date().getTime() / 600);

    this.game.ctx.save();
    this.game.ctx.translate(180 * 4, 111 * 4);
    this.game.ctx.scale(scale, scale);
    this.game.ctx.translate(-57, -80);
    this.game.drawImage(ASSETS.WIN.FLARE, 0, 0);
    this.game.ctx.restore();

    this.game.drawText("Thanks for playing! :)", 320, 30, {
      color: COLORS.WHITE,
      font: "600 64px Daruma",
      lineSpacing: 30,
      align: "left",
    });
    this.game.drawText("We hope you had a confounding 2026!", 320, 110, {
      color: COLORS.WHITE,
      font: "600 32px Daruma",
      lineSpacing: 30,
      align: "left",
    });
    this.game.drawImage(ASSETS.WIN.TOP, 0, 0, width, height);

    // Mask with bayers

    const bayerSize = 16;
    for (let x = 0; x < width; x += bayerSize) {
      for (let y = 0; y < height; y += bayerSize) {
        this.game.drawBayer(x, y, bayerSize, bayerSize, this.transparency.v);
      }
    }

    if (this.animations.length < 800) {
      if (Math.random() < 0.4) {
        const colors = [COLORS.CREAM, COLORS.PINK, COLORS.RED, COLORS.SCARLET];
        this.animations.push(
          new ParticleAnimation(
            500,
            new Position(randomRange(-40, 40) + 38 * 4, -28 * 4),
            randomChoice(colors),
          ),
        );
      }
    }
  }
}
