# Sprites de l'équipe

Le jeu dessine ses sprites par le code. Pour les remplacer par vos images :

1. Déposez les PNG dans `public/assets/sprites/` (fond transparent).
2. Déclarez-les dans `public/assets/sprites.json` :

```json
{
  "hero.0": "sprites/constantine-apprenti.png",
  "comp.sol": "sprites/sol.png",
  "mob.golem": { "file": "sprites/golem.png", "height": 24 }
}
```

3. Rechargez la page : `BootScene` charge le manifeste, puis remplace chaque sprite avant de lancer le jeu.

Chaque image est redimensionnée en pixel art à la hauteur du sprite qu'elle remplace, sauf si vous donnez `height` (en pixels de jeu : l'arène fait 384x240 et le village 480x300).

## Clés disponibles (hauteur actuelle en pixels de jeu)

| Clé | Quoi | Hauteur |
| --- | --- | --- |
| `hero.0` … `hero.3` | Constantine : Apprenti, Jardinier, Gardien, Légende | 16 |
| `comp.sol`, `comp.methis`, `comp.tiede`, `comp.ondine` | Compagnons | 10 à 11 |
| `hab.blandine`, `hab.greg`, `hab.zizou`, `hab.celineS`, `hab.celineD` | Habitants majeurs | 8 à 12 |
| `art.aurelien`, `art.antje`, `art.cedric`, `art.quentin`, `art.charly` | Artisans | 12 |
| `mob.visq`, `mob.pouf`, `mob.golem`, `mob.rouil` | Ennemis fossiles | 9 à 15 |
| `villager.0` … `villager.5` | Villageois | 7 |
| `mn` | Portrait de Mère Nature dans les dialogues (affiché à 96 px) | — |

Dans la console du navigateur, `__g` donne accès à l'état du jeu pour les tests.

Pas encore remplaçables par fichier : les bâtiments, les boss et les décors, qui sont dessinés par le code (`drawPlot`, `drawEnemy`, `bgA`, `bgV` dans `src/legacy/constantine.js`).
