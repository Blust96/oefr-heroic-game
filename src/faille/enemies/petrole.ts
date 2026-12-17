import Phaser from "phaser";
import { lit } from "../../fx/render";
import type { Enemy, EnemyDef } from "../enemy";
import type { Faille } from "../types";
import { placeholderBoss } from "./common";

// Pétrole, Marais de Goudron: les Visqueux, living tar puddles. Many of them;
// they leave sticky trails and lob oily mud at Constantine.

export type PetroleKind = "visqueux" | "cracheur" | "grosseFlaque" | "grandGluant";

// Visqueux mud: throw range, and how long a direct hit leaves Constantine englué
const MUD_RANGE = 170;
const MUD_STUCK_MS = 1400;
const TRAIL_MS = 4400;
const PUDDLE_MS = 5900;

const visqueux: EnemyDef = {
  name: "Visqueux",
  fiche: "Les Visqueux : des flaques de goudron vivantes. Leurs traînées collent aux pieds.",
  texture: "visqueux",
  anim: "visqueux-move",
  hp: 3,
  speed: 34,
  target: "seed",
  body: [20, 10, 6, 18],
  shadow: [24, 11],
  sap: 1,
  setup(e, f) {
    e.vars.nextThrow = f.time.now + Phaser.Math.Between(1500, 3000);
    // The glob leaves the pseudopod on the release frame of the throw
    e.on(
      Phaser.Animations.Events.ANIMATION_UPDATE,
      (anim: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
        if (anim.key === "visqueux-throw" && frame.index === 3) releaseMud(f, e);
      },
    );
  },
  // Trails tar while it crawls; stops to lob mud at Constantine in range
  update(e, f, time) {
    if (time < (e.vars.throwingUntil ?? 0)) {
      e.setVelocity(0, 0);
      return true;
    }
    const p = f.player;
    const d = Phaser.Math.Distance.Between(e.x, e.y, p.x, p.y);
    if (time > (e.vars.nextThrow ?? 0) && d > 40 && d < MUD_RANGE && !e.frozen) {
      e.vars.nextThrow = time + Phaser.Math.Between(2600, 4200);
      e.vars.throwingUntil = time + 450; // 4 frames at 10 fps
      e.setFlipX(p.x < e.x);
      e.play("visqueux-throw").chain("visqueux-move");
      e.setVelocity(0, 0);
      return true;
    }
    if (time > e.nextAction) {
      e.nextAction = time + 380;
      dropTrail(f, e.x, e.y + 10);
    }
    return false;
  },
  onHit(e, f) {
    f.fx.drops.explode(3, e.x, e.y);
  },
  onPurify(e, f) {
    mudBurst(f, e.x, e.y);
  },
};

export const PETROLE: Record<PetroleKind, EnemyDef> = {
  visqueux,
  cracheur: { ...visqueux, name: "Cracheur de goudron", fiche: undefined, tint: 0xb090ff },
  grosseFlaque: placeholderBoss(visqueux, "La Grosse Flaque", "mini", 0x8f80ff),
  grandGluant: placeholderBoss(visqueux, "Le Grand Gluant", "champion", 0x5840ff),
};

// -----------------------------------------------------------------------------
// Tar and mud
// -----------------------------------------------------------------------------

/** A sticky tar streak that slows Constantine, then dries. */
export function dropTrail(f: Faille, x: number, y: number): void {
  const t = lit(f.scene.add.image(x, y, "tar-trail").setDepth(1).setAlpha(0.9));
  f.addZone({ kind: "tar", x, y, rx: 14, ry: 7, slow: 0.55, until: f.time.now + TRAIL_MS, obj: t });
  f.scene.tweens.add({ targets: t, alpha: 0, delay: TRAIL_MS - 900, duration: 900 });
}

function releaseMud(f: Faille, e: Enemy): void {
  if (!e.active) return;
  const side = e.flipX ? -1 : 1;
  const p = f.player;
  lobMud(
    f,
    e.x + side * 10,
    e.y - 3,
    p.x + Phaser.Math.Between(-8, 8),
    p.y + 10 + Phaser.Math.Between(-6, 6),
    28,
  );
}

/** A purified Visqueux bursts into mud globs that splatter all around. */
function mudBurst(f: Faille, x: number, y: number): void {
  const b = f.scene.physics.world.bounds;
  const base = Math.random() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = base + (i / 4) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.4, 0.4);
    const r = Phaser.Math.Between(26, 48);
    const tx = Phaser.Math.Clamp(x + Math.cos(a) * r, b.left + 8, b.right - 8);
    const ty = Phaser.Math.Clamp(y + 12 + Math.sin(a) * r * 0.7, b.top + 8, b.bottom - 4);
    lobMud(f, x, y - 2, tx, ty, 18);
  }
}

/** Lob a mud glob in an arc from a hand at (fromX, fromY) to the ground at (toX, toY). */
export function lobMud(
  f: Faille,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  height: number,
): void {
  const scene = f.scene;
  const groundY = fromY + 14;
  const glob = lit(scene.add.sprite(fromX, fromY, "mud-glob").play("mud-glob").setDepth(9_500));
  const shadow = scene.add.image(fromX, groundY, "blob-shadow").setScale(0.3, 0.2).setDepth(3);
  const dist = Phaser.Math.Distance.Between(fromX, groundY, toX, toY);
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 350 + dist * 2.2,
    onUpdate: (tween) => {
      const t = tween.getValue() ?? 0;
      const gx = Phaser.Math.Linear(fromX, toX, t);
      const gy = Phaser.Math.Linear(groundY, toY, t);
      const lift = Math.sin(Math.PI * t);
      glob.setPosition(gx, gy - Phaser.Math.Linear(14, 0, t) - lift * height);
      shadow.setPosition(gx, gy).setScale(0.3 * (1 - 0.4 * lift), 0.2 * (1 - 0.4 * lift));
    },
    onComplete: () => {
      glob.destroy();
      shadow.destroy();
      splatMud(f, toX, toY);
    },
  });
}

function splatMud(f: Faille, x: number, y: number): void {
  const scene = f.scene;
  const fx = scene.add
    .sprite(x, y - 4, "mud-splat")
    .setDepth(y + 4)
    .play("mud-splat");
  fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
  f.fx.drops.explode(3, x, y);

  const puddle = lit(
    scene.add
      .image(x, y, "mud-puddle")
      .setDepth(1)
      .setScale(0.4)
      .setFlipX(Math.random() < 0.5),
  );
  f.addZone({
    kind: "mud",
    x,
    y,
    rx: 14,
    ry: 6,
    slow: 0.45,
    until: f.time.now + PUDDLE_MS,
    obj: puddle,
  });
  scene.tweens.add({ targets: puddle, scale: 1, duration: 180, ease: "Back.easeOut" });
  scene.tweens.add({ targets: puddle, alpha: 0, delay: PUDDLE_MS - 900, duration: 900 });

  // A direct hit leaves Constantine englué for a moment
  const p = f.player;
  if (Phaser.Math.Distance.Between(x, y, p.x, p.y + 10) < 14) {
    f.slowPlayer(0.35, MUD_STUCK_MS);
    f.setStatus("englue", "Englué");
    p.setTint(0xc99a6b);
    f.time.delayedCall(MUD_STUCK_MS, () => {
      p.clearTint();
      f.setStatus("englue", null);
    });
  }
}
