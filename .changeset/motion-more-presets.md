---
"@kolamui/motion": minor
"@kolamui/tokens": minor
---

More presets. `slide-in` enters from the side `from` names (`inline-start` by default, `inline-end`, `top` or `bottom`, following the page direction), `reveal` uncovers an element from its start edge, `flip-in` turns it in from 90° and `tilt-in` brings it forward from a 12° tilt, both seen from `--perspective-near` and fading in where 3D transforms aren't supported. `highlight` flashes `--accent-subtle` behind a row whose value changed and `wiggle` turns an element 2° each way, a gentler `shake`. With reduced motion `shake` and `wiggle` now play nothing, so the element stays where it is, and `highlight` keeps its colour flash. A new `--perspective` token (1000px) is the default view for larger 3D effects.
