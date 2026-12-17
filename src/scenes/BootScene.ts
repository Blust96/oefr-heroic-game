import Phaser from "phaser";
import { TERRITORY_ANIMS } from "../faille/arenas";
import { urlFlags } from "../progress";
import { initSound, loadSfx } from "../sfx";
import { createAnimations, loadSprites } from "../sprites";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    loadSprites(this);
    loadSfx(this);
  }

  create(): void {
    createAnimations(this.anims, TERRITORY_ANIMS);
    initSound(this.game);
    // ?scene=Sanctuary opens the village directly, ?territory=<id> a territory
    // (handy while iterating on art); otherwise the map of the Faille Noire
    const q = new URLSearchParams(window.location.search);
    const start =
      q.get("scene") === "Sanctuary" ? "Sanctuary" : urlFlags().territory ? "Game" : "Map";
    // the touch overlay outlives every scene switch, scenes bind to it
    this.scene.launch("Touch");
    this.scene.start(start);
  }
}
