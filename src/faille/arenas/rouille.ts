import type { TerritoryDef } from "../types";
import { standardWave } from "../waves";
import { buildGoudronArena } from "./goudron";

// Port Rouillé (Huile). Stand-in: borrows the Marais de Goudron room until it gets its own.
export const ROUILLE: TerritoryDef = {
  ambient: 0x5a6478,
  anims: [
    ["ondine-idle", "ondine", [0], 2, -1],
    ["ondine-run", "ondine", [0, 1], 8, -1],
  ],
  buildArena: buildGoudronArena,
  waves: (w) =>
    standardWave(w, {
      base: "rouilleux",
      second: "pince",
      mini: "remorqueur",
      champion: "chaudiere",
      previous: ["visqueux", "pouffeur", "golem"],
    }),
};
