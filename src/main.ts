import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { GameScene } from "./scenes/GameScene";
import { HudScene } from "./scenes/HudScene";
import { SanctuaryScene } from "./scenes/SanctuaryScene";
import { TouchScene } from "./scenes/TouchScene";

// Low-res pixel-art canvas (20 x ~11 tiles of 32px), scaled up to fit the window.
// The camera scrolls over bigger rooms.
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: 640,
  height: 360,
  pixelArt: true,
  // torches, the Graine-Lumière, enemies and pooled flashes share these
  render: { maxLights: 24 },
  backgroundColor: "#100030",
  physics: {
    default: "arcade",
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // fullscreen the page's #game, so the rotate prompt inside it stays visible
    fullscreenTarget: "game",
  },
  // two thumbs on the twin sticks, plus a spare for the swap button
  input: { activePointers: 3 },
  scene: [BootScene, GameScene, SanctuaryScene, HudScene, TouchScene],
};

export default new Phaser.Game(config);
