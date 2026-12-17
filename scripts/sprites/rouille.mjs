// Port Rouillé (Huile): the arena, its trap, the Huile family's new monsters
// and bosses, Ondine, la Loutre des Marées, and the icon of the tool unlocked
// here (Filet des Marées).
//
// Exports SHEETS: type folder -> sheet key -> { img, frame, normal? }, merged
// into the generator's table. Keys must be unique across all territories:
// prefix arena-specific sheets with the territory id.

import { P } from "./core.mjs";
import { placeholderCompanion } from "./placeholders.mjs";
import { placeholderIcon } from "./tools.mjs";

export const SHEETS = {
  companions: {
    ondine: { img: placeholderCompanion(P.teal), frame: [24, 24], normal: "sprite" },
  },
  tools: {
    "tool-filet": { img: placeholderIcon(P.water), frame: [16, 16] },
  },
};
