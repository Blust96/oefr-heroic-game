// Mines de Cendres (Charbon): the arena, its trap, the Charbon family's new
// monsters and bosses, Tiède, la Taupe Géothermale, and the icons of the tools
// unlocked here (Lanterne Solaire, Souffle-Vent).
//
// Exports SHEETS: type folder -> sheet key -> { img, frame, normal? }, merged
// into the generator's table. Keys must be unique across all territories:
// prefix arena-specific sheets with the territory id.

import { P } from "./core.mjs";
import { placeholderCompanion } from "./placeholders.mjs";
import { placeholderIcon } from "./tools.mjs";

export const SHEETS = {
  companions: {
    tiede: { img: placeholderCompanion(P.ember), frame: [24, 24], normal: "sprite" },
  },
  tools: {
    "tool-lanterne": { img: placeholderIcon(P.sun), frame: [16, 16] },
    "tool-souffle": { img: placeholderIcon(P.lilac), frame: [16, 16] },
  },
};
