import type { ToolDef } from "../types";
import { placeholderTool } from "./placeholder";

// Bouclier-Feuille (arm 4): Bloque tous les coups pendant quelques secondes.
export const BOUCLIER: ToolDef = placeholderTool("bouclier", "Bouclier-Feuille", 12_000);
