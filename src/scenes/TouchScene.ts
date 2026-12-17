import Phaser from "phaser";
import { HINT_FONT } from "../ui";

// Twin-stick layout, in game pixels (the 640x360 canvas, scaled up on a phone).
const STICK = {
  radius: 30, // how far the knob travels from its base
  knob: 12,
  deadzone: 0.2, // below this share of the radius a stick reads as centred
  fullSpeed: 0.7, // the move stick reaches full speed this far out
  fireAt: 0.35, // the aim stick fires once pushed this far
  rest: { x: 70, y: 62 }, // where the sticks are fixed, from the bottom corners
};
// The top-right buttons, counted from the corner: swap between the Faille Noire and the
// Sanctuaire, then fullscreen (only where the browser has it, so not on an iPhone)
const BUTTON = { w: 74, h: 18, margin: 6 };
const SWAP_SLOT = 0;
const FULL_SLOT = 1;

export interface TouchBinding {
  swapLabel: string;
  /** Show the aim stick. Without it, a thumb anywhere moves Constantine. */
  aim: boolean;
  onSwap: () => void;
  /** Any tap outside the swap button, used to restart after a game over. */
  onTap?: () => void;
}

/** A stick with a fixed base, so the controls stay where the thumbs expect them. */
class Stick {
  pointerId = -1;
  readonly base = new Phaser.Math.Vector2();
  readonly offset = new Phaser.Math.Vector2();

  get held(): boolean {
    return this.pointerId >= 0;
  }

  /** 0..1 past the deadzone, so a resting thumb doesn't drift. */
  get strength(): number {
    const t = this.offset.length() / STICK.radius;
    return Phaser.Math.Clamp((t - STICK.deadzone) / (1 - STICK.deadzone), 0, 1);
  }

  /** The thumb may land anywhere on its half of the screen: the knob is measured from the base. */
  grab(p: Phaser.Input.Pointer): void {
    this.pointerId = p.id;
    this.drag(p);
  }

  drag(p: Phaser.Input.Pointer): void {
    this.offset.set(p.x - this.base.x, p.y - this.base.y).limit(STICK.radius);
  }

  release(): void {
    this.pointerId = -1;
    this.offset.reset();
  }
}

// Mobile controls in the style of a twin-stick shooter: the left half of the
// screen moves Constantine, the right half aims and fires the Lance-Graines.
// Launched once by Boot and kept running on top of every scene, on its own
// camera so the world filters never touch it; scenes bind to it in create().
export class TouchScene extends Phaser.Scene {
  private binding: TouchBinding | null = null;
  private usingTouch = false;
  private moveStick = new Stick();
  private aimStick = new Stick();
  private gfx!: Phaser.GameObjects.Graphics;
  private swapText!: Phaser.GameObjects.Text;
  private fullText!: Phaser.GameObjects.Text;
  private readonly moveOut = new Phaser.Math.Vector2();
  private readonly aimOut = new Phaser.Math.Vector2();

  constructor() {
    super("Touch");
  }

  /** True while the player is on a touch screen (false again once a mouse moves). */
  get active(): boolean {
    return this.usingTouch;
  }

  /** Movement, length 0..1. */
  get move(): Phaser.Math.Vector2 {
    const s = this.moveStick;
    const k = Math.min(1, s.strength / STICK.fullSpeed);
    return k > 0 ? this.moveOut.copy(s.offset).normalize().scale(k) : this.moveOut.reset();
  }

  /** Aim direction, normalised, or zero when the aim stick is centred. */
  get aim(): Phaser.Math.Vector2 {
    const s = this.aimStick;
    return s.strength > 0 ? this.aimOut.copy(s.offset).normalize() : this.aimOut.reset();
  }

  get firing(): boolean {
    return this.aimStick.offset.length() >= STICK.fireAt * STICK.radius;
  }

  bind(binding: TouchBinding): void {
    this.binding = binding;
    this.swapText?.setText(binding.swapLabel);
  }

  /** Only drops the binding it is given, so a late SHUTDOWN can't unbind the next scene. */
  unbind(binding: TouchBinding): void {
    if (this.binding === binding) this.binding = null;
  }

