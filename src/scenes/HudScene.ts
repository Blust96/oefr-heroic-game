import Phaser from "phaser";
import type { PickupKind } from "../sprites";
import { onResize } from "../layout";
import { HINT_FONT, UI_FONT } from "../ui";
import type { TouchScene } from "./TouchScene";

export interface HudState {
  wave: number;
  hp: number;
  hpMax: number;
  seedHp: number;
  seedMax: number;
  loot: Record<PickupKind, number>;
  buffs: string[];
}

// Runs on top of the Faille Noire, on its own camera, so the world camera's
// filters (bloom, grade, vignette) never blur the interface.
export class HudScene extends Phaser.Scene {
  private source?: () => HudState;
  private text!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private bars!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;
  private pending: [string, number] | null = null;

  constructor() {
    super("Hud");
  }

  bind(source: () => HudState): void {
    this.source = source;
  }

  create(): void {
    this.bars = this.add.graphics();
    this.text = this.add.text(8, 6, "", UI_FONT);
    this.banner = this.add
      .text(0, 0, "", {
        ...UI_FONT,
        fontSize: "16px",
        align: "center",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.hint = this.add
      .text(0, 0, "WASD/ZQSD : bouger · clic : Lance-Graines · TAB : Sanctuaire", HINT_FONT)
      .setOrigin(1, 1);
    onResize(this, () => {
      this.banner.setPosition(this.scale.width / 2, this.scale.height / 2 - 50);
      this.hint.setPosition(this.scale.width - 8, this.scale.height - 6);
    });
    if (this.pending) this.showBanner(...this.pending);
  }

  showBanner(text: string, hideAfter = 2200): void {
    if (!this.banner) {
      this.pending = [text, hideAfter];
      return;
    }
    this.pending = null;
    this.tweens.killTweensOf(this.banner);
    this.banner.setText(text).setAlpha(0).setScale(1.4);
    this.tweens.add({
      targets: this.banner,
      alpha: 1,
      scale: 1,
      duration: 260,
      ease: "Back.easeOut",
    });
    if (hideAfter)
      this.tweens.add({ targets: this.banner, alpha: 0, delay: hideAfter, duration: 400 });
  }

  override update(): void {
    // the keyboard hints mean nothing on a phone, the sticks speak for themselves
    this.hint.setVisible(!(this.scene.get("Touch") as TouchScene).active);
    const s = this.source?.();
    if (!s) return;
    const buffs = s.buffs.length ? `   [${s.buffs.join(" ")}]` : "";
    this.text.setText(
      `Faille Noire · Vague ${s.wave}   Sève ${s.loot.seve}   Éclats ${s.loot.eclat}${buffs}`,
    );
    const g = this.bars.clear();
    // Constantine: pink pips (Coral mascot colour), with a bevel
    for (let i = 0; i < s.hpMax; i++) {
      const x = 8 + i * 11;
      g.fillStyle(0x100030).fillRect(x, 21, 10, 9);
      if (i < s.hp) {
        g.fillStyle(0xc42aa6).fillRect(x + 1, 22, 8, 7);
        g.fillStyle(0xff47d7).fillRect(x + 1, 22, 8, 5);
        g.fillStyle(0xff9bea).fillRect(x + 2, 23, 3, 1);
      } else {
        g.fillStyle(0x2a1f4d).fillRect(x + 1, 22, 8, 7);
      }
    }
    // Graine-Lumière bar
    const x0 = 14 + s.hpMax * 11;
    const w = 96;
    const fill = (w * s.seedHp) / s.seedMax;
    const low = s.seedHp <= s.seedMax * 0.3;
    g.fillStyle(0x100030).fillRect(x0, 21, w + 2, 9);
    g.fillStyle(0x2a1f4d).fillRect(x0 + 1, 22, w, 7);
    g.fillStyle(low ? 0xb02848 : 0xe89a1c).fillRect(x0 + 1, 22, fill, 7);
    g.fillStyle(low ? 0xff3e68 : 0xffd23f).fillRect(x0 + 1, 22, fill, 5);
    g.fillStyle(0xfff4b0).fillRect(x0 + 1, 23, fill, 1);
    if (low && Math.floor(this.time.now / 250) % 2)
      g.lineStyle(1, 0xff3e68).strokeRect(x0, 21, w + 2, 9);
  }
}
