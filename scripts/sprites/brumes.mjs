// Plaines Brumeuses (Gaz): the arena, its trap, the Gaz family's new monsters
// and bosses, Méthis, le Chat Biométhane, and the icons of the tools unlocked
// here (Clé des Fées, Bouclier-Feuille).
//
// Exports SHEETS: type folder -> sheet key -> { img, frame, normal? }, merged
// into the generator's table. Keys must be unique across all territories:
// prefix arena-specific sheets with the territory id.

import { P } from "./core.mjs";
import { placeholderCompanion } from "./placeholders.mjs";
import { placeholderIcon } from "./tools.mjs";

export const SHEETS = {
  companions: {
    methis: { img: placeholderCompanion(P.leafLight), frame: [24, 24], normal: "sprite" },
  },
  tools: {
    "tool-cle": { img: placeholderIcon(P.primary), frame: [16, 16] },
    "tool-bouclier": { img: placeholderIcon(P.leaf), frame: [16, 16] },
  },
};
