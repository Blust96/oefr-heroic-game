/** Moteur historique du jeu (canvas 2D), piloté image par image par la scène Phaser. */
export const cv: HTMLCanvasElement;
/** Avance la logique de `dt` secondes puis redessine `cv`. */
export function step(dt: number): void;
/** Lance le jeu : sauvegarde, sanctuaire et écran titre. */
export function start(): void;
/**
 * Remplace un sprite généré par une image externe, redimensionnée à `height` pixels de jeu
 * (par défaut la hauteur du sprite remplacé). Renvoie false si la clé est inconnue.
 */
export function overrideSprite(key: string, src: CanvasImageSource & { width: number; height: number }, height?: number): boolean;
/** Clés remplaçables et hauteur actuelle de chaque sprite, en pixels de jeu. */
export function spriteKeys(): Record<string, number>;
