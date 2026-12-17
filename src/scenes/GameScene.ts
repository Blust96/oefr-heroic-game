import Phaser from "phaser";
import { buildArena, SEED_POS, type Arena } from "../arena";
import { addCameraFx, isWebGL, lit } from "../fx/render";
import type { GradeFilter } from "../fx/shaders";
import { Shadows } from "../fx/shadows";
import { createMoveKeys, facing, readMove, type Dir, type MoveKeys } from "../input";
import { FX, type PickupKind } from "../sprites";
import { UI_FONT } from "../ui";
import type { HudScene, HudState } from "./HudScene";
import type { TouchBinding, TouchScene } from "./TouchScene";

// La Faille Noire: Constantine defends the Graine-Lumière against waves of fossil armies.

type EnemyKind = "visqueux" | "pouffeur" | "golem" | "rouilleux" | "mazoutor";

interface EnemyDef {
  hp: number;
  speed: number;
  target: "seed" | "player";
  body: [w: number, h: number, ox: number, oy: number];
  sap: number;
  /** Blob shadow width and the offset from the sprite centre to its feet. */
  shadow: [w: number, oy: number];
  /** Light carried by the enemy: colour, radius, intensity. */
  light?: [color: number, radius: number, intensity: number];
}

const ENEMIES: Record<EnemyKind, EnemyDef> = {
  // Pétrole: many, leave sticky trails
  visqueux: { hp: 3, speed: 34, target: "seed", body: [20, 10, 6, 18], sap: 1, shadow: [24, 11] },
  // Gaz: fast, explode on contact
  pouffeur: {
    hp: 1,
    speed: 80,
    target: "player",
    body: [16, 14, 8, 10],
    sap: 1,
    shadow: [16, 14],
    light: [0xb7d45a, 56, 0.7],
  },
  // Charbon: slow and tough, puff blinding soot
  golem: {
    hp: 9,
    speed: 20,
    target: "seed",
    body: [22, 17, 9, 18],
    sap: 3,
    shadow: [26, 16],
    light: [0xff7a2a, 72, 1],
  },
  // Fioul: target the defences first, spit oil
  rouilleux: {
    hp: 4,
    speed: 30,
    target: "seed",
    body: [16, 14, 8, 14],
    sap: 2,
    shadow: [20, 12],
    light: [0xff3e68, 40, 0.6],
  },
  // Mazoutor, le Troll du Pétrole
  mazoutor: { hp: 60, speed: 12, target: "seed", body: [40, 24, 12, 34], sap: 8, shadow: [52, 28] },
};

class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  nextAction = 0;
  nextBite = 0;
  nextThrow = 0;
  throwingUntil = 0;
  bumpedAt = -1;
  detourUntil = 0;
  detour = new Phaser.Math.Vector2();
  knockUntil = 0;
  knock = new Phaser.Math.Vector2();
  light: Phaser.GameObjects.Light | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly kind: EnemyKind,
  ) {
    super(scene, x, y, kind);
    this.hp = ENEMIES[kind].hp;
    scene.add.existing(this);
    scene.physics.add.existing(this);
  }

  setup(): this {
    const [w, h, ox, oy] = ENEMIES[this.kind].body;
    this.body!.setSize(w, h, false);
    (this.body as Phaser.Physics.Arcade.Body).setOffset(ox, oy);
    this.setCollideWorldBounds(true);
    this.play(`${this.kind}-move`);
    return this;
  }
}

/** A short burst of light (muzzle flash, impacts, purification). */
interface Flash {
  light: Phaser.GameObjects.Light;
  tween?: Phaser.Tweens.Tween;
}

const SEED_MAX = 20;
const PLAYER_MAX = 6;
const PLAYER_SPEED = 110;
// The aim stick only gives a direction: aim this far out, so the camera leans as with a mouse
const TOUCH_AIM_REACH = 160;
// Visqueux mud: throw range, and how long a direct hit leaves Constantine englué
const MUD_RANGE = 170;
const MUD_STUCK_MS = 1400;
const MAX_FLOWERS = 70;
const MAX_HUSKS = 40;

export class GameScene extends Phaser.Scene {
  private arena!: Arena;
  private player!: Phaser.Physics.Arcade.Sprite;
  private lightSeed!: Phaser.Physics.Arcade.Sprite;
  private seeds!: Phaser.Physics.Arcade.Group;
  private oilShots!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private trails: Phaser.GameObjects.Image[] = [];
  private mudPuddles: Phaser.GameObjects.Image[] = [];
  private flowers: Phaser.GameObjects.Image[] = [];
  private husks: Phaser.GameObjects.Image[] = [];
  private glows = new Map<Phaser.GameObjects.GameObject, Phaser.GameObjects.PointLight>();
  private shadows!: Shadows;
  private mudUntil = 0;
  private muddy = false;
  private keys!: MoveKeys;
  private hud!: HudScene;
  private touch!: TouchScene;
  private overAt = 0;
  private camTarget = new Phaser.Math.Vector2();
  private aimPoint = new Phaser.Math.Vector2();

  // Lighting and post-processing (WebGL only)
  private webgl = false;
  private seedLight: Phaser.GameObjects.Light | null = null;
  private seedGlow: Phaser.GameObjects.PointLight | null = null;
  private playerLight: Phaser.GameObjects.Light | null = null;
  private flashes: Flash[] = [];
  private grade: GradeFilter | null = null;
  private gameOverGrade: Phaser.Filters.ColorMatrix | null = null;

  // Particles
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private leaves!: Phaser.GameObjects.Particles.ParticleEmitter;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private puffs!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;

