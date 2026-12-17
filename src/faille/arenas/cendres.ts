import type { TerritoryDef } from "../types";
import { standardWave } from "../waves";
import { buildGoudronArena } from "./goudron";

// Mines de Cendres (Charbon). Stand-in: borrows the Marais de Goudron room until it gets its own.
export const CENDRES: TerritoryDef = {
  ambient: 0x5a4a58,
  anims: [
    ["tiede-idle", "tiede", [0], 2, -1],
    ["tiede-run", "tiede", [0, 1], 8, -1],
  ],
  buildArena: buildGoudronArena,
  waves: (w) =>
    standardWave(w, {
      base: "golem",
      second: "escarbille",
      mini: "wagonnet",
      champion: "mineur",
      previous: ["visqueux", "pouffeur"],
    }),
};
