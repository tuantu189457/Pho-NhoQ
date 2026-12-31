# Phố Nhỏ — source layout (phase 1)
 
Source of truth on this branch: ordered fragments in `src/`, listed in `src/manifest.json`. The production entry `index.html` is the generated, committed HTML. No new browser loader, import, network requests, runtime changes, or save changes. This preserves the existing single IIFE and all initialization order. Fragments are intentionally not independent JS modules; never run or import a fragment by itself. Some cut points fall inside a function, template literal or HTML element; only the full assembled document is executable.

## AI workflow
1. Read this guide and `src/manifest.json` first; do not read the entire index.html or js/engine.js by default. Search a relevant directory or exact function name. The legacy js/engine.js is not the active inline engine in index.html.
2. Check branch head and run `node tools/build-game.cjs --check` before editing. If another agent edited generated index directly, reconcile that change into src before building. Never silently overwrite it.
3. Edit only relevant source fragments. Keep their order, original newline boundaries and shared scope. No unrelated refactor. Search other fragments only for exact dependent identifiers.
4. Run `node tools/build-game.cjs --write`, then `node tools/build-game.cjs --check`. Validate whole inline script syntax and run the affected game scenario before release. Commit edited fragments and generated index in one commit. Do not commit a version with stale output. No direct editing of generated index on this branch.
5. Main remains the production branch until the split workflow is reviewed. Do not merge a stale generated index over a newer main. Reconcile main changes first. Keep save keys and map routing unchanged.
 
## Where to look
- ROAD: src/road/ (merge, lane geometry, height, tunnels, D-Pad, three-tap, markings, erase); some placement/UI helpers are in core and ui.
- ART: src/art/ (building types, materials, foliage, lighting).
- MAP: src/map/ (terrain, grid, rivers, landscape); state/save separated.
- SAVE: src/save/; autosave scheduling also in src/perf/03-loop-autosave.js.part.
- PERF: src/perf/ and src/render/.
- TRAFFIC: src/traffic/.
- CORE/UI: src/core/, src/ui/, src/html/. Some legacy source sections mix responsibilities: names describe the dominant region, not an enforced dependency boundary.

## Build
Node.js only; no external package installation. `node tools/build-game.cjs --check` checks parity without writing. `node tools/build-game.cjs --write` explicitly regenerates index.html. The manifest line ranges describe the initial source snapshot only; line numbers may shift after editing. Other pages/assets are unchanged.
