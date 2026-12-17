import type Phaser from "phaser";

export const UI_FONT: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: "monospace",
  fontSize: "10px",
  color: "#F0FFFF",
  stroke: "#100030",
  strokeThickness: 3,
};

/** Small grey key hints in the bottom-right corner of the screen. */
export const HINT_FONT: Phaser.Types.GameObjects.Text.TextStyle = {
  ...UI_FONT,
  fontSize: "8px",
  color: "#A49FC8",
};
