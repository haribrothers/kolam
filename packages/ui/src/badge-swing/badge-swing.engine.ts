// The moving badge. Its two sides are the page's own elements, so their words stay sharp and real;
// this moves them in 3D with the strap's physics, and draws everything round them on a canvas in
// front: the woven strap, the clip that goes through the slot, the badge's edge and the light that
// travels over its finish.
import type { BufferGeometry, Mesh, Object3D } from "three";
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import { createLights } from "../../lib/stage-light/stage-light";
import { tokenColor } from "../../system/color";
import { artShare, type BadgePlace, mostLight, over, placeBadge } from "./place";
import { createStrap, type Strap, strapPieces } from "./strap";
import type { BadgeLook } from "./styles";

export type BadgeSettings = BadgeLook & {
  /** The anchor's place, −1 to 1 of half the stage, with the page's direction in it. */
  shift: number;
  paused: boolean;
};

/** What the component and the scene both hold. */
export interface BadgeShared {
  /** There from the first frame. Lengths are in stage heights, from the strap's fixed end. */
  swing?: {
    /** Holds a point of the stage, in px from its top left, or lets go. */
    grab(x: number, y: number): void;
    drag(x: number, y: number): void;
    letGo(): void;
    /** Pushes it one way, −1 to 1, or turns it over. */
    push(x: number, y?: number): void;
    flip(): void;
  };
  /** The side that faces the viewer changed. */
  onSide(back: boolean): void;
}

type Three = [number, number, number];
const cross = (a: Three, b: Three): Three => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Three): Three => {
  const size = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};

