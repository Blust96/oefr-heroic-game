import type { TerritoryDef } from "../types";
import { standardWave } from "../waves";
import { buildGoudronArena } from "./goudron";

// Plaines Brumeuses (Gaz). Stand-in: borrows the Marais de Goudron room until it gets its own.
export const BRUMES: TerritoryDef = {
  ambient: 0x7a8a78,
  anims: [
    ["methis-idle", "methis", [0], 2, -1],
    ["methis-run", "methis", [0, 1], 8, -1],
  ],
  buildArena: buildGoudronArena,
  waves: (w) =>
    standardWave(w, {
      base: "pouffeur",
      second: "brumeux",
      mini: "souffleur",
      champion: "bulleMere",
      previous: ["visqueux"],
    }),
};
