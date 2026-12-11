// Still pictures of the looks showcase's shader backgrounds, for the background picker. The
// shaders draw fixed scenes (molten metal, a lit wave field, coloured blinds) that don't follow the
// theme, so their stills keep the shaders' own colours. Blobs follows the theme's chart colours.

export const shaderThumbnails = {
  molten:
    "radial-gradient(closest-side at 30% 40%, #ffdca0, #ff7828 40%, transparent 75%), radial-gradient(closest-side at 72% 66%, #fff4d2, #e65014 40%, transparent 80%), #0b0604",
  waves:
    "repeating-radial-gradient(ellipse 60% 120% at 50% 110%, transparent 0 5px, rgb(224 80 42 / 0.3) 7px, rgb(255 255 255 / 0.7) 8px, transparent 10px 13px), linear-gradient(180deg, #f6efe9, #f0d9cf 45%, #d9c7e8)",
  blinds:
    "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.3) 0, rgb(255 255 255 / 0.04) 4px, rgb(0 0 0 / 0.25) 8px), linear-gradient(115deg, #ff7a45, #d6409f 45%, #5b4bdb)",
} as const;
