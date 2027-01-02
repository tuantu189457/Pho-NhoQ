# Phố Nhỏ v0.8 — UI restoration, milestone A

Base: published v0.7 on main (6a1dd7fa72fbf11844ecc85f796d31dad6068aff). v0.7 and original main remain unchanged.

- Original hammer, bulldozer, magnifier, cone, globe and settings SVGs, matte architectural paper palette, compact corner controls, collapsible build drawer.
- Building cards use actual atlas sprites (including tiles crossing atlas boundaries), and dispatch to the existing construction handlers. No alternative simulation or renderer. Shared v0.7 ES modules and compatible save storage.
- Existing road, lot, terrain and infrastructure actions retained; test-only interchange button is hidden in the play UI. Economy, population, time/speed, RCI, inspector and narrative UI need real simulation APIs; no fake values or dead buttons added.
- Static checks: unique HTML IDs, all literal editor/action IDs present, module imports redirected to unchanged v0.7 core. Browser/mobile visual and interaction tests NOT performed here. Do not release to main until tested.

Entry: v08/lab/play.html. Verify pan/zoom, every drawer category, tool selection, previews, build/cancel/undo, grade and D-pad controls, day/night/noir, save/load/export/import, landscape and portrait; use exported JSON backup before switching builds.
