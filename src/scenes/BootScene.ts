import Phaser from "phaser";
import { createAnimations, loadSprites } from "../sprites";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    loadSprites(this);
  }

  create(): void {
    createAnimations(this.anims);
    // ?scene=Sanctuary opens the village directly (handy while iterating on art)
    const start =
      new URLSearchParams(window.location.search).get("scene") === "Sanctuary"
        ? "Sanctuary"
        : "Game";
    // the touch overlay outlives every scene switch, scenes bind to it
    this.scene.launch("Touch");
    this.scene.start(start);
  }
}
