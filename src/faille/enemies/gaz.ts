import Phaser from "phaser";
import type { Enemy, EnemyDef } from "../enemy";
import type { Faille } from "../types";
import { placeholderBoss } from "./common";

// Gaz, Plaines Brumeuses: les Pouffeurs, little greenish clouds. Fast; they
// burst on contact.

export type GazKind = "pouffeur" | "brumeux" | "souffleur" | "bulleMere";

/** The Pouffeur pops in a puff of gas. */
export function boom(f: Faille, e: Enemy): void {
  const fx = f.scene.add.sprite(e.x, e.y, "pouffeur", 4).setDepth(e.depth).play("pouffeur-boom");
  fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
  f.fx.puffs.explode(10, e.x, e.y);
  f.flash(e.x, e.y, 0xd8f070, 120, 2, 300);
  f.shake(120, 0.005);
  e.destroy();
}

const pouffeur: EnemyDef = {
  name: "Pouffeur",
  fiche: "Les Pouffeurs : de petits nuages de gaz, rapides, qui éclatent au contact.",
  texture: "pouffeur",
  anim: "pouffeur-move",
  hp: 1,
  speed: 80,
  target: "player",
  body: [16, 14, 8, 10],
  shadow: [16, 14],
  light: [0xb7d45a, 56, 0.7],
  sap: 1,
  onTouchPlayer(e, f) {
    boom(f, e);
    f.hurtPlayer(1);
    return true;
  },
  onTouchSeed(e, f) {
    boom(f, e);
    f.damageSeed(2);
    return true;
  },
};

export const GAZ: Record<GazKind, EnemyDef> = {
  pouffeur,
  brumeux: { ...pouffeur, name: "Brumeux", fiche: undefined, tint: 0x9ff2e4, speed: 40 },
  souffleur: placeholderBoss(pouffeur, "Le Souffleur", "mini", 0xe2f28a),
  bulleMere: placeholderBoss(pouffeur, "La Bulle-Mère", "champion", 0x7c9a33),
};
