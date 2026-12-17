import Phaser from "phaser";
import { cv, start, step } from "../legacy/constantine.js";

const TEX = "constantine-frame";

/**
 * Scène principale : Phaser pilote la boucle de jeu et l'affichage.
 * Le moteur historique dessine dans un canvas 2D hors écran ; la scène l'envoie
 * à chaque image dans une CanvasTexture affichée en plein cadre, puis applique
 * les effets de caméra WebGL (bloom, vignettage).
 */
export class ConstantineScene extends Phaser.Scene {
  private frameImage!: Phaser.GameObjects.Image;
  private texture: Phaser.Textures.CanvasTexture | null = null;
  private texW = 0;
  private texH = 0;

  constructor() {
    super("Constantine");
  }

  create(): void {
    start();
    step(0);
    this.bindTexture();
    const { width, height } = this.scale;
    this.frameImage = this.add.image(0, 0, TEX).setOrigin(0, 0).setDisplaySize(width, height);

    if (this.renderer.type === Phaser.WEBGL) {
      Phaser.Actions.AddEffectBloom(this.cameras.main, {
        threshold: 0.82,
        blurRadius: 2,
        blendAmount: 0.4,
      });
      this.cameras.main.filters.external.addVignette(0.5, 0.5, 0.9, 0.18);
    }
  }

  override update(_time: number, delta: number): void {
    step(delta / 1000);
    if (cv.width !== this.texW || cv.height !== this.texH) {
      this.bindTexture();
      const { width, height } = this.scale;
      this.frameImage.setTexture(TEX).setDisplaySize(width, height);
    } else {
      this.texture?.refresh();
    }
  }

  /** (Re)crée la texture quand le moteur change de résolution (village 480x300, arène 384x240). */
  private bindTexture(): void {
    if (this.textures.exists(TEX)) this.textures.remove(TEX);
    this.texture = this.textures.addCanvas(TEX, cv);
    this.texW = cv.width;
    this.texH = cv.height;
  }
}
