import { lit } from "../../fx/render";
import type { EnemyDef } from "../enemy";
import type { Faille } from "../types";
import { placeholderBoss } from "./common";

// Charbon, Mines de Cendres: les Golems de Suie. Slow and very tough; they
// puff soot that blinds.

export type CharbonKind = "golem" | "escarbille" | "wagonnet" | "mineur";

function sootPuff(f: Faille, x: number, y: number): void {
  const s = lit(
    f.scene.add
      .sprite(x, y, "projectiles", 6)
      .setDepth(y + 60)
      .setScale(1.5)
      .play("soot"),
  );
  f.scene.tweens.add({
    targets: s,
    y: y - 14,
    alpha: 0,
    scale: 2.5,
    duration: 900,
    onComplete: () => s.destroy(),
  });
}

const golem: EnemyDef = {
  name: "Golem de Suie",
  fiche: "Les Golems de Suie : lents et très résistants. Leur fumée aveugle.",
  texture: "golem",
  anim: "golem-move",
  hp: 9,
  speed: 20,
  target: "seed",
  body: [22, 17, 9, 18],
  shadow: [26, 16],
  light: [0xff7a2a, 72, 1],
  sap: 3,
  eclat: 0.3,
  knock: 60,
  update(e, f, time) {
    if (time > e.nextAction) {
      e.nextAction = time + 1300;
      sootPuff(f, e.x + 8, e.y - 16);
    }
  },
};

export const CHARBON: Record<CharbonKind, EnemyDef> = {
  golem,
  escarbille: { ...golem, name: "Escarbille", fiche: undefined, tint: 0xffd34e, hp: 2, speed: 60 },
  wagonnet: placeholderBoss(golem, "Le Wagonnet Fou", "mini", 0xff7a2a),
  mineur: placeholderBoss(golem, "Le Mineur de Cendres", "champion", 0xffd34e),
};
