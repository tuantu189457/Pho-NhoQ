# Phố Nhỏ v0.8B — functional UI restoration

Base: v0.8A (34a1d4d48259e943227cd200c38ef6663234e335); original UI reference: src/html/05-ui-b.html.part and src/ui/05-panels-menu.js.part.

- Settings row layout, city view (exit button), fullscreen, grid, loupe, 100/80/60% render resolution, render FPS counter, 30/45/60 cap for dirty frames, SFX toggle, original two BGM tracks and volume, day/night, manual save/load and JSON.
- Original road thumbnail art and five road groups, backed by existing V8 construction APIs. No duplicate road engine. Building shuffle uses same type, dimensions and orientation. Exact rotation is only available if matching variant/rotated dimensions exist in atlas; otherwise disabled. Actual building footprint preview and basic inspector with confirm-to-demolish.
- Not implemented: economy/RCI/population, game clock/simulation speed, advanced inspector/management, full undo/redo, LOD/independent graphic presets, multilingual UI, original multi-map menu, complete street decoration tools and missing atlas orientations. No fake state. FPS reports actual rendered frames, not display refresh; idle can be zero by design.
- Static check: 94 unique HTML IDs, 83 literal JS references resolved, syntax: passed. Android/browser execution not verified; keep v0.8A backup and export city JSON before testing. Save schema and shared v0.7 modules unchanged.

Mock DOM smoke tests executed against UI JS and real atlas catalog: six basic road cards, nine advanced cards, tunnel sets both endpoints to T-1, residential drawer 85 cards, same-type shuffle, unavailable exact rotation disabled, FPS cap cycles 60→30→45→60, FPS toggle, city view enter/exit, inspector and footprint path. Browser rendering, audio and GPU integration remain unverified. Road selection resets grade unless explicitly elevated/tunnel; frame cap uses accumulated deadlines rather than quantizing 45 FPS to 30 on 60 Hz.
