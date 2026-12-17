import Phaser from "phaser";
import type { EnemyDef } from "../enemy";
import { placeholderBoss } from "./common";

// Huile, Port Rouillé: les Rouilleux, oozing machines. They go for the
// defences first and spit oil from a distance.

export type HuileKind = "rouilleux" | "pince" | "remorqueur" | "chaudiere";

const rouilleux: EnemyDef = {
  name: "Rouilleux",
  fiche: "Les Rouilleux : des machines qui suintent. Ils visent les défenses en priorité.",
  texture: "rouilleux",
  anim: "rouilleux-move",
  hp: 4,
  speed: 30,
  target: "defence",
  body: [16, 14, 8, 14],
  shadow: [20, 12],
  light: [0xff3e68, 40, 0.6],
  sap: 2,
  eclat: 0.3,
  contact: 0,
  // stops in range of its target and spits oil at it
  update(e, f, time) {
    const t = f.defences()[0] ?? f.lightSeed;
    const to = new Phaser.Math.Vector2(t.x - e.x, t.y + 20 - e.y);
    if (to.length() > 130) return false;
    e.setVelocity(0, 0);
    if (time > e.nextAction) {
      e.nextAction = time + 1700;
      f.shoot({ x: e.x + 10, y: e.y - 2, dir: to.normalize(), speed: 110 });
    }
    return true;
  },
};

export const HUILE: Record<HuileKind, EnemyDef> = {
  rouilleux,
  pince: {
    ...rouilleux,
    name: "Pince rouillée",
    fiche: undefined,
    tint: 0xb5b8cc,
    update: undefined,
  },
  remorqueur: placeholderBoss(rouilleux, "Le Remorqueur", "mini", 0xd8803e),
  chaudiere: placeholderBoss(rouilleux, "La Chaudière Folle", "champion", 0xff3e68),
};
