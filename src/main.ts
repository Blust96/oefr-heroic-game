import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { ConstantineScene } from "./scenes/ConstantineScene";

// Résolution interne x2 (village 480x300) ou x2,5 (arène 384x240) : même ratio 16/10.
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: 960,
  height: 600,
  pixelArt: true,
  backgroundColor: "#000000",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, ConstantineScene],
};

export default new Phaser.Game(config);
