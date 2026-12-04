# @kolamui/color

Colour maths for Kolam: OKLCH conversion, sRGB gamut mapping, the theme ramp rules and WCAG contrast.

> Kolam is in private alpha. Nothing is released yet; only canary builds are published.

```ts
import { accentRamp, contrastRatio, hexToOklch, oklchToHex } from "@kolamui/color";

hexToOklch("#E0502A"); // { l, c, h }
accentRamp("#1F8F8C", reference); // seed at 500, each step at the reference step's lightness
contrastRatio("#18181B", "#FFFFFF"); // 17.7…
```

Out-of-gamut colours keep their lightness and hue; only chroma is lowered.

## Licence

MIT
