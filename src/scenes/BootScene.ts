import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    // Load assets here, e.g. this.load.image("hero", "assets/hero.png");
  }

  create(): void {
    this.scene.start("Game");
  }
}
