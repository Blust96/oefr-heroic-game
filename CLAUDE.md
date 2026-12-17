# Heroic Game

Phaser 4 game written in TypeScript, bundled with Vite, linted with oxlint and formatted with oxfmt.

## Phaser skills

This project uses **Phaser 4**, not Phaser 3. Many Phaser 3 APIs (`preFX`, `postFX`, pipelines, `BitmapMask`, `setMask`, ...) no longer exist.

- Before writing Phaser code, load the `phaser4-core` skill, then the skill for the task (e.g. `physics-arcade`, `tweens`, `scenes`).
- Skills live in `.claude/skills/` and are copied from `node_modules/phaser/skills`. Don't edit them by hand: after upgrading Phaser, run `pnpm skills:sync`.

## Commands

- `pnpm dev`: dev server on http://localhost:8080
- `pnpm check`: typecheck + lint + format check (also run by the pre-commit hook)
- `pnpm build`: production build into `dist/`
