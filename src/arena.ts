import Phaser from "phaser";
import { addCap, addContactShadows } from "./autotile";
import { isWebGL, lit } from "./fx/render";
import { addFog, addTarPool } from "./fx/shaders";
import { DECOR, FX, PROP, TILE, TILE_SIZE as T, WALL } from "./sprites";

// La Faille Noire in 3/4 view, after Enter the Gungeon's rooms: tall brick faces
// under dark wall caps, pillars to hide behind, torches, and a rift that breathes.
//
//   # wall mass (cap)   f face, 2 tiles tall   s face, 1 tile (pillars)   . floor
const MAP = [
  "##########################",
  "#ffffffffffffffffffffffff#",
  "#ffffffffffffffffffffffff#",
  "#........................#",
  "#........................#",
  "#....##............##....#",
  "#....##............##....#",
  "#....ss............ss....#",
  "#........................#",
  "#........................#",
  "#........................#",
  "#........................#",
  "#....##............##....#",
  "#....##............##....#",
  "#....ss............ss....#",
  "#........................#",
  "#........................#",
  "##########################",
];

const COLS = MAP[0]!.length;
const ROWS = MAP.length;
/** Where the Graine-Lumière stands (centre of the dais). */
export const SEED_POS = { x: 13 * T, y: 10.2 * T };

