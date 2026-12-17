import Phaser from "phaser";
import { FX } from "../../sprites";
import type { Faille, ToolDef } from "../types";

// Arrosoir de Pluie (arm 2): a little rain cloud over Constantine heals him,
// the companions and the Graine-Lumière if she is close. The Mines de Cendres
// listen for it (FAILLE_EVENTS.TOOL) to put their chimneys out for a while.

/** Reach of the shower around Constantine. */
export const RAIN_RADIUS = 70;
const HEAL = { player: 2, companion: 2, seed: 3 };

let rain: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
let splash: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

export const ARROSOIR: ToolDef = {
  id: "arrosoir",
  name: "Arrosoir de Pluie",
  cooldown: 12_000,
  start(f) {
    rain = f.scene.add
      .particles(0, 0, "fx", {
        frame: FX.drop,
        emitting: false,
        lifespan: 380,
        speedY: { min: 220, max: 280 },
        speedX: { min: -12, max: -4 },
        scaleY: 1.6,
        alpha: { start: 0.9, end: 0.4 },
        tint: [0x8fd0ff, 0xf0ffff],
        emitZone: {
          type: "random",
          source: new Phaser.Geom.Ellipse(0, 0, RAIN_RADIUS * 1.6, 26),
        } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
      })
      .setDepth(9_300);
    splash = f.scene.add
      .particles(0, 0, "fx", {
        frame: FX.ripple,
        emitting: false,
        lifespan: 420,
        scaleX: { start: 0.3, end: 1.1 },
        scaleY: { start: 0.15, end: 0.5 },
        alpha: { start: 0.7, end: 0 },
        tint: 0x8fd0ff,
        emitZone: {
          type: "random",
          source: new Phaser.Geom.Ellipse(0, 0, RAIN_RADIUS * 1.8, RAIN_RADIUS),
        } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
      })
      .setDepth(2);
  },
  use(f: Faille) {
    const p = f.player;
    const scene = f.scene;
    // the cloud gathers over his head, then pours for a second
    const cloud = scene.add
      .image(p.x, p.y - 46, "fx", FX.smoke)
      .setScale(0.5)
      .setTint(0xc8e8ff)
      .setAlpha(0)
      .setDepth(9_200);
    scene.tweens.add({
      targets: cloud,
      scale: 4,
      alpha: 0.85,
      duration: 220,
      ease: "Back.easeOut",
    });
    scene.tweens.add({
      targets: cloud,
      alpha: 0,
      delay: 1100,
      duration: 400,
      onComplete: () => cloud.destroy(),
    });
    let pours = 0;
    scene.time.addEvent({
      delay: 70,
      repeat: 14,
      callback: () => {
        cloud.setPosition(p.x, p.y - 46);
        rain?.explode(6, p.x, p.y - 38);
        if (pours++ % 2) splash?.explode(2, p.x, p.y + 10);
      },
    });
    f.flash(p.x, p.y, 0x8fd0ff, 140, 1.4, 900);
    f.healPlayer(HEAL.player);
    for (const c of f.companions())
      if (Phaser.Math.Distance.BetweenPoints(c, p) < RAIN_RADIUS * 1.5) c.heal(HEAL.companion);
    if (Phaser.Math.Distance.BetweenPoints(f.lightSeed, p) < RAIN_RADIUS * 1.8)
      f.healSeed(HEAL.seed);
    f.fx.leaves.explode(8, p.x, p.y);
    return true;
  },
};