  create(): void {
    const device = this.sys.game.device;
    this.usingTouch = device.input.touch && !device.os.desktop;
    this.moveStick = new Stick();
    this.aimStick = new Stick();
    this.gfx = this.add.graphics();
    const label = { ...HINT_FONT, color: "#F0FFFF" };
    this.swapText = this.add.text(0, 0, this.binding?.swapLabel ?? "", label).setOrigin(0.5);
    this.fullText = this.add.text(0, 0, "", label).setOrigin(0.5);

    const E = Phaser.Input.Events;
    this.input.on(E.POINTER_DOWN, this.onDown, this);
    this.input.on(E.POINTER_MOVE, this.onMove, this);
    this.input.on(E.POINTER_UP, this.onUp, this);
    this.input.on(E.POINTER_UP_OUTSIDE, this.onUp, this);

    // most browsers only lock the orientation while fullscreen
    const lock = () => this.scale.lockOrientation("landscape");
    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, lock);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, lock),
    );
  }

  private buttonRect(slot: number): Phaser.Geom.Rectangle {
    return new Phaser.Geom.Rectangle(
      this.scale.width - (BUTTON.margin + BUTTON.w) * (slot + 1),
      BUTTON.margin,
      BUTTON.w,
      BUTTON.h,
    );
  }

  private onFullButton(x: number, y: number): boolean {
    return this.scale.fullscreen.available && this.buttonRect(FULL_SLOT).contains(x, y);
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (!p.wasTouch) return;
    this.usingTouch = true;
    if (this.onFullButton(p.x, p.y)) return;
    if (this.binding && this.buttonRect(SWAP_SLOT).contains(p.x, p.y)) {
      this.binding.onSwap();
      return;
    }
    this.binding?.onTap?.();
    const aims = this.binding?.aim && p.x >= this.scale.width / 2;
    const stick = aims ? this.aimStick : this.moveStick;
    if (!stick.held) stick.grab(p);
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (!p.wasTouch) {
      this.usingTouch = false;
      return;
    }
    for (const s of [this.moveStick, this.aimStick]) if (s.pointerId === p.id) s.drag(p);
  }

  private onUp(p: Phaser.Input.Pointer): void {
    // browsers only allow fullscreen when a touch ends, so the button acts on release.
    // The iPhone browser has no fullscreen, there "Add to Home Screen" does it instead.
    if (p.wasTouch && this.onFullButton(p.x, p.y) && this.onFullButton(p.downX, p.downY))
      this.scale.toggleFullscreen();
    for (const s of [this.moveStick, this.aimStick]) if (s.pointerId === p.id) s.release();
  }

  override update(): void {
    const g = this.gfx.clear();
    const show = this.usingTouch && this.binding !== null;
    const full = show && this.scale.fullscreen.available;
    this.swapText.setVisible(show);
    this.fullText.setVisible(full);
    if (!show) return;

    this.layout();
    this.drawStick(g, this.moveStick, 0xf0ffff);
    if (this.binding?.aim) this.drawStick(g, this.aimStick, this.firing ? 0xffd23f : 0xf0ffff);

    this.fullText.setText(this.scale.isFullscreen ? "Quitter" : "Plein écran");
    for (const slot of full ? [SWAP_SLOT, FULL_SLOT] : [SWAP_SLOT]) {
      const r = this.buttonRect(slot);
      g.fillStyle(0x100030, 0.6).fillRoundedRect(r.x, r.y, r.width, r.height, 4);
      g.lineStyle(1, 0xa49fc8, 0.8).strokeRoundedRect(r.x, r.y, r.width, r.height, 4);
    }
  }

  /** Pins the sticks and the buttons to the screen corners, which move on resize. */
  private layout(): void {
    const { width, height } = this.scale;
    this.moveStick.base.set(STICK.rest.x, height - STICK.rest.y);
    this.aimStick.base.set(width - STICK.rest.x, height - STICK.rest.y);
    const swap = this.buttonRect(SWAP_SLOT);
    this.swapText.setPosition(swap.centerX, swap.centerY);
    const full = this.buttonRect(FULL_SLOT);
    this.fullText.setPosition(full.centerX, full.centerY);
  }

  private drawStick(g: Phaser.GameObjects.Graphics, s: Stick, tint: number): void {
    const { x, y } = s.base;
    const alpha = s.held ? 0.5 : 0.18;
    g.fillStyle(0x100030, alpha * 0.8).fillCircle(x, y, STICK.radius + STICK.knob / 2);
    g.lineStyle(2, tint, alpha).strokeCircle(x, y, STICK.radius + STICK.knob / 2);
    g.fillStyle(tint, alpha + 0.15).fillCircle(x + s.offset.x, y + s.offset.y, STICK.knob);
  }
}
