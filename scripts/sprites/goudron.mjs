// Marais de Goudron (Pétrole): the arena, its trap, the Pétrole family's new
// monsters and bosses, and Sol, le Chien Soleil.
//
// Exports SHEETS: type folder -> sheet key -> { img, frame, normal? }, merged
// into the generator's table. Keys must be unique across all territories:
// prefix arena-specific sheets with the territory id.

import { P } from "./core.mjs";
import { placeholderCompanion } from "./placeholders.mjs";

export const SHEETS = {
  companions: {
    sol: { img: placeholderCompanion(P.sun), frame: [24, 24], normal: "sprite" },
  },
};