export interface SlowZone {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

interface Torch {
  light: Phaser.GameObjects.Light | null;
  glow: Phaser.GameObjects.PointLight | null;
  base: number;
  seed: number;
}

export interface Arena {
  solids: Phaser.Physics.Arcade.StaticGroup;
  width: number;
  height: number;
  /** Walkable interior (feet positions). */
  floor: Phaser.Geom.Rectangle;
  /** Ellipses of tar that slow Constantine down. */
  slowZones: SlowZone[];
  /** True when (x, y) is open floor, away from walls and props. */
  isOpen(x: number, y: number): boolean;
  update(time: number): void;
}

const cell = (c: number, r: number): string => MAP[r]?.[c] ?? "#";
const isWall = (c: number, r: number): boolean => cell(c, r) === "#";
const isFace = (c: number, r: number): boolean => cell(c, r) === "f" || cell(c, r) === "s";
const isSolid = (c: number, r: number): boolean => cell(c, r) !== ".";

/** Y of the foot of the wall block that contains (c, r): its draw depth. */
function blockBottom(c: number, r: number): number {
  let row = r;
  while (row < ROWS && isSolid(c, row)) row++;
  return row * T;
}

export function buildArena(scene: Phaser.Scene): Arena {
  const webgl = isWebGL(scene);
  const rnd = new Phaser.Math.RandomDataGenerator(["faille-noire-3d"]);
  const solids = scene.physics.add.staticGroup();
  const blocked: Phaser.Geom.Rectangle[] = [];

  // --- Floor ---------------------------------------------------------------
  const floorFrames: [number, number][] = [
    [TILE.floor, 30],
    [TILE.floorB, 30],
    [TILE.floorC, 24],
    [TILE.floorBig, 7],
    [TILE.floorCrack, 4],
    [TILE.floorLichen, 3],
    [TILE.floorTar, 2],
    [TILE.vent, 0.35],
    [TILE.floorDrain, 0.25],
  ];
  const totalW = floorFrames.reduce((s, [, w]) => s + w, 0);
  const vents: [number, number][] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (cell(c, r) !== ".") continue;
      let roll = rnd.frac() * totalW;
      let frame: number = TILE.floor;
      for (const [f, w] of floorFrames) {
        if ((roll -= w) < 0) {
          frame = f;
          break;
        }
      }
      if (frame === TILE.vent || frame === TILE.floorDrain) vents.push([c * T + 16, r * T + 16]);
      lit(
        scene.add
          .image(c * T, r * T, "tiles", frame)
          .setOrigin(0)
          .setDepth(0),
      );
    }
  }

  // --- Walls: caps, faces, inner-corner nubs, contact shadows --------------
  const faceRuns: { c: number; r: number; v: number; level: number }[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = cell(c, r);
      const depth = blockBottom(c, r) + 2;
      if (ch === "#") {
        addCap(scene, "walls", WALL.cap, WALL.nub, c, r, isWall, depth);
      } else if (isFace(c, r)) {
        const roll = rnd.frac();
        let frame: number;
        if (ch === "s") {
          frame = WALL.faceSingle + (roll < 0.15 ? 2 : roll < 0.27 ? 3 : rnd.between(0, 1));
        } else {
          const level = isWall(c, r - 1) ? 0 : 1;
          const v = roll < 0.08 ? 3 : roll < 0.15 ? 4 : roll < 0.24 ? 5 : rnd.between(0, 2);
          frame = (level ? WALL.faceBottom : WALL.faceTop) + v;
          faceRuns.push({ c, r, v, level });
        }
        lit(
          scene.add
            .image(c * T, r * T, "walls", frame)
            .setOrigin(0)
            .setDepth(depth),
        );
      }
      // floor darkens at the foot of walls (light can't reach under the overhang)
      if (ch === ".")
        addContactShadows(scene, c, r, {
          north: isFace(c, r - 1) ? 0.8 : 0,
          west: isSolid(c - 1, r) ? 0.45 : 0,
          east: isSolid(c + 1, r) ? 0.45 : 0,
        });
    }
  }

  // Collision: one zone per horizontal run of solid cells. Caps facing the
  // floor give 14 px so actors can tuck their feet behind the wall top.
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (!isSolid(c, r)) {
        c++;
        continue;
      }
      const tuck = isWall(c, r) && cell(c, r - 1) === "." ? 14 : 0;
      let end = c;
      while (
        end + 1 < COLS &&
        isSolid(end + 1, r) &&
        (isWall(end + 1, r) && cell(end + 1, r - 1) === "." ? 14 : 0) === tuck
      )
        end++;
      const x = c * T;
      const y = r * T + tuck;
      const w = (end - c + 1) * T;
      const h = T - tuck;
      solids.add(scene.add.zone(x + w / 2, y + h / 2, w, h));
      blocked.push(new Phaser.Geom.Rectangle(x, y, w, h));
      c = end + 1;
    }
  }

  // --- Decor on the north wall ----------------------------------------------
  const torches: Torch[] = [];
  const addTorch = (x: number, y: number, depth: number, radius: number) => {
    lit(scene.add.image(x, y, "decor", DECOR.sconce).setDepth(depth));
    scene.add
      .sprite(x, y - 13, "flame")
      .setDepth(depth + 1)
      .play({ key: "flame", startFrame: rnd.between(0, 5) });
    const torch: Torch = { light: null, glow: null, base: 1.7, seed: rnd.frac() * 100 };
    if (webgl) {
      torch.light = scene.lights.addLight(x, y + 26, radius, 0xff9440, torch.base, radius * 0.35);
      torch.glow = scene.add.pointlight(x, y - 12, 0xff8a30, 18, 0.3, 0.1).setDepth(depth + 1);
    }
    torches.push(torch);
    // embers drifting up from the flame
    scene.add
      .particles(x, y - 16, "fx", {
        frame: FX.ember,
        frequency: 260,
        lifespan: { min: 600, max: 1200 },
        speedY: { min: -38, max: -18 },
        speedX: { min: -8, max: 8 },
        scale: { start: 1, end: 0.2 },
        alpha: { start: 1, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(depth + 2);
  };

  const northDepth = 3 * T + 2;
  for (const c of [3, 8, 17, 22]) addTorch(c * T + 16, 1 * T + 26, northDepth + 1, 190);
  // torches on the pillar faces
  for (const [c, r] of [
    [6, 7],
    [20, 7],
    [6, 14],
    [20, 14],
  ] as const)
    addTorch(c * T, r * T + 18, (r + 1) * T + 3, 130);

  for (const x of [5.5 * T, 20.5 * T])
    lit(
      scene.add
        .sprite(x, T + 3, "banner")
        .setOrigin(0.5, 0)
        .setDepth(northDepth + 1)
        .play({ key: "banner-sway", startFrame: x > 300 ? 1 : 0 }),
    );
  for (const x of [11 * T + 16, 14 * T + 16]) {
    lit(scene.add.image(x, 1.5 * T, "decor", DECOR.pipe).setDepth(northDepth + 1));
    lit(
      scene.add
        .image(x, 2.5 * T, "decor", DECOR.pipe)
        .setDepth(northDepth + 1)
        .setFlipY(true),
    );
  }
  for (const x of [10 * T + 16, 15 * T + 16])
    lit(scene.add.image(x, 1.5 * T - 2, "decor", DECOR.chain).setDepth(northDepth + 1));
  const grates = [1.5 * T, 24.5 * T];
  for (const x of grates)
    lit(scene.add.image(x, 2.2 * T, "decor", DECOR.grate).setDepth(northDepth + 1));
  lit(
    scene.add
      .image(T, 3 * T, "decor", DECOR.cobweb)
      .setOrigin(0)
      .setDepth(northDepth + 1),
  );
  lit(
    scene.add
      .image(25 * T, 3 * T, "decor", DECOR.cobweb)
      .setOrigin(1, 0)
      .setFlipX(true)
      .setDepth(northDepth + 1),
  );

  // --- Dais of the Graine-Lumière --------------------------------------------
  lit(
    scene.add
      .image(SEED_POS.x, SEED_POS.y + 2, "dais")
      .setOrigin(0.5, 0.62)
      .setDepth(2),
  );

  // --- Floor props ------------------------------------------------------------
  const props: [sheet: string, frame: number, c: number, r: number, solid: boolean][] = [
    ["decor", DECOR.drum, 1.7, 4.4, true],
    ["decor", DECOR.crate, 2.75, 4.3, true],
    ["props", PROP.barrel, 1.6, 5.5, true],
    ["props", PROP.drill, 24.3, 4.4, true],
    ["decor", DECOR.crate, 23.25, 4.3, true],
    ["decor", DECOR.ammoniteRock, 24.35, 5.6, true],
    ["props", PROP.coal, 1.8, 16.75, true],
    ["decor", DECOR.drum, 2.9, 16.75, true],
    ["decor", DECOR.crystals, 1.6, 15.6, true],
    ["decor", DECOR.crate, 24.2, 16.75, true],
    ["props", PROP.barrel, 23.15, 16.8, true],
    ["decor", DECOR.crystals, 24.4, 15.6, true],
    ["decor", DECOR.mushroomsTeal, 1.5, 10.7, false],
    ["decor", DECOR.mushroomsPink, 24.5, 8.5, false],
    ["decor", DECOR.mushroomsTeal, 11.4, 16.8, false],
    ["decor", DECOR.mushroomsPink, 7.4, 3.8, false],
    ["decor", DECOR.mushroomsTeal, 18.6, 3.75, false],
    ["decor", DECOR.mushroomsPink, 9.5, 8.6, false],
    ["decor", DECOR.candles, 10.9, 10.6, false],
    ["decor", DECOR.candles, 15.1, 10.6, false],
    ["decor", DECOR.fishBones, 8.6, 12.7, false],
    ["decor", DECOR.fishBones, 17.6, 6.2, false],
    ["decor", DECOR.rubble, 3.5, 8.6, false],
    ["decor", DECOR.rubble, 22.5, 12.6, false],
    ["decor", DECOR.rubble, 9.6, 4.3, false],
    ["decor", DECOR.brokenPipe, 16.6, 16.6, false],
  ];
  const shadowDepth = 3;
  for (const [sheet, frame, c, r, solid] of props) {
    const x = c * T;
    const y = r * T;
    const flat = frame === DECOR.fishBones || frame === DECOR.rubble;
    const p = lit(
      scene.add
        .image(x, y, sheet, frame)
        .setOrigin(0.5, 0.85)
        .setDepth(flat ? 2 : y)
        .setFlipX(rnd.frac() < 0.4),
    );
    if (!flat)
      scene.add
        .image(x, y - 1, "blob-shadow")
        .setScale(solid ? 0.8 : 0.55, 0.6)
        .setDepth(shadowDepth);
    if (solid) {
      solids.add(scene.add.zone(x, y - 4, 20, 10));
      blocked.push(new Phaser.Geom.Rectangle(x - 10, y - 9, 20, 10));
    }
    const glowing =
      frame === DECOR.mushroomsTeal ||
      frame === DECOR.mushroomsPink ||
      frame === DECOR.crystals ||
      frame === DECOR.candles;
    if (glowing && webgl && sheet === "decor") {
      const color =
        frame === DECOR.mushroomsTeal
          ? 0x3de0c8
          : frame === DECOR.mushroomsPink
            ? 0xf050f8
            : frame === DECOR.crystals
              ? 0x7a6cff
              : 0xffc060;
      const g = scene.add.pointlight(x, p.y - 10, color, 13, 0.16, 0.14).setDepth(p.depth + 1);
      scene.tweens.add({
        targets: g,
        intensity: frame === DECOR.candles ? 0.22 : 0.07,
        duration: frame === DECOR.candles ? 180 + rnd.between(0, 120) : 1400 + rnd.between(0, 900),
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  // --- Tar pools (shader) -------------------------------------------------
  const slowZones: SlowZone[] = [];
  const pools: [number, number, number, number][] = [
    [7.8 * T, 10.3 * T, 92, 44],
    [18.8 * T, 10.9 * T, 78, 38],
    [9.4 * T, 15.6 * T, 66, 30],
  ];
  pools.forEach(([x, y, w, h], i) => {
    if (webgl) addTarPool(scene, x, y, w, h, i * 7.3 + 1.7).setDepth(1.5);
    else
      lit(
        scene.add
          .image(x, y, "decor", DECOR.tarPuddle)
          .setScale(w / 26, h / 12)
          .setDepth(1.5),
      );
    slowZones.push({ x, y, rx: w * 0.38, ry: h * 0.38 });
    // oily bubbles popping on the surface
    scene.add
      .particles(x, y, "fx", {
        frame: FX.bubble,
        emitZone: {
          type: "random",
          source: new Phaser.Geom.Ellipse(0, 0, w * 0.6, h * 0.55),
        } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
        frequency: 420,
        lifespan: 700,
        scale: { start: 0.4, end: 1.1 },
        alpha: { start: 0.9, end: 0 },
      })
      .setDepth(2);
  });

  // --- Ambient life -----------------------------------------------------------
  const W = COLS * T;
  const H = ROWS * T;
  const floor = new Phaser.Geom.Rectangle(T, 3 * T, W - 2 * T, H - 4 * T);

  // dust motes hanging in the air, catching the light near torches
  const dust = scene.add
    .particles(0, 0, "fx", {
      frame: FX.dust,
      emitZone: {
        type: "random",
        source: floor,
      } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
      frequency: 90,
      lifespan: { min: 4000, max: 8000 },
      speedX: { min: -6, max: 6 },
      speedY: { min: -8, max: 2 },
      scale: { min: 0.5, max: 1 },
      alpha: { values: [0, 0.8, 0.6, 0], interpolation: "linear" },
      tint: [0xc8c0ff, 0xffe0b0, 0xa0fff0],
      advance: 6000,
    })
    .setDepth(8_000);
  lit(dust);

  // green gas breathing out of floor vents and wall grates
  const gasPoints: [number, number][] = [
    ...vents,
    ...grates.map((x): [number, number] => [x, 2.4 * T]),
  ];
  for (const [x, y] of gasPoints)
    scene.add
      .particles(x, y, "fx", {
        frame: FX.gas,
        frequency: 380,
        lifespan: 1600,
        speedY: { min: -14, max: -6 },
        speedX: { min: -5, max: 5 },
        scale: { start: 0.4, end: 1.5 },
        alpha: { start: 0.35, end: 0 },
      })
      .setDepth(y + 40);

  // tar drips from the pipes, rippling on the floor
  const ripples = scene.add
    .particles(0, 0, "fx", {
      frame: FX.ripple,
      emitting: false,
      lifespan: 500,
      scaleX: { start: 0.3, end: 1.2 },
      scaleY: { start: 0.15, end: 0.6 },
      alpha: { start: 0.6, end: 0 },
    })
    .setDepth(2);
  for (const x of [11 * T + 16, 14 * T + 16])
    scene.add
      .particles(x, 3 * T - 4, "fx", {
        frame: FX.drop,
        frequency: 900 + rnd.between(0, 600),
        lifespan: 160,
        gravityY: 600,
        deathCallback: (p: Phaser.GameObjects.Particles.Particle) => ripples.explode(1, x, p.y + 4),
      })
      .setDepth(3 * T + 6);

  // the rift's mist
  if (webgl) addFog(scene, 0, 0, W, H, 0.32).setDepth(8_800);

  // --- Lights ---------------------------------------------------------------
  if (webgl) {
    // a cold glow leaking from the cracks in the faces
    for (const f of faceRuns) {
      if (f.v !== 3) continue;
      const g = scene.add
        .pointlight(f.c * T + 16, f.r * T + 14, 0x5840ff, 16, 0.2, 0.12)
        .setDepth(northDepth + 2);
      scene.tweens.add({
        targets: g,
        intensity: 0.08,
        duration: 1800 + rnd.between(0, 1200),
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  const isOpen = (x: number, y: number): boolean => {
    const c = Math.floor(x / T);
    const r = Math.floor(y / T);
    if (cell(c, r) !== ".") return false;
    return !blocked.some((b) => b.contains(x, y) || Phaser.Geom.Rectangle.Contains(b, x, y - 8));
  };

  const update = (time: number): void => {
    for (const t of torches) {
      const n =
        Math.sin(time * 0.011 + t.seed) * 0.5 +
        Math.sin(time * 0.027 + t.seed * 2.3) * 0.3 +
        Math.sin(time * 0.071 + t.seed * 5.1) * 0.2;
      t.light?.setIntensity(t.base * (0.9 + n * 0.12));
      if (t.glow) t.glow.intensity = 0.28 + n * 0.06;
    }
  };

  return { solids, width: W, height: H, floor, slowZones, isOpen, update };
}
