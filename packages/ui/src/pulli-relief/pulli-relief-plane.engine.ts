// What the surfaces that lie on a plane share; the sea has a horizon of its own instead.

/** `lie()` is the place on the plane behind c, laid back and tipped, with the air it is seen through. */
export const lieKit = `vec2 lie() {
  float depth = 1.0 / max(1.0 - (uView.x * 1.25 + uView.y) * (c.y + 0.1) - uView.z * c.x, 0.12);
  air = exp(-max(0.0, depth - 1.0) * uView.w * 0.9);
  return vec2(c.x * depth, (c.y + 0.1) * depth - 0.1);
}
`;

/** For a surface with a height at each place, lit from one side: cloth and the pond. */
export const planeKit = `${lieKit}
float heightAt(vec2 q);
vec2 dipAt(vec2 q, float h) {
  float e = 0.5 * uGrid.y / uResolution.y / size + 0.004;
  return turned(uMove.x) * vec2(heightAt(q + vec2(e, 0)) - h, heightAt(q + vec2(0, e)) - h) / e * uShape.y + slope * 1.2;
}
float gleam(vec3 n, vec3 lamp) { return pow(max(dot(n, normalize(lamp + vec3(0, 0, 1))), 0.0), 26.0); }
float broad(vec2 q) { return noise(q * 0.75 + 20.0 - uTime * 0.02); }
void settle(float h) {
  tone -= (0.04 + 0.4 * (uView.w - 0.5)) * (1.0 - h);
  tone = tone * air + (uMore.x - 1.0) * 0.45;
}
`;
