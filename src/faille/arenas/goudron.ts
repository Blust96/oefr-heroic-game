import Phaser from "phaser";
import { isWebGL, lit } from "../../fx/render";
import { addFog, addTarPool } from "../../fx/shaders";
import { DECOR, FX, PROP, TILE, TILE_SIZE as T } from "../../sprites";
import type { Arena, GroundZone, TerritoryDef } from "../types";
import { standardWave } from "../waves";
import { buildRoom } from "./room";

// Marais de Goudron (Pétrole). For now the Faille Noire's first room, after
// Enter the Gungeon's: tall brick faces under dark wall caps, pillars to hide
// behind, torches, tar pools, and a rift that breathes.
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

/** Where the Graine-Lumière stands (centre of the dais). */
const SEED_POS = { x: 13 * T, y: 10.2 * T };

interface Torch {
  light: Phaser.GameObjects.Light | null;
  glow: Phaser.GameObjects.PointLight | null;
  base: number;
  seed: number;
}

export function buildGoudronArena(scene: Phaser.Scene): Arena {
  const webgl = isWebGL(scene);
  const rnd = new Phaser.Math.RandomDataGenerator(["faille-noire-3d"]);
  const room = buildRoom(scene, {
    map: MAP,
    rnd,
    floorSheet: "tiles",
    floorFrames: [
      [TILE.floor, 30],
      [TILE.floorB, 30],
      [TILE.floorC, 24],
      [TILE.floorBig, 7],
      [TILE.floorCrack, 4],
      [TILE.floorLichen, 3],
      [TILE.floorTar, 2],
      [TILE.vent, 0.35],
      [TILE.floorDrain, 0.25],
    ],
    wallSheet: "walls",
  });
  const { solids, faceRuns } = room;
  const vents = [...room.cellsWith(TILE.vent), ...room.cellsWith(TILE.floorDrain)];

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
      room.addSolid(x, y - 4, 20, 10);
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
  const zones: GroundZone[] = [];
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
    zones.push({ kind: "tar", x, y, rx: w * 0.38, ry: h * 0.38, slow: 0.55 });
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
  const W = room.width;
  const H = room.height;
  const floor = room.floor;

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

  return {
    solids,
    width: W,
    height: H,
    floor,
    seedPos: SEED_POS,
    zones,
    isOpen: room.isOpen,
    update,
  };
}

export const GOUDRON: TerritoryDef = {
  ambient: 0x6c6290,
  anims: [
    ["sol-idle", "sol", [0], 2, -1],
    ["sol-run", "sol", [0, 1], 8, -1],
  ],
  buildArena: buildGoudronArena,
  waves: (w) =>
    standardWave(w, {
      base: "visqueux",
      second: "cracheur",
      mini: "grosseFlaque",
      champion: "grandGluant",
      previous: [],
    }),
};
