import Phaser from "phaser";

export class GameScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Rectangle;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() {
    super("Game");
  }

  create(): void {
    const { width, height } = this.scale;

    this.add
      .text(width / 2, 60, "Heroic Game", { fontSize: "48px", color: "#ffffff" })
      .setOrigin(0.5);

    this.hero = this.add.rectangle(width / 2, height / 2, 48, 48, 0xffcc00);
    this.physics.add.existing(this.hero);
    (this.hero.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);

    this.cursors = this.input.keyboard?.createCursorKeys();
  }

  override update(): void {
    const body = this.hero.body as Phaser.Physics.Arcade.Body;
    const speed = 300;
    body.setVelocity(0);

    if (!this.cursors) return;
    if (this.cursors.left.isDown) body.setVelocityX(-speed);
    else if (this.cursors.right.isDown) body.setVelocityX(speed);
    if (this.cursors.up.isDown) body.setVelocityY(-speed);
    else if (this.cursors.down.isDown) body.setVelocityY(speed);
  }
}