  private dir: Dir = "down";
  private flip = false;
  private nextShot = 0;
  private shootingUntil = 0;
  private hurtUntil = 0;
  private rayonUntil = 0;
  private briseUntil = 0;
  private nextStep = 0;
  private wave = 0;
  private spawnQueue: EnemyKind[] = [];
  private nextSpawn = 0;
  private betweenWaves = false;
  private over = false;
  private hp = PLAYER_MAX;
  private seedHp = SEED_MAX;
  private loot: Record<PickupKind, number> = { seve: 0, eclat: 0, rosee: 0, rayon: 0, brise: 0 };

  constructor() {
    super("Game");
  }

  create(): void {
    this.resetState();
    this.webgl = isWebGL(this);
    if (this.webgl) this.lights.enable().setAmbientColor(0x6c6290);

    this.arena = buildArena(this);
    this.shadows = new Shadows(this);
    const { x: cx, y: cy } = SEED_POS;

    this.lightSeed = this.physics.add
      .staticSprite(cx, cy - 18, "light-seed")
      .play("light-seed-pulse");
    (this.lightSeed.body as Phaser.Physics.Arcade.StaticBody).setSize(22, 14).setOffset(5, 32);
    this.lightSeed.setDepth(this.lightSeed.y + 18);

    this.player = this.physics.add.sprite(cx, cy + 70, "constantine").play("idle-down");
    this.player.body!.setSize(14, 10, false);
    (this.player.body as Phaser.Physics.Arcade.Body).setOffset(9, 20);
    this.player.setCollideWorldBounds(true);
    this.shadows.add(this.player, 18, 13);

    this.seeds = this.physics.add.group({
      defaultKey: "projectiles",
      maxSize: 40,
      allowGravity: false,
    });
    this.oilShots = this.physics.add.group({
      defaultKey: "projectiles",
      maxSize: 40,
      allowGravity: false,
    });
    this.enemies = this.physics.add.group();
    this.pickups = this.physics.add.group();

    const solids = this.arena.solids;
    this.physics.add.collider(this.player, solids);
    this.physics.add.collider(this.player, this.lightSeed);
    this.physics.add.collider(this.enemies, solids, (e) => {
      (e as Enemy).bumpedAt = this.time.now;
    });
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.overlap(this.seeds, solids, (s) =>
      this.impact(s as Phaser.Physics.Arcade.Sprite),
    );
    this.physics.add.overlap(this.oilShots, solids, (o) =>
      this.popShot(o as Phaser.Physics.Arcade.Sprite),
    );
    this.physics.add.overlap(this.seeds, this.enemies, (s, e) =>
      this.onSeedHit(s as Phaser.Physics.Arcade.Sprite, e as Enemy),
    );
    this.physics.add.overlap(this.player, this.enemies, (_p, e) =>
      this.onEnemyTouchPlayer(e as Enemy),
    );
    this.physics.add.overlap(this.lightSeed, this.enemies, (_s, e) =>
      this.onEnemyTouchSeed(e as Enemy),
    );
    this.physics.add.overlap(this.player, this.pickups, (_p, k) =>
      this.collect(k as Phaser.Physics.Arcade.Sprite),
    );
    this.physics.add.overlap(this.player, this.oilShots, (_p, o) => {
      this.popShot(o as Phaser.Physics.Arcade.Sprite);
      this.hurtPlayer(1);
    });
    this.physics.add.overlap(this.lightSeed, this.oilShots, (_s, o) => {
      this.popShot(o as Phaser.Physics.Arcade.Sprite);
      this.damageSeed(1);
    });
    const f = this.arena.floor;
    this.physics.world.setBounds(f.x, f.y - 14, f.width, f.height + 14);

    this.createParticles();
    this.createLighting();
    this.createCamera();

    this.keys = createMoveKeys(this);
    const kb = this.input.keyboard!;
    kb.on(Phaser.Input.Keyboard.Events.KEY_DOWN + "TAB", () => this.scene.start("Sanctuary"));
    kb.on(Phaser.Input.Keyboard.Events.KEY_DOWN + "R", () => this.over && this.scene.restart());
    kb.addCapture("TAB");
    this.input.mouse?.disableContextMenu();

    this.scene.launch("Hud");
    this.hud = this.scene.get("Hud") as HudScene;
    this.hud.bind(() => this.hudState());
    this.touch = this.scene.get("Touch") as TouchScene;
    this.scene.bringToTop("Touch");
    const touchBinding: TouchBinding = {
      swapLabel: "Sanctuaire",
      aim: true,
      onSwap: () => this.scene.start("Sanctuary"),
      // a short grace period, so the thumb still on the sticks doesn't restart at once
      onTap: () => this.over && this.time.now > this.overAt + 800 && this.scene.restart(),
    };
    this.touch.bind(touchBinding);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.touch.unbind(touchBinding);
      this.scene.stop("Hud");
      this.glows.clear();
    });

    this.cameras.main.fadeIn(600, 16, 0, 48);
    this.time.delayedCall(700, () => this.startWave());
  }

  private resetState(): void {
    this.trails = [];
    this.mudPuddles = [];
    this.flowers = [];
    this.husks = [];
    this.flashes = [];
    this.glows = new Map();
    this.mudUntil = 0;
    this.muddy = false;
    this.dir = "down";
    this.flip = false;
    this.nextShot = this.shootingUntil = this.hurtUntil = this.rayonUntil = this.briseUntil = 0;
    this.nextStep = 0;
    this.wave = 0;
    this.spawnQueue = [];
    this.nextSpawn = 0;
    this.betweenWaves = false;
    this.over = false;
    this.overAt = 0;
    this.hp = PLAYER_MAX;
    this.seedHp = SEED_MAX;
    this.loot = { seve: 0, eclat: 0, rosee: 0, rayon: 0, brise: 0 };
  }

  // ---------------------------------------------------------------------------
  // Presentation: particles, lights, camera
  // ---------------------------------------------------------------------------

  private createParticles(): void {
    this.sparks = this.add
      .particles(0, 0, "fx", {
        frame: [FX.spark, FX.dot],
        emitting: false,
        lifespan: { min: 180, max: 380 },
        speed: { min: 40, max: 140 },
        scale: { start: 0.6, end: 0 },
        color: [0xffffff, 0xa6f57e, 0x4fd16b],
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(9_400);
    this.leaves = this.add
      .particles(0, 0, "fx", {
        frame: [FX.leaf, FX.petal, FX.twinkle],
        emitting: false,
        lifespan: { min: 700, max: 1300 },
        speed: { min: 30, max: 110 },
        angle: { min: 200, max: 340 },
        gravityY: 120,
        rotate: { min: 0, max: 360 },
        scale: { start: 1, end: 0.3 },
        alpha: { start: 1, end: 0 },
      })
      .setDepth(9_400);
    this.dust = this.add
      .particles(0, 0, "fx", {
        frame: FX.smoke,
        emitting: false,
        lifespan: 450,
        speedX: { min: -14, max: 14 },
        speedY: { min: -10, max: -2 },
        scale: { start: 0.25, end: 0.7 },
        alpha: { start: 0.35, end: 0 },
        tint: 0xa49fc8,
      })
      .setDepth(4);
    this.puffs = this.add
      .particles(0, 0, "fx", {
        frame: [FX.smoke, FX.gas],
        emitting: false,
        lifespan: { min: 500, max: 900 },
        speed: { min: 20, max: 70 },
        scale: { start: 0.6, end: 1.6 },
        alpha: { start: 0.6, end: 0 },
      })
      .setDepth(9_300);
    this.drops = this.add
      .particles(0, 0, "fx", {
        frame: [FX.drop, FX.bubble],
        emitting: false,
        lifespan: { min: 300, max: 600 },
        speed: { min: 30, max: 90 },
        angle: { min: 200, max: 340 },
        gravityY: 300,
        scale: { start: 1, end: 0.5 },
      })
      .setDepth(9_300);
    // golden pollen orbiting the Graine-Lumière
    this.add
      .particles(SEED_POS.x, SEED_POS.y - 26, "fx", {
        frame: [FX.dot, FX.twinkle],
        emitZone: {
          type: "random",
          source: new Phaser.Geom.Ellipse(0, 10, 56, 30),
        } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
        frequency: 140,
        lifespan: { min: 1200, max: 2200 },
        speedY: { min: -22, max: -8 },
        scale: { start: 0.35, end: 0 },
        color: [0xfff4b0, 0xffd23f, 0xe89a1c],
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(SEED_POS.y + 10);
  }

  private createLighting(): void {
    lit(this.player);
    lit(this.lightSeed);
    if (!this.webgl) return;
    const { x, y } = SEED_POS;
    this.seedLight = this.lights.addLight(x, y - 10, 300, 0xffd27a, 1.3, 90);
    this.seedGlow = this.add
      .pointlight(x, y - 38, 0xffd23f, 22, 0.25, 0.1)
      .setDepth(this.lightSeed.depth + 1);
    this.tweens.add({
      targets: this.seedLight,
      intensity: 1.6,
      radius: 320,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: this.seedGlow,
      intensity: 0.35,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.playerLight = this.lights.addLight(0, 0, 110, 0xff9bea, 0.55, 30);
    for (let i = 0; i < 5; i++) {
      const light = this.lights.addLight(0, 0, 80, 0xffffff, 0, 24);
      light.setVisible(false);
      this.flashes.push({ light });
    }
  }

  private createCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.arena.width, this.arena.height);
    this.camTarget.set(this.player.x, this.player.y);
    cam.startFollow(this.camTarget, true, 0.12, 0.12);
    this.grade = addCameraFx(cam, {
      bloom: { threshold: 0.78, blendAmount: 0.4 },
      vignette: { radius: 0.95, strength: 0.35 },
    });
    if (!this.webgl) return;
    // turned on at game over: the world loses its colour
    this.gameOverGrade = cam.filters.external.addColorMatrix();
    this.gameOverGrade.colorMatrix.saturate(-0.65).brightness(0.8, true);
    this.gameOverGrade.setActive(false);
  }

  /** Light flash from the pool: colour, radius, peak intensity, fade time. */
  private flash(
    x: number,
    y: number,
    color: number,
    radius: number,
    intensity: number,
    ms: number,
  ) {
    if (!this.flashes.length) return;
    const f = this.flashes.shift()!;
    this.flashes.push(f);
    f.tween?.stop();
    f.light.setPosition(x, y).setColor(color).setRadius(radius).setIntensity(intensity);
    f.light.setVisible(true);
    f.tween = this.tweens.add({
      targets: f.light,
      intensity: 0,
      duration: ms,
      ease: "Quad.easeOut",
      onComplete: () => f.light.setVisible(false),
    });
  }

  /** Tint the whole screen for a moment (grade filter). */
  private screenFlash(color: [number, number, number], amount: number, ms: number): void {
    const g = this.grade;
    if (!g) return;
    this.tweens.killTweensOf(g);
    g.flashColor = color;
    g.flash = amount;
    this.tweens.add({ targets: g, flash: 0, duration: ms, ease: "Quad.easeOut" });
  }

  /** A soft additive glow that follows a projectile or pickup. */
  private glowFor(
    obj: Phaser.GameObjects.Sprite,
    color: number,
    radius: number,
    intensity: number,
  ): Phaser.GameObjects.PointLight | null {
    if (!this.webgl) return null;
    let g = this.glows.get(obj);
    if (!g) {
      g = this.add.pointlight(obj.x, obj.y, color, radius, intensity, 0.08);
      this.glows.set(obj, g);
      obj.once(Phaser.GameObjects.Events.DESTROY, () => {
        g!.destroy();
        this.glows.delete(obj);
      });
    }
    g.color.setFromRGB(Phaser.Display.Color.IntegerToRGB(color));
    g.radius = radius;
    g.intensity = intensity;
    return g;
  }

  // ---------------------------------------------------------------------------
  // Waves
  // ---------------------------------------------------------------------------

  private startWave(): void {
    this.wave++;
    this.betweenWaves = false;
    const pool: EnemyKind[] = ["visqueux", "pouffeur", "golem", "rouilleux"].slice(
      0,
      Math.min(4, this.wave),
    ) as EnemyKind[];
    const count = 4 + this.wave * 2;
    this.spawnQueue = Array.from({ length: count }, (_, i) => pool[i % pool.length]!);
    Phaser.Utils.Array.Shuffle(this.spawnQueue);
    if (this.wave % 5 === 0) this.spawnQueue.push("mazoutor");
    this.hud.showBanner(
      this.wave % 5 === 0
        ? `Vague ${this.wave}\nMazoutor, le Troll du Pétrole !`
        : `Vague ${this.wave}`,
    );
  }

  /** Open floor near the arena edges, away from Constantine. */
  private spawnPoint(): Phaser.Math.Vector2 {
    const f = this.arena.floor;
    const p = new Phaser.Math.Vector2();
    for (let i = 0; i < 40; i++) {
      const side = Phaser.Math.Between(0, 3);
      p.x =
        side === 0
          ? f.left + 20
          : side === 1
            ? f.right - 20
            : Phaser.Math.Between(f.left + 24, f.right - 24);
      p.y =
        side === 2
          ? f.top + 24
          : side === 3
            ? f.bottom - 20
            : Phaser.Math.Between(f.top + 24, f.bottom - 24);
      const far = Phaser.Math.Distance.Between(p.x, p.y, this.player.x, this.player.y) > 100;
      if (far && this.arena.isOpen(p.x, p.y + 12)) return p;
    }
    return p.set(f.centerX, f.top + 24);
  }

  /** A tar fissure bubbles up first, then the enemy rises out of it. */
  private spawn(kind: EnemyKind): void {
    const at = this.spawnPoint();
    const big = kind === "mazoutor";
    const feet = at.y + (big ? 28 : 12);
    const hole = this.add
      .image(at.x, feet, "tar-trail")
      .setScale(0.2)
      .setDepth(2)
      .setTint(0x8070b0);
    lit(hole);
    this.tweens.add({ targets: hole, scale: big ? 2.6 : 1.4, duration: 500, ease: "Back.easeOut" });
    this.drops.explode(6, at.x, feet);
    this.time.delayedCall(550, () => {
      if (this.over) return;
      this.puffs.explode(big ? 12 : 5, at.x, feet - 4);
      this.flash(at.x, feet, 0x8f80ff, big ? 140 : 70, 1.2, 400);
      this.addEnemy(kind, at.x, at.y);
      this.tweens.add({
        targets: hole,
        alpha: 0,
        delay: 400,
        duration: 600,
        onComplete: () => hole.destroy(),
      });
    });
  }

  private addEnemy(kind: EnemyKind, x: number, y: number): void {
    const e = new Enemy(this, x, y, kind);
    this.enemies.add(e);
    e.setup();
    const def = ENEMIES[kind];
    this.shadows.add(e, def.shadow[0], def.shadow[1]);
    lit(e);
    if (this.webgl && def.light) {
      const [color, radius, intensity] = def.light;
      const light = this.lights.addLight(x, y, radius, color, intensity, radius * 0.25);
      e.light = light;
      e.once(Phaser.GameObjects.Events.DESTROY, () => this.lights.removeLight(light));
    }
    if (kind === "visqueux") {
      e.nextThrow = this.time.now + Phaser.Math.Between(1500, 3000);
      // The glob leaves the pseudopod on the release frame of the throw
      e.on(
        Phaser.Animations.Events.ANIMATION_UPDATE,
        (anim: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
          if (anim.key === "visqueux-throw" && frame.index === 3) this.releaseMud(e);
        },
      );
    }
    // rise out of the tar
    e.setScale(1, 0.2).setAlpha(0.4);
    this.tweens.add({ targets: e, scaleY: 1, alpha: 1, duration: 350, ease: "Back.easeOut" });
  }

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------

  override update(time: number): void {
    this.arena.update(time);
    this.shadows.update(SEED_POS);
    this.updateGlows();
    if (this.over) return;
    this.updatePlayer(time);
    this.updateEnemies(time);
    this.updateShots(time);
    this.updatePickups();

    if (this.spawnQueue.length && time > this.nextSpawn) {
      this.spawn(this.spawnQueue.shift()!);
      this.nextSpawn = time + Math.max(350, 1100 - this.wave * 80);
    }
    if (
      !this.betweenWaves &&
      this.wave > 0 &&
      !this.spawnQueue.length &&
      this.enemies.countActive() === 0
    ) {
      this.betweenWaves = true;
      this.hud.showBanner(`Vague ${this.wave} purifiée !\nProchaine vague dans 5 s`);
      this.time.delayedCall(5000, () => this.startWave());
    }
  }

  private hudState(): HudState {
    const now = this.time.now;
    return {
      wave: this.wave,
      hp: this.hp,
      hpMax: PLAYER_MAX,
      seedHp: this.seedHp,
      seedMax: SEED_MAX,
      loot: this.loot,
      buffs: [
        now < this.rayonUntil ? "Rayon" : "",
        now < this.briseUntil ? "Brise" : "",
        now < this.mudUntil ? "Englué" : "",
      ].filter(Boolean),
    };
  }

  private updatePlayer(time: number): void {
    const p = this.player;
    const touch = this.touch.active;
    const move = touch && this.touch.move.lengthSq() > 0 ? this.touch.move : readMove(this.keys);
    const feetY = p.y + 10;
    const onTar = this.trails.some((t) => Phaser.Math.Distance.Between(t.x, t.y, p.x, feetY) < 14);
    const inEllipse = (x: number, y: number, rx: number, ry: number) => {
      const dx = (p.x - x) / rx;
      const dy = (feetY - y) / ry;
      return dx * dx + dy * dy < 1;
    };
    const inMud = this.mudPuddles.some((m) => inEllipse(m.x, m.y, 14 * m.scaleX, 6 * m.scaleY));
    const inPool = this.arena.slowZones.some((z) => inEllipse(z.x, z.y, z.rx, z.ry));
    const stuck = time < this.mudUntil;
    if (this.muddy && !stuck) {
      this.muddy = false;
      p.clearTint();
    }
    const slow = stuck ? 0.35 : inMud ? 0.45 : onTar || inPool ? 0.55 : 1;
    const speed = PLAYER_SPEED * slow * (time < this.briseUntil ? 1.5 : 1);
    p.setVelocity(move.x * speed, move.y * speed);

    let aim: Phaser.Math.Vector2;
    let trigger: boolean;
    if (touch) {
      // twin-stick: Constantine faces the aim stick and fires once it is pushed far enough
      aim = this.touch.aim.clone().scale(TOUCH_AIM_REACH);
      trigger = this.touch.firing;
    } else {
      // Aim in world space every frame: the camera moves even when the mouse doesn't
      const pointer = this.input.activePointer;
      this.cameras.main.getWorldPoint(pointer.x, pointer.y, this.aimPoint);
      aim = new Phaser.Math.Vector2(this.aimPoint.x - p.x, this.aimPoint.y - (p.y + 2));
      trigger = pointer.leftButtonDown();
    }
    if (trigger && time > this.nextShot && aim.lengthSq() > 4) {
      this.fire(aim.clone().normalize(), time);
    }

    const aiming = time < this.shootingUntil || (touch && aim.lengthSq() > 0);
    if (aiming) ({ dir: this.dir, flip: this.flip } = facing(aim.x, aim.y));
    else if (move.lengthSq() > 0) ({ dir: this.dir, flip: this.flip } = facing(move.x, move.y));

    if (time >= this.hurtUntil) {
      const anim = time < this.shootingUntil ? "shoot" : move.lengthSq() > 0 ? "walk" : "idle";
      p.play(`${anim}-${this.dir}`, true);
    }
    p.setFlipX(this.flip);
    p.setDepth(p.y + 16);

    // footsteps kick up dust (or tar splashes)
    if (move.lengthSq() > 0 && time > this.nextStep) {
      this.nextStep = time + (slow < 1 ? 260 : 170);
      if (slow < 1) this.drops.explode(1, p.x, feetY);
      else this.dust.explode(2, p.x, feetY + 2);
    }

    // Gungeon-style camera: leans towards the cursor
    const lean = Phaser.Math.Clamp(aim.length(), 0, 260) / 260;
    const dirAim = aim.lengthSq() > 0 ? aim.clone().normalize() : aim;
    this.camTarget.set(p.x + dirAim.x * lean * 60, p.y + dirAim.y * lean * 45);
    this.playerLight?.setPosition(p.x, p.y + 4);
  }

  private fire(dir: Phaser.Math.Vector2, time: number): void {
    const p = this.player;
    this.nextShot = time + 240;
    this.shootingUntil = time + 320;
    const x = p.x + dir.x * 14;
    const y = p.y + 2 + dir.y * 14;
    const s = this.seeds.get(x, y) as Phaser.Physics.Arcade.Sprite | null;
    if (!s) return;
    s.enableBody(true, x, y, true, true);
    s.play("seed-spin");
    s.body!.setCircle(3, 5, 5);
    s.setVelocity(dir.x * 300, dir.y * 300);
    s.setData("born", time);
    s.setDepth(y + 20);
    const rayon = time < this.rayonUntil;
    this.glowFor(s, rayon ? 0xffd23f : 0x4fd16b, rayon ? 22 : 16, 0.55);
    const m = this.add
      .sprite(x, y, "muzzle")
      .setDepth(y + 21)
      .setBlendMode(Phaser.BlendModes.ADD)
      .play("muzzle");
    m.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => m.destroy());
    this.flash(x, y, 0xb8ff9a, 110, 1.6, 90);
    this.cameras.main.shake(40, 0.0012);
    this.ejectHusk(dir);
  }

  /** The Lance-Graines spits out the empty husk, which bounces and stays on the floor. */
  private ejectHusk(dir: Phaser.Math.Vector2): void {
    const p = this.player;
    const side = dir.x >= 0 ? -1 : 1;
    const h = this.add
      .image(p.x, p.y + 2, "fx", Math.random() < 0.5 ? FX.huskH : FX.huskV)
      .setDepth(p.y + 17);
    lit(h);
    const groundY = p.y + 10 + Phaser.Math.Between(-3, 4);
    const tx = p.x + side * Phaser.Math.Between(10, 22);
    const lift = Phaser.Math.Between(10, 16);
    const x0 = h.x;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 380,
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        // two hops: a big arc then a small bounce
        const hop =
          t < 0.7
            ? Math.sin((t / 0.7) * Math.PI) * lift
            : Math.sin(((t - 0.7) / 0.3) * Math.PI) * 3;
        h.setPosition(
          Phaser.Math.Linear(x0, tx, t),
          Phaser.Math.Linear(p.y + 2, groundY, Math.min(1, t * 1.4)) - hop,
        );
        h.setAngle(t * 540 * side);
      },
      onComplete: () => h.setDepth(2),
    });
    this.husks.push(h);
    if (this.husks.length > MAX_HUSKS) {
      const old = this.husks.shift()!;
      this.tweens.add({ targets: old, alpha: 0, duration: 400, onComplete: () => old.destroy() });
    }
  }

  private updateEnemies(time: number): void {
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Enemy;
      if (!e.active) continue;
      const def = ENEMIES[e.kind];
      const target = def.target === "player" ? this.player : this.lightSeed;
      const ty = def.target === "seed" ? target.y + 20 : target.y + 6;
      const to = new Phaser.Math.Vector2(target.x - e.x, ty - e.y);
      const dist = to.length();
      let speed = def.speed;

      if (e.kind === "visqueux") {
        if (this.updateVisqueux(e, time)) speed = 0;
      } else if (e.kind === "golem" && time > e.nextAction) {
        e.nextAction = time + 1300;
        this.sootPuff(e.x + 8, e.y - 16);
      } else if (e.kind === "rouilleux" && dist < 130) {
        speed = 0;
        if (time > e.nextAction) {
          e.nextAction = time + 1700;
          this.spitOil(e.x + 10, e.y - 2, to.clone().normalize(), 110);
        }
      } else if (e.kind === "mazoutor" && time > e.nextAction) {
        e.nextAction = time + 2400;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.spitOil(e.x, e.y + 8, new Phaser.Math.Vector2(Math.cos(a), Math.sin(a)), 80);
        }
        this.cameras.main.shake(150, 0.004);
        this.puffs.explode(8, e.x, e.y + 20);
      }

      if (dist > 2) to.normalize();
      else to.reset();
      // Walk around pillars and crates: slide sideways for a moment after a bump
      if (time - e.bumpedAt < 50 && time > e.detourUntil && speed > 0) {
        const sign = Math.random() < 0.5 ? 1 : -1;
        e.detour.set(-to.y * sign, to.x * sign);
        e.detourUntil = time + 450;
      }
      if (time < e.detourUntil) to.scale(0.35).add(e.detour).normalize();
      to.scale(speed);
      if (time < e.knockUntil) to.copy(e.knock);
      e.setVelocity(to.x, to.y);
      if (e.kind !== "pouffeur" && Math.abs(to.x) > 1) e.setFlipX(to.x < 0);
      e.setDepth(e.y + e.height / 2);
      e.light?.setPosition(e.x, e.y);
    }
  }

  /** Trails tar while it crawls; stops to lob mud at Constantine in range. Returns true while busy throwing. */
  private updateVisqueux(e: Enemy, time: number): boolean {
    if (time < e.throwingUntil) return true;
    const p = this.player;
    const d = Phaser.Math.Distance.Between(e.x, e.y, p.x, p.y);
    if (time > e.nextThrow && d > 40 && d < MUD_RANGE) {
      e.nextThrow = time + Phaser.Math.Between(2600, 4200);
      e.throwingUntil = time + 450; // 4 frames at 10 fps
      e.setFlipX(p.x < e.x);
      e.play("visqueux-throw").chain("visqueux-move");
      return true;
    }
    if (time > e.nextAction) {
      e.nextAction = time + 380;
      this.dropTrail(e.x, e.y + 10);
    }
    return false;
  }

  private updateShots(time: number): void {
    const b = this.physics.world.bounds;
    for (const obj of this.seeds.getChildren()) {
      const s = obj as Phaser.Physics.Arcade.Sprite;
      if (!s.active) continue;
      if (time - (s.getData("born") as number) > 900 || !b.contains(s.x, s.y)) this.impact(s);
    }
    for (const obj of this.oilShots.getChildren()) {
      const s = obj as Phaser.Physics.Arcade.Sprite;
      if (s.active && !b.contains(s.x, s.y)) this.popShot(s);
    }
    this.trails = this.trails.filter((t) => t.active);
    this.mudPuddles = this.mudPuddles.filter((m) => m.active);
  }

  private updateGlows(): void {
    for (const [obj, g] of this.glows) {
      const s = obj as Phaser.GameObjects.Sprite;
      g.setVisible(s.active && s.visible);
      g.setPosition(s.x, s.y).setDepth(s.depth - 1);
    }
  }

  /** Sève drifts towards Constantine when close (a little magnet). */
  private updatePickups(): void {
    const p = this.player;
    for (const obj of this.pickups.getChildren()) {
      const k = obj as Phaser.Physics.Arcade.Sprite;
      if (!k.active || this.tweens.isTweening(k)) continue;
      const d = Phaser.Math.Distance.Between(k.x, k.y, p.x, p.y + 6);
      if (d < 46) {
        const v = new Phaser.Math.Vector2(p.x - k.x, p.y + 6 - k.y).normalize().scale(180);
        k.setVelocity(v.x, v.y);
      } else k.setVelocity(0, 0);
      k.setDepth(k.y + 6);
    }
  }

  // ---------------------------------------------------------------------------
  // Combat
  // ---------------------------------------------------------------------------

  private onSeedHit(seed: Phaser.Physics.Arcade.Sprite, e: Enemy): void {
    if (!seed.active || !e.active) return;
    const v = (seed.body as Phaser.Physics.Arcade.Body).velocity.clone().normalize();
    this.impact(seed);
    e.hp -= this.time.now < this.rayonUntil ? 2 : 1;
    e.setTint(0xf0ffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(
      60,
      () => e.active && e.clearTint().setTintMode(Phaser.TintModes.MULTIPLY),
    );
    if (e.kind !== "mazoutor") {
      e.knock.copy(v).scale(e.kind === "golem" ? 60 : 140);
      e.knockUntil = this.time.now + 80;
    }
    if (e.kind === "visqueux" || e.kind === "mazoutor") this.drops.explode(3, e.x, e.y);
    if (e.hp <= 0) this.purify(e);
  }

  private impact(seed: Phaser.Physics.Arcade.Sprite): void {
    if (!seed.active) return;
    const fx = this.add
      .sprite(seed.x, seed.y, "seed-impact")
      .setDepth(seed.depth)
      .setBlendMode(Phaser.BlendModes.ADD)
      .play("seed-impact");
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    this.sparks.explode(5, seed.x, seed.y);
    this.flash(seed.x, seed.y, 0x8cff70, 60, 1.2, 160);
    seed.disableBody(true, true);
  }

  /** Villains don't die: Mère Nature purifies them, and a flower grows. */
  private purify(e: Enemy): void {
    const big = e.kind === "mazoutor";
    const fx = this.add
      .sprite(e.x, e.y + (big ? 0 : 2), "purify")
      .setScale(big ? 2 : 1)
      .setDepth(e.depth)
      .play("purify");
    // the flower stays: the Faille Noire grows greener with every purification
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      lit(fx);
      fx.setDepth(fx.y + (big ? 20 : 10));
      this.flowers.push(fx);
      if (this.flowers.length > MAX_FLOWERS) {
        const old = this.flowers.shift()!;
        this.tweens.add({ targets: old, alpha: 0, duration: 600, onComplete: () => old.destroy() });
      }
    });
    this.leaves.explode(big ? 40 : 14, e.x, e.y);
    this.sparks.explode(big ? 20 : 8, e.x, e.y);
    this.flash(e.x, e.y, 0xd8ffb0, big ? 260 : 130, 2.4, big ? 900 : 450);
    this.cameras.main.shake(big ? 400 : 70, big ? 0.008 : 0.002);
    if (big) this.screenFlash([1, 1, 0.85], 0.5, 700);
    // hit-stop: a tiny freeze sells the impact
    this.physics.world.pause();
    this.time.delayedCall(big ? 120 : 35, () => !this.over && this.physics.world.resume());

    const drops: PickupKind[] = Array.from({ length: ENEMIES[e.kind].sap }, () => "seve");
    if (big || (e.kind !== "visqueux" && e.kind !== "pouffeur" && Math.random() < 0.3))
      drops.push("eclat");
    if (Math.random() < 0.12)
      drops.push(Phaser.Utils.Array.GetRandom(["rosee", "rayon", "brise"] as PickupKind[]));
    for (const kind of drops) this.dropPickup(e.x, e.y + 6, kind);
    if (big) this.hud.showBanner("Mazoutor est rendormi.\nVerdélia respire !");
    if (e.kind === "visqueux") this.mudBurst(e.x, e.y);
    e.destroy();
  }

  private onEnemyTouchPlayer(e: Enemy): void {
    if (e.kind === "pouffeur") {
      this.boom(e);
      this.hurtPlayer(1);
    } else if (e.kind !== "rouilleux") {
      this.hurtPlayer(1, e);
    }
  }

  private onEnemyTouchSeed(e: Enemy): void {
    if (e.kind === "pouffeur") {
      this.boom(e);
      this.damageSeed(2);
      return;
    }
    if (this.time.now < e.nextBite) return;
    e.nextBite = this.time.now + 1000;
    this.damageSeed(e.kind === "mazoutor" ? 3 : 1);
  }

  private boom(e: Enemy): void {
    const fx = this.add.sprite(e.x, e.y, "pouffeur", 4).setDepth(e.depth).play("pouffeur-boom");
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    this.puffs.explode(10, e.x, e.y);
    this.flash(e.x, e.y, 0xd8f070, 120, 2, 300);
    this.cameras.main.shake(120, 0.005);
    e.destroy();
  }

  private hurtPlayer(dmg: number, from?: Phaser.GameObjects.Sprite): void {
    const now = this.time.now;
    if (now < this.hurtUntil + 600) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.hurtUntil = now + 350;
    this.player.play("hurt");
    this.cameras.main.shake(100, 0.006);
    this.screenFlash([1, 0.24, 0.4], 0.35, 300);
    if (from) {
      const push = new Phaser.Math.Vector2(this.player.x - from.x, this.player.y - from.y)
        .normalize()
        .scale(10);
      this.player.setPosition(this.player.x + push.x, this.player.y + push.y);
    }
    this.tweens.add({
      targets: this.player,
      alpha: 0.3,
      yoyo: true,
      repeat: 4,
      duration: 80,
      onComplete: () => this.player.setAlpha(1),
    });
    if (this.hp === 0) this.gameOver("Constantine est à bout de forces...");
  }

  private damageSeed(dmg: number): void {
    this.seedHp = Math.max(0, this.seedHp - dmg);
    this.lightSeed.setTint(0xff3e68);
    this.seedLight?.setColor(0xff5070);
    this.time.delayedCall(90, () => {
      this.lightSeed.clearTint();
      this.seedLight?.setColor(0xffd27a);
    });
    if (this.seedHp === 0) this.gameOver("La Graine-Lumière s'est éteinte...");
  }

  private gameOver(msg: string): void {
    this.over = true;
    this.overAt = this.time.now;
    this.physics.pause();
    this.anims.pauseAll();
    this.gameOverGrade?.setActive(true);
    if (this.seedLight) {
      this.tweens.killTweensOf(this.seedLight);
      this.tweens.add({ targets: this.seedLight, intensity: 0.3, duration: 1200 });
    }
    this.hud.showBanner(
      `${msg}\nOn garde 50 % du butin.\n${this.touch.active ? "Touche l'écran" : "R"} : recommencer`,
      0,
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.anims.resumeAll());
  }

  // ---------------------------------------------------------------------------
  // Hazards, pickups, effects
  // ---------------------------------------------------------------------------

  private dropTrail(x: number, y: number): void {
    const t = this.add.image(x, y, "tar-trail").setDepth(1).setAlpha(0.9);
    lit(t);
    this.trails.push(t);
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: 3500,
      duration: 900,
      onComplete: () => t.destroy(),
    });
  }

  private releaseMud(e: Enemy): void {
    if (!e.active || this.over) return;
    const side = e.flipX ? -1 : 1;
    const p = this.player;
    this.lobMud(
      e.x + side * 10,
      e.y - 3,
      p.x + Phaser.Math.Between(-8, 8),
      p.y + 10 + Phaser.Math.Between(-6, 6),
      28,
    );
  }

  /** A purified Visqueux bursts into mud globs that splatter all around. */
  private mudBurst(x: number, y: number): void {
    const b = this.physics.world.bounds;
    const base = Math.random() * Math.PI * 2;
    for (let i = 0; i < 4; i++) {
      const a = base + (i / 4) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.4, 0.4);
      const r = Phaser.Math.Between(26, 48);
      const tx = Phaser.Math.Clamp(x + Math.cos(a) * r, b.left + 8, b.right - 8);
      const ty = Phaser.Math.Clamp(y + 12 + Math.sin(a) * r * 0.7, b.top + 8, b.bottom - 4);
      this.lobMud(x, y - 2, tx, ty, 18);
    }
  }

  /** Lob a mud glob in an arc from a hand at (fromX, fromY) to the ground at (toX, toY). */
  private lobMud(fromX: number, fromY: number, toX: number, toY: number, height: number): void {
    const groundY = fromY + 14;
    const glob = this.add.sprite(fromX, fromY, "mud-glob").play("mud-glob").setDepth(9_500);
    const shadow = this.add.image(fromX, groundY, "blob-shadow").setScale(0.3, 0.2).setDepth(3);
    lit(glob);
    const dist = Phaser.Math.Distance.Between(fromX, groundY, toX, toY);
    this.tweens.addCounter({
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
        this.splatMud(toX, toY);
      },
    });
  }

  private splatMud(x: number, y: number): void {
    const fx = this.add
      .sprite(x, y - 4, "mud-splat")
      .setDepth(y + 4)
      .play("mud-splat");
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    this.drops.explode(3, x, y);

    const puddle = this.add
      .image(x, y, "mud-puddle")
      .setDepth(1)
      .setScale(0.4)
      .setFlipX(Math.random() < 0.5);
    lit(puddle);
    this.mudPuddles.push(puddle);
    this.tweens.add({ targets: puddle, scale: 1, duration: 180, ease: "Back.easeOut" });
    this.tweens.add({
      targets: puddle,
      alpha: 0,
      delay: 5000,
      duration: 900,
      onComplete: () => puddle.destroy(),
    });

    // A direct hit leaves Constantine englué for a moment
    const p = this.player;
    if (!this.over && Phaser.Math.Distance.Between(x, y, p.x, p.y + 10) < 14) {
      this.mudUntil = this.time.now + MUD_STUCK_MS;
      this.muddy = true;
      p.setTint(0xc99a6b);
    }
  }

  private sootPuff(x: number, y: number): void {
    const s = this.add
      .sprite(x, y, "projectiles", 6)
      .setDepth(y + 60)
      .setScale(1.5)
      .play("soot");
    lit(s);
    this.tweens.add({
      targets: s,
      y: y - 14,
      alpha: 0,
      scale: 2.5,
      duration: 900,
      onComplete: () => s.destroy(),
    });
  }

  private spitOil(x: number, y: number, dir: Phaser.Math.Vector2, speed: number): void {
    const o = this.oilShots.get(x, y) as Phaser.Physics.Arcade.Sprite | null;
    if (!o) return;
    o.enableBody(true, x, y, true, true);
    o.play("oil-shot");
    o.body!.setCircle(3, 5, 5);
    o.setVelocity(dir.x * speed, dir.y * speed);
    o.setDepth(9_500);
    // enemy shots glow danger-red so they read in the dark, like Gungeon bullets
    this.glowFor(o, 0xff3e68, 14, 0.6);
  }

  private popShot(o: Phaser.Physics.Arcade.Sprite): void {
    if (!o.active) return;
    this.drops.explode(2, o.x, o.y);
    o.disableBody(true, true);
  }

  private dropPickup(x: number, y: number, kind: PickupKind): void {
    const k = this.pickups.create(x, y, "pickups") as Phaser.Physics.Arcade.Sprite;
    k.play(`pickup-${kind}`).setData("kind", kind).setDepth(y);
    k.body!.setSize(10, 10, true);
    const color: Record<PickupKind, number> = {
      seve: 0xffd23f,
      eclat: 0xc8c0ff,
      rosee: 0x8fd0ff,
      rayon: 0xffd23f,
      brise: 0x9ff2e4,
    };
    this.glowFor(k, color[kind], 14, 0.4);
    this.shadows.add(k, 8, 7);
    const a = Math.random() * Math.PI * 2;
    const r = 6 + Math.random() * 14;
    this.tweens.add({
      targets: k,
      x: x + Math.cos(a) * r,
      y: y + Math.sin(a) * r,
      duration: 300,
      ease: "Quad.out",
    });
  }

  private collect(k: Phaser.Physics.Arcade.Sprite): void {
    if (!k.active) return;
    const kind = k.getData("kind") as PickupKind;
    this.loot[kind]++;
    const now = this.time.now;
    const label: Record<PickupKind, string> = {
      seve: "+1 Sève",
      eclat: "+1 Éclat purifié",
      rosee: "Rosée : soins !",
      rayon: "Rayon : dégâts x2 !",
      brise: "Brise : vitesse !",
    };
    if (kind === "rosee") {
      this.hp = Math.min(PLAYER_MAX, this.hp + 2);
      this.seedHp = Math.min(SEED_MAX, this.seedHp + 3);
    } else if (kind === "rayon") this.rayonUntil = now + 8000;
    else if (kind === "brise") this.briseUntil = now + 6000;
    const t = this.add
      .text(k.x, k.y - 8, label[kind], {
        ...UI_FONT,
        fontSize: "8px",
        color: kind === "seve" ? "#FFD23F" : "#F0FFFF",
      })
      .setOrigin(0.5)
      .setDepth(10_000);
    this.tweens.add({
      targets: t,
      y: t.y - 14,
      alpha: 0,
      duration: 800,
      onComplete: () => t.destroy(),
    });
    this.sparks.explode(3, k.x, k.y);
    k.destroy();
  }
}