const sheenVertex = /* glsl */ `
varying vec2 at;
varying vec3 world;
varying vec3 facing;
varying vec3 across;
varying vec3 upward;
varying float front;
uniform vec2 size;
uniform vec3 ahead;
void main() {
  at = position.xy / size + 0.5;
  world = (modelMatrix * vec4(position, 1.0)).xyz;
  facing = normalize(mat3(modelMatrix) * normal);
  across = normalize(mat3(modelMatrix) * vec3(1.0, 0.0, 0.0));
  front = step(0.0, dot(facing, ahead));
  upward = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;
const sheenFragment = /* glsl */ `
varying vec2 at;
varying vec3 world;
varying vec3 facing;
varying vec3 across;
varying vec3 upward;
uniform vec2 size;
uniform int finish;
uniform float most;
uniform vec4 art;
uniform vec3 tint;
uniform vec3 inks[5];
uniform vec3 key;
uniform float eye;
varying float front;
float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lines(float y) {
  float a = floor(y);
  return mix(grain(vec2(a, 3.0)), grain(vec2(a + 1.0, 3.0)), smoothstep(0.0, 1.0, y - a));
}
vec3 rainbow(float t) {
  t = fract(t) * 5.0;
  int i = int(t);
  float f = smoothstep(0.0, 1.0, fract(t));
  vec3 a = inks[i];
  vec3 b = inks[i == 4 ? 0 : i + 1];
  return mix(a, b, f);
}
void main() {
  vec3 n = normalize(facing);
  // A printed card is never quite flat, so its light bends a little toward the edges.
  vec2 from = at - 0.5;
  n = normalize(n + across * from.x * 0.16 + upward * from.y * 0.12);
  vec3 v = normalize(vec3(0.0, 0.0, eye) - world);
  if (dot(n, v) < 0.0) discard;
  vec3 r = reflect(-v, n);
  vec3 light = vec3(0.0);
  float turned = 1.0 - max(0.0, dot(n, v));
  // The nearer it is to edge-on, the more a clear coat gives back.
  float coat = 0.35 + 0.65 * pow(turned, 1.5);
  if (finish == 0 || finish == 2) {
    // A tall window and a slim one beside it, seen slanting across the coat.
    float slant = r.x + r.y * 0.42;
    float window = smoothstep(0.075, 0.115, slant) * smoothstep(0.335, 0.285, slant);
    float slim = smoothstep(0.375, 0.39, slant) * smoothstep(0.425, 0.41, slant);
    float fade = smoothstep(0.75, 0.0, abs(r.y - 0.12));
    light += tint * (window * 0.62 + slim * 0.5) * fade * (0.55 + 0.45 * coat);
  }
  if (finish == 2) {
    // Foil splits the light: its colour depends on where one stands, so it runs as the badge turns.
    float t = r.x * 1.15 + r.y * 0.8 + at.x * 0.34 + at.y * 0.5;
    float band = 0.6 + 0.4 * sin(t * 15.0);
    // Pulli dots are pressed into it, each at an angle of its own.
    vec2 cell = at * size / (size.x * 0.052);
    vec2 id = floor(cell);
    float dot_ = smoothstep(0.34, 0.26, length(fract(cell) - 0.5));
    float glint = 0.5 + 0.5 * sin((r.x * 9.0 + r.y * 7.0) + grain(id) * 6.283);
    vec3 sheen = rainbow(t);
    light += sheen * (0.42 * band + dot_ * glint * 0.5);
  }
  if (finish == 3) {
    // Brushed across, metal spreads a light up and down into one soft bar that runs along it.
    float fine = lines(at.y * size.y * 1.6) * 0.6 + lines(at.y * size.y * 0.53) * 0.4;
    float bar = exp(-pow((r.x - 0.1) / 0.17, 2.0)) + 0.5 * exp(-pow((r.x + 0.42) / 0.1, 2.0));
    light += tint * (bar * (0.36 + 0.14 * fine) + (fine - 0.5) * 0.05);
  }
  // Held down where the words are, so they can be read at any angle, and free on the picture.
  vec2 in_ = step(art.xy, at) * step(at, art.zw);
  float cap = mix(most, 0.5, in_.x * in_.y * front);
  float peak = max(light.r, max(light.g, light.b));
  light *= cap * (1.0 - exp(-peak * 1.9)) / max(peak, 0.001);
  // Turned from the light, the whole side dims.
  float lit = clamp(dot(n, normalize(key + vec3(0.0, 0.0, 1.4))), 0.0, 1.0);
  float dim = clamp((0.93 - lit) * 0.85, 0.0, 0.5);
  gl_FragColor = vec4(max(light, 0.0), dim);
}`;

const metals = {
  silver: { color: [0.86, 0.87, 0.89], rough: 0.2 },
  graphite: { color: [0.13, 0.135, 0.15], rough: 0.34 },
  brass: { color: [0.83, 0.55, 0.2], rough: 0.22 },
} as const;
const finishes = ["gloss", "matt", "foil", "brushed"] as const;

/** Rows along the strap and points across it. */
const [rows, columns] = [64, 6];
/** How thick the badge is, over its short side. */
const thick = 0.022;

export const createBadge: CreateDrawing<BadgeSettings, BadgeShared> = async (stage, first) => {
  const { scene, camera, renderer, shared, host } = stage;
  const three = await import("three");
  const {
    BufferAttribute,
    BufferGeometry,
    CanvasTexture,
    CatmullRomCurve3,
    Color,
    CustomBlending,
    CylinderGeometry,
    DirectionalLight,
    DoubleSide,
    ExtrudeGeometry,
    Group,
    Matrix4,
    Mesh,
    MeshPhysicalMaterial,
    NeutralToneMapping,
    OneFactor,
    OneMinusSrcAlphaFactor,
    Path,
    RepeatWrapping,
    ShaderMaterial,
    Shape,
    ShapeGeometry,
    SphereGeometry,
    SRGBColorSpace,
    TorusGeometry,
    TubeGeometry,
    Vector3,
  } = three;
  const part = <T extends HTMLElement>(name: string) =>
    host.querySelector<T>(`[data-part="${name}"]`);
  const lights = await createLights(stage);
  renderer.toneMapping = NeutralToneMapping;
  const sun = new DirectionalLight();
  scene.add(sun);

  let settings = first;
  let place: BadgePlace = placeBadge(first);
  /** Px in a stage height, and how much smaller the badge is where the stage is narrow. */
  let [high, narrow] = [1, 1];
  const strap: Strap = createStrap(() => ({
    length: over + place.strap,
    hang: place.clip + (place.height * narrow) / 2,
    gravity: settings.gravity,
    damping: settings.damping,
    stretch: settings.stretch,
    breeze: settings.paused ? 0 : settings.breeze,
  }));

  // The strap: a band of cloth with its weave, its stitched edges and its words painted once.
  const cloth = new MeshPhysicalMaterial({
    side: DoubleSide,
    roughness: 0.82,
    sheen: 0.55,
    sheenRoughness: 0.5,
    metalness: 0,
  });
  const band = new BufferGeometry();
  const corner = (rows + 1) * columns;
  band.setAttribute("position", new BufferAttribute(new Float32Array(corner * 3), 3));
  band.setAttribute("normal", new BufferAttribute(new Float32Array(corner * 3), 3));
  band.setAttribute("uv", new BufferAttribute(new Float32Array(corner * 2), 2));
  const order: number[] = [];
  for (let row = 0; row < rows; row += 1)
    for (let n = 0; n < columns - 1; n += 1) {
      const i = row * columns + n;
      order.push(i, i + columns, i + 1, i + 1, i + columns, i + columns + 1);
    }
  band.setIndex(order);
  const ribbon = new Mesh(band, cloth);
  ribbon.frustumCulled = false;
  scene.add(ribbon);

  const metal = new MeshPhysicalMaterial({ metalness: 1, clearcoat: 0.3 });
  const clip = new Group();
  const hook = new Group();
  scene.add(clip, hook);

  // The badge's two sides as the canvas sees them: they hide what is behind the badge and hold only
  // the light on it. What they add is laid over the page's own elements beneath.
  const sheen = new ShaderMaterial({
    vertexShader: sheenVertex,
    fragmentShader: sheenFragment,
    uniforms: {
      size: { value: { x: 1, y: 1 } },
      finish: { value: 0 },
      most: { value: mostLight },
      tint: { value: new Color(1, 1, 1) },
      inks: { value: Array.from({ length: 5 }, () => new Color()) },
      key: { value: new Vector3() },
      eye: { value: 1 },
      // The part of the front that holds the picture, and which way the front faces.
      art: { value: { x: 0, y: 0.5, z: 1, w: 1 } },
      ahead: { value: new Vector3(0, 0, 1) },
    },
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const edge = new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.4 });
  const body = new Group();
  body.matrixAutoUpdate = false;
  scene.add(body);

  const empty = (group: Object3D) => {
    for (const child of [...group.children]) {
      group.remove(child);
      (child as Mesh<BufferGeometry>).geometry?.dispose();
    }
  };

  /** The strap's cloth: twill, a hem down each side, and its words. */
  const weave = (wide: number, long: number) => {
    const canvas = document.createElement("canvas");
    // One repeat of the words, or a short length of plain cloth.
    const across = 160;
    const pen = canvas.getContext("2d");
    if (!pen) return;
    const font = getComputedStyle(host).fontFamily;
    const words = settings.strapText.trim();
    const letter = `600 ${across * 0.5}px ${font}`;
    pen.font = letter;
    const said = words ? pen.measureText(words).width : 0;
    canvas.width = across;
    canvas.height = Math.max(256, Math.min(2048, Math.round(said + across * 1.7)));
    const color = stage.colorOf(tokenColor(settings.strap));
    const css = `#${color.getHexString(SRGBColorSpace)}`;
    pen.fillStyle = css;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    const shown = { r: 0, g: 0, b: 0 };
    color.getRGB(shown, SRGBColorSpace);
    const bright = shown.r * 0.3 + shown.g * 0.59 + shown.b * 0.11;
    // Twill: short threads that step along as they go, light where they rise.
    const thread = 5;
    for (let y = 0; y < canvas.height; y += thread)
      for (let x = 0; x < across; x += thread) {
        const lift = ((x + y) / thread) % 4 < 2;
        pen.fillStyle = lift ? "white" : "black";
        pen.globalAlpha = lift ? 0.055 : 0.13;
        pen.fillRect(x, y, thread - 1, thread);
      }
    // The hems, turned in and sewn.
    pen.globalAlpha = 0.2;
    pen.fillStyle = "black";
    for (const x of [across * 0.085, across * 0.9]) pen.fillRect(x, 0, 2.5, canvas.height);
    pen.globalAlpha = 0.34;
    pen.fillStyle = "white";
    for (let y = 2; y < canvas.height; y += 14)
      for (const x of [across * 0.05, across * 0.93]) pen.fillRect(x, y, 3, 8);
    pen.globalAlpha = 0.94;
    pen.fillStyle = bright > 0.6 ? "black" : "white";
    pen.translate(across / 2, canvas.height / 2);
    pen.rotate(Math.PI / 2);
    if (words) {
      pen.font = letter;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillText(words, 0, across * 0.02);
    }
    // A pulli dot between one word and the next.
    for (const at of words ? [-0.5, 0.5] : [-0.5, 0, 0.5]) {
      pen.beginPath();
      pen.arc(at * canvas.height, 0, across * (words ? 0.075 : 0.05), 0, Math.PI * 2);
      pen.fill();
    }
    cloth.map?.dispose();
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.wrapT = RepeatWrapping;
    map.anisotropy = 8;
    map.repeat.set(1, long / ((wide * canvas.height) / across));
    cloth.map = map;
    cloth.sheenColor.copy(color).lerp(new Color(1, 1, 1), 0.4);
    cloth.needsUpdate = true;
  };

  /** Where the badge's slot is, from its middle, and its size, in px. */
  const slotOf = (width: number, height: number) => {
    const short = Math.min(width, height);
    return { y: height / 2 - short * 0.085, wide: short * 0.2, tall: short * 0.05 };
  };

  let made = "";
  const build = () => {
    const [width, height] = [place.width * high * narrow, place.height * high * narrow];
    const short = Math.min(width, height);
    const wide = settings.strapWidth * short * 0.17;
    const key = [width, height, wide, settings.badgeRadius].map((n) => n.toFixed(2)).join();
    if (key === made || high < 2) return;
    made = key;
    empty(clip);
    empty(hook);
    empty(body);

    // The badge's outline with the slot cut out of it.
    const slot = slotOf(width, height);
    const round = settings.badgeRadius * short * 0.24 + 1;
    const card = new Shape();
    const [w, h] = [width / 2, height / 2];
    card.moveTo(-w + round, -h);
    card.lineTo(w - round, -h).absarc(w - round, -h + round, round, -Math.PI / 2, 0, false);
    card.lineTo(w, h - round).absarc(w - round, h - round, round, 0, Math.PI / 2, false);
    card.lineTo(-w + round, h).absarc(-w + round, h - round, round, Math.PI / 2, Math.PI, false);
    card.lineTo(-w, -h + round);
    card.absarc(-w + round, -h + round, round, Math.PI, Math.PI * 1.5, false);
    const hole = new Path();
    const [end, half] = [slot.tall / 2, slot.wide / 2 - slot.tall / 2];
    hole.moveTo(-half, slot.y - end);
    hole.absarc(-half, slot.y, end, -Math.PI / 2, Math.PI / 2, true);
    hole.lineTo(half, slot.y + end);
    hole.absarc(half, slot.y, end, Math.PI / 2, -Math.PI / 2, true);
    card.holes.push(hole);
    const deep = short * thick;
    const face = new ShapeGeometry(card, 14);
    const front = new Mesh(face, sheen);
    front.position.z = deep / 2 + 0.2;
    const back = new Mesh(face, sheen);
    back.rotation.y = Math.PI;
    back.position.z = -deep / 2 - 0.2;
    front.renderOrder = back.renderOrder = -2;
    const rim = new Mesh(
      new ExtrudeGeometry(card, { depth: deep, bevelEnabled: false, curveSegments: 14 }),
      [new MeshPhysicalMaterial({ visible: false }), edge],
    );
    rim.position.z = -deep / 2;
    rim.renderOrder = -1;
    body.add(front, back, rim);
    sheen.uniforms.size = { value: { x: width, y: height } };

    // The metal end of the strap, a swivel under it, a ring, and the hook through the slot.
    const drop = place.clip * high;
    const plate = new Shape();
    const [cw, ch, cr] = [wide * 0.57, Math.max(wide * 0.5, drop * 0.2), wide * 0.1];
    plate.moveTo(-cw + cr, 0);
    plate.lineTo(cw - cr, 0).absarc(cw - cr, cr, cr, -Math.PI / 2, 0, false);
    plate.lineTo(cw, ch - cr).absarc(cw - cr, ch - cr, cr, 0, Math.PI / 2, false);
    plate.lineTo(-cw + cr, ch).absarc(-cw + cr, ch - cr, cr, Math.PI / 2, Math.PI, false);
    plate.lineTo(-cw, cr).absarc(-cw + cr, cr, cr, Math.PI, Math.PI * 1.5, false);
    const bevel = wide * 0.035;
    const sleeve = new ExtrudeGeometry(plate, {
      depth: wide * 0.13,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 8,
    });
    sleeve.translate(0, 0, -wide * 0.065);
    clip.add(new Mesh(sleeve, metal));
    // Two rivets, like dots.
    for (const x of [-0.5, 0.5]) {
      const rivet = new SphereGeometry(wide * 0.055, 16, 8);
      rivet.scale(1, 1, 0.5);
      rivet.translate(x * cw, ch / 2, wide * 0.1);
      clip.add(new Mesh(rivet, metal));
    }
    const bar = Math.min(drop * 0.075, short * 0.017);
    const ring = drop * 0.17;
    const loop = new TorusGeometry(ring, bar * 0.8, 14, 40);
    loop.translate(0, -ring * 0.55, 0);
    hook.add(new Mesh(loop, metal));
    const neck = new CylinderGeometry(bar * 1.35, bar * 1.7, ring * 0.8, 24);
    neck.translate(0, -ring * 1.9, 0);
    hook.add(new Mesh(neck, metal));
    // The hook itself is seen from the side: down in front of the badge, through the slot, up behind.
    const top = -ring * 2.2;
    const foot = -drop - (height / 2 - slot.y) - bar * 0.4;
    const reach = Math.max(deep * 1.4, bar * 2.6);
    const middle = (top + foot) / 2;
    const way = new CatmullRomCurve3(
      [
        [0, top, 0],
        [0, top - reach * 0.45, reach * 0.8],
        [0, middle, reach],
        [0, foot + reach * 0.55, reach * 0.82],
        [0, foot, 0],
        [0, foot + reach * 0.55, -reach * 0.82],
        [0, middle, -reach],
        [0, top - reach * 0.45, -reach * 0.8],
      ].map((point) => new Vector3(point[0], point[1], point[2])),
      true,
      "centripetal",
    );
    hook.add(new Mesh(new TubeGeometry(way, 72, bar, 14, true), metal));
    // Its spring gate: a thicker sleeve on the front leg, which the thumb pushes.
    const gate = new CylinderGeometry(bar * 1.42, bar * 1.42, (top - foot) * 0.3, 20);
    gate.translate(0, middle + (top - foot) * 0.04, reach);
    hook.add(new Mesh(gate, metal));
    weave(wide, (over + place.strap) * high);
  };

  let side = 0;
  const pointAt = (list: Float64Array, i: number): Three => {
    const n = Math.min(strapPieces, Math.max(0, i)) * 3;
    return [list[n] ?? 0, list[n + 1] ?? 0, list[n + 2] ?? 0];
  };
  /** A point on the strap's smooth line, from 0 at its fixed end to 1 at the clip. */
  const along = (share: number): Three => {
    const place_ = Math.min(0.99999, Math.max(0, share)) * strapPieces;
    const i = Math.floor(place_);
    const t = place_ - i;
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((n) => pointAt(strap.points, n)) as [
      Three,
      Three,
      Three,
      Three,
    ];
    return [0, 1, 2].map((k) => {
      const [p, q, r, s] = [a[k] ?? 0, b[k] ?? 0, c[k] ?? 0, d[k] ?? 0];
      return (
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - s) * t * t +
          (3 * q - p - 3 * r + s) * t ** 3)
      );
    }) as Three;
  };

  /** Lays the band along the strap's line, turning with it and with its twist. */
  const lay = (from: Three, wide: number) => {
    // Inside the metal that closes its end the cloth is flat and has all of its twist.
    const held = (wide * 0.7) / ((over + place.strap) * high);
    const position = band.getAttribute("position");
    const normal = band.getAttribute("normal");
    const uv = band.getAttribute("uv");
    let across: Three = [1, 0, 0];
    let [end, down, out]: [Three, Three, Three] = [
      [0, 0, 0],
      [0, -1, 0],
      [0, 0, 1],
    ];
    for (let row = 0; row <= rows; row += 1) {
      const share = row / rows;
      const at = along(share);
      const [p, q] = [along(share - 0.02), along(share + 0.02)];
      const t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      // Carried along the line without turning, then twisted by its share of the badge's turn.
      const straight = across[0] * t[0] + across[1] * t[1] + across[2] * t[2];
      across = unit([
        across[0] - t[0] * straight,
        across[1] - t[1] * straight,
        across[2] - t[2] * straight,
      ]);
      const other = cross(t, across);
      const turn = -strap.twist * Math.min(1, share / (1 - held)) ** 1.4;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const wide_ = across.map((v, k) => v * c + (other[k] ?? 0) * s) as Three;
      const n = cross(wide_, t).map((v) => -v) as Three;
      const facing = n[2] < 0 && share < 0.01 ? -1 : 1;
      // Cloth under tension cups a little, more where the strap turns.
      const cup =
        wide * (0.05 + 0.1 * Math.min(1, Math.abs(turn))) * Math.min(1, (1 - share) / held);
      for (let i = 0; i < columns; i += 1) {
        const x = (i / (columns - 1)) * 2 - 1;
        const v = row * columns + i;
        const bow = cup * (1 - x * x) * facing;
        position.setXYZ(
          v,
          from[0] + at[0] * high + ((wide_[0] * wide) / 2) * x + n[0] * bow,
          from[1] + at[1] * high + ((wide_[1] * wide) / 2) * x + n[1] * bow,
          from[2] + at[2] * high + ((wide_[2] * wide) / 2) * x + n[2] * bow,
        );
        const lean = ((4 * cup) / wide) * x;
        const [nx, ny, nz] = unit([
          n[0] + wide_[0] * lean,
          n[1] + wide_[1] * lean,
          n[2] + wide_[2] * lean,
        ]);
        normal.setXYZ(v, nx, ny, nz);
        uv.setXY(v, (x + 1) / 2, 1 - share);
      }
      [end, down, out] = [at, t, n];
      if (row === rows) across = wide_;
    }
    position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true;
    return { end, down, across, out };
  };

  const basis = new Matrix4();
  const [mx, my, mz] = [new Vector3(), new Vector3(), new Vector3()];
  const stand = (group: Object3D, x: Three, y: Three, z: Three, at: Three) => {
    basis.makeBasis(mx.set(...x), my.set(...y), mz.set(...z)).setPosition(at[0], at[1], at[2]);
    group.matrixAutoUpdate = false;
    group.matrix.copy(basis);
  };

  /** From px on the stage to the strap's own measure, on the plane the badge hangs in. */
  const toStrap = (x: number, y: number) => ({
    x: (x - stage.width / 2 - settings.shift * (stage.width / 2)) / high,
    y: -y / high - over,
  });
  let grip = { x: 0, y: 0 };
  let way = 1;

  const measure = () => {
    high = stage.height;
    // On a narrow stage the badge is smaller, so all of it shows.
    narrow = Math.min(1, (stage.width * 0.84) / (place.width * high));
    const eye = high * 1.9;
    camera.fov = (Math.atan(high / 2 / eye) * 360) / Math.PI;
    camera.near = eye * 0.1;
    camera.far = eye * 3;
    camera.position.set(0, 0, eye);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    sheen.uniforms.eye = { value: eye };
    part("scene")?.style.setProperty("perspective", `${eye.toFixed(1)}px`);
    build();
  };

  const kick = () => settings.swing * 2.4;
  let dropped = false;

  shared.swing = {
    grab(x, y) {
      const at = toStrap(x, y);
      grip = { x: strap.badge.x - at.x, y: strap.badge.y - at.y };
      strap.hold({ ...strap.badge, x: strap.badge.x, y: strap.badge.y, z: 0.03 });
      stage.wake();
    },
    drag(x, y) {
      const at = toStrap(x, y);
      strap.hold({ x: at.x + grip.x, y: at.y + grip.y, z: 0.05 });
      stage.wake();
    },
    letGo() {
      strap.hold(undefined);
      stage.wake();
    },
    push(x, y = 0) {
      const by = x || way;
      if (!x) way = -way;
      strap.push(by * kick(), y * kick(), 0.12 * kick(), by * 1.4 * settings.swing);
      stage.wake();
    },
    flip() {
      strap.flip();
      strap.push(way * 0.12, 0.1);
      stage.wake();
    },
  };

  return {
    update(next) {
      const words =
        [next.strap, next.strapText].join() !== [settings.strap, settings.strapText].join();
      settings = next;
      place = placeBadge(next);
      lights.set(next.light, 1);
      const { color, rough } = metals[next.metal];
      metal.color.setRGB(color[0], color[1], color[2]);
      metal.roughness = rough;
      edge.color
        .copy(stage.colorOf("var(--surface)"))
        .lerp(stage.colorOf("var(--foreground)"), 0.18);
      sheen.uniforms.art = {
        value:
          next.orientation === "landscape"
            ? { x: 0, y: 0, z: artShare.landscape, w: 1 }
            : { x: 0, y: 1 - artShare.portrait, z: 1, w: 1 },
      };
      sheen.uniforms.finish = { value: finishes.indexOf(next.finish) };
      sheen.uniforms.inks = {
        value: [1, 2, 3, 4, 5].map((n) => {
          // Laid straight over the page, so it is added in the page's own terms.
          const ink = stage.colorOf(`var(--chart-${n}, var(--accent))`);
          return ink.convertLinearToSRGB();
        }),
      };
      if (words) made = "";
      // The theme may have changed under the same settings, and the cloth is dyed in its colour.
      if (made)
        weave(
          settings.strapWidth * Math.min(place.width, place.height) * high * narrow * 0.17,
          (over + place.strap) * high,
        );
      measure();
    },
    resize: measure,
    frame(seconds) {
      let moving = lights.move(seconds);
      if (!dropped) {
        dropped = true;
        strap.raise(0.2 * settings.swing);
      }
      if (strap.step(seconds)) moving = true;

      const from: Three = [(settings.shift * stage.width) / 2, high / 2 + over * high, 0];
      const wide = settings.strapWidth * Math.min(place.width, place.height) * high * narrow * 0.17;
      const { end, down, across, out } = lay(from, wide);
      const at: Three = [
        from[0] + strap.badge.x * high,
        from[1] + strap.badge.y * high,
        from[2] + strap.badge.z * high,
      ];
      const tip: Three = [
        from[0] + end[0] * high,
        from[1] + end[1] * high,
        from[2] + end[2] * high,
      ];
      const back = down.map((v) => -v) as Three;
      stand(clip, across, back, out, tip);

      // The badge's own axes: up toward the clip, and its face turned about that.
      const up = unit([tip[0] - at[0], tip[1] - at[1], tip[2] - at[2]]);
      const toward: Three = [-up[2] * up[0], -up[2] * up[1], 1 - up[2] * up[2]];
      const flat = unit(toward);
      const beside = cross(up, flat);
      const [cos, sin] = [Math.cos(strap.turn), Math.sin(strap.turn)];
      const n = unit(flat.map((v, k) => v * cos + (beside[k] ?? 0) * sin) as Three);
      const right = cross(up, n);
      stand(body, right, up, n, at);
      stand(hook, right, up, n, tip);

      const css = [
        [right[0], -right[1], right[2], 0],
        [-up[0], up[1], -up[2], 0],
        [n[0], -n[1], n[2], 0],
        [at[0], -at[1], at[2], 1],
      ]
        .flat()
        .map((v) => v.toFixed(5))
        .join();
      const [badge, shadow] = [part("badge"), part("shadow")];
      if (badge) {
        badge.style.transform = `translate(-50%, -50%) matrix3d(${css})`;
        badge.toggleAttribute("data-moving", moving);
      }
      // Its shadow falls on the wall behind, away from the light, and spreads as it comes forward.
      if (shadow) {
        const cast = high * 0.035;
        const spread = 1 + strap.badge.z * 0.5;
        shadow.style.transform = `translate(-50%, -50%) translate(${(at[0] - lights.from.x * cast).toFixed(1)}px, ${(-at[1] + cast).toFixed(1)}px) rotate(${(-strap.lean).toFixed(4)}rad) scale(${(spread * Math.max(0.12, Math.abs(cos))).toFixed(3)}, ${spread.toFixed(3)})`;
      }
      const now = ((strap.side % 2) + 2) % 2;
      if (now !== side) {
        side = now;
        shared.onSide(side === 1);
      }
      sun.position.copy(lights.from).multiplyScalar(high);
      sun.color.copy(lights.tint);
      sun.intensity = lights.power;
      sheen.uniforms.ahead = { value: new Vector3(n[0], n[1], n[2]) };
      sheen.uniforms.key = { value: lights.from };
      sheen.uniforms.tint = { value: lights.tint };
      return moving;
    },
    release() {
      shared.swing = undefined;
      lights.release();
      cloth.map?.dispose();
    },
  };
};
