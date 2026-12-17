import Phaser from "phaser";
import { overrideSprite, spriteKeys } from "../legacy/constantine.js";

/** Une entrée du manifeste : un fichier, ou un fichier et une hauteur cible en pixels de jeu. */
type SpriteEntry = string | { file: string; height?: number };

const MANIFEST = "sprite-manifest";

/**
 * Charge les sprites de l'équipe déclarés dans public/assets/sprites.json, puis les
 * substitue aux sprites générés par le code avant de lancer le jeu.
 * Sans manifeste, ou avec un manifeste vide, le jeu garde ses sprites générés.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    this.load.json(MANIFEST, "assets/sprites.json");
  }

  create(): void {
    const manifest = (this.cache.json.get(MANIFEST) ?? {}) as Record<string, SpriteEntry>;
    const entries = Object.entries(manifest).filter(([key]) => !key.startsWith("_"));
    if (entries.length === 0) {
      this.scene.start("Constantine");
      return;
    }
    for (const [key, entry] of entries) {
      const file = typeof entry === "string" ? entry : entry.file;
      this.load.image(`sprite:${key}`, `assets/${file}`);
    }
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      const known = spriteKeys();
      for (const [key, entry] of entries) {
        const texKey = `sprite:${key}`;
        if (!this.textures.exists(texKey) || !(key in known)) {
          console.warn(`[sprites] ignoré : ${key}`);
          continue;
        }
        const src = this.textures.get(texKey).getSourceImage() as HTMLImageElement;
        overrideSprite(key, src, typeof entry === "string" ? undefined : entry.height);
      }
      this.scene.start("Constantine");
    });
    this.load.start();
  }
}
