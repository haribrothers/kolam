// The moving badge. Its two sides are the page's own elements, so their words stay sharp and real;
// this moves them in 3D with the strap's physics, and draws everything round them on a canvas in
// front: the woven strap, the clip that goes through the slot, the badge's edge and the light that
// travels over its finish.
import type { BufferGeometry, Mesh, Object3D } from "three";
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import { createLights } from "../../lib/stage-light/stage-light";
import { tokenColor } from "../../system/color";
import { createStrap, type Strap, strapPieces } from "./badge-swing-strap.engine";
import type { BadgeLook, BadgePlace } from "./styles";

export type BadgeSettings = BadgeLook & {
  /** Where it hangs, in stage heights. */
  place: BadgePlace;
  /** Which way the anchor is from the middle, −1 to 1, with the page's direction in it. */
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
/** `a` with `by` times `b` added. */
const add = (a: Three, b: Three, by: number): Three => [
  a[0] + b[0] * by,
  a[1] + b[1] * by,
  a[2] + b[2] * by,
];
const unit = (a: Three): Three => {
  const size = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};

/** What the vertex shader hands on to the other one. */
const handed = /* glsl */ `
varying vec2 at;
varying vec3 world, facing, across, upward;
varying float front;
uniform vec2 size;`;
const sheenVertex = /* glsl */ `${handed}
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
// Notes on the shader, kept out of its text since that text is part of what an app loads. A printed
// card is never quite flat, so its light bends a little toward the edges, and the nearer it is to
// edge-on the more a clear coat gives back. Gloss shows a tall window and a slim one beside it,
// slanting across the coat. Foil splits the light: its colour depends on where one stands, so it
// runs as the badge turns, and the pulli dots pressed into it each have an angle of their own.
// Brushed metal spreads a light up and down into one soft bar. All of it is held down where the
// words are, so they can be read at any angle, and freer on the picture. Turned from the light, the
// whole side dims.
const sheenFragment = /* glsl */ `${handed}
uniform int finish;
uniform float most, eye;
uniform vec4 art;
uniform vec3 tint, key, inks[5];
float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lines(float y) {
  float a = floor(y);
  return mix(grain(vec2(a, 3.0)), grain(vec2(a + 1.0, 3.0)), smoothstep(0.0, 1.0, y - a));
}
vec3 rainbow(float t) {
  t = fract(t) * 5.0;
  int i = int(t);
  return mix(inks[i], inks[i == 4 ? 0 : i + 1], smoothstep(0.0, 1.0, fract(t)));
}
void main() {
  vec3 n = normalize(facing);
  vec2 from = at - 0.5;
  n = normalize(n + across * from.x * 0.16 + upward * from.y * 0.12);
  vec3 v = normalize(vec3(0.0, 0.0, eye) - world);
  if (dot(n, v) < 0.0) discard;
  vec3 r = reflect(-v, n);
  vec3 light = vec3(0.0);
  float coat = 0.35 + 0.65 * pow(1.0 - max(0.0, dot(n, v)), 1.5);
  if (finish == 0 || finish == 2) {
    float slant = r.x + r.y * 0.42;
    float window = smoothstep(0.075, 0.115, slant) * smoothstep(0.335, 0.285, slant);
    float slim = smoothstep(0.375, 0.39, slant) * smoothstep(0.425, 0.41, slant);
    float fade = smoothstep(0.75, 0.0, abs(r.y - 0.12));
    light += tint * (window * 0.62 + slim * 0.5) * fade * (0.55 + 0.45 * coat);
  }
  if (finish == 2) {
    float t = r.x * 1.15 + r.y * 0.8 + at.x * 0.34 + at.y * 0.5;
    float band = 0.6 + 0.4 * sin(t * 15.0);
    vec2 cell = at * size / (size.x * 0.052);
    vec2 id = floor(cell);
    float dot_ = smoothstep(0.34, 0.26, length(fract(cell) - 0.5));
    float glint = 0.5 + 0.5 * sin((r.x * 9.0 + r.y * 7.0) + grain(id) * 6.283);
    light += rainbow(t) * (0.42 * band + dot_ * glint * 0.5);
  }
  if (finish == 3) {
    float fine = lines(at.y * size.y * 1.6) * 0.6 + lines(at.y * size.y * 0.53) * 0.4;
    float bar = exp(-pow((r.x - 0.1) / 0.17, 2.0)) + 0.5 * exp(-pow((r.x + 0.42) / 0.1, 2.0));
    light += tint * (bar * (0.36 + 0.14 * fine) + (fine - 0.5) * 0.05);
  }
  vec2 in_ = step(art.xy, at) * step(at, art.zw);
  float cap = mix(most, 0.5, in_.x * in_.y * front);
  float peak = max(light.r, max(light.g, light.b));
  light *= cap * (1.0 - exp(-peak * 1.9)) / max(peak, 0.001);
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
  const { Color: Ink } = three;
  const part = <T extends HTMLElement>(name: string) =>
    host.querySelector<T>(`[data-part="${name}"]`);
  const lights = await createLights(stage);
  renderer.toneMapping = three.NeutralToneMapping;
  const sun = new three.DirectionalLight();
  scene.add(sun);

  let settings = first;
  let place = first.place;
  /** Px in a stage height, and how much smaller the badge is where the stage is narrow. */
  let [high, narrow] = [1, 1];
  const strap: Strap = createStrap(() => ({
    length: place.over + place.strap,
    hang: place.clip + (place.height * narrow) / 2,
    gravity: settings.gravity,
    damping: settings.damping,
    stretch: settings.stretch,
    breeze: settings.paused ? 0 : settings.breeze,
  }));

  // The strap: a band of cloth with its weave, its stitched edges and its words painted once.
  const cloth = new three.MeshPhysicalMaterial({
    side: three.DoubleSide,
    roughness: 0.82,
    sheen: 0.55,
    sheenRoughness: 0.5,
    metalness: 0,
  });
  const band = new three.BufferGeometry();
  const corner = (rows + 1) * columns;
  band.setAttribute("position", new three.BufferAttribute(new Float32Array(corner * 3), 3));
  band.setAttribute("normal", new three.BufferAttribute(new Float32Array(corner * 3), 3));
  band.setAttribute("uv", new three.BufferAttribute(new Float32Array(corner * 2), 2));
  const order: number[] = [];
  for (let row = 0; row < rows; row += 1)
    for (let n = 0; n < columns - 1; n += 1) {
      const i = row * columns + n;
      order.push(i, i + columns, i + 1, i + 1, i + columns, i + columns + 1);
    }
  band.setIndex(order);
  const ribbon = new three.Mesh(band, cloth);
  ribbon.frustumCulled = false;
  scene.add(ribbon);

  const metal = new three.MeshPhysicalMaterial({ metalness: 1, clearcoat: 0.3 });
  const clip = new three.Group();
  const hook = new three.Group();
  scene.add(clip, hook);

  // The badge's two sides as the canvas sees them: they hide what is behind the badge and hold only
  // the light on it. What they add is laid over the page's own elements beneath.
  const sheen = new three.ShaderMaterial({
    vertexShader: sheenVertex,
    fragmentShader: sheenFragment,
    uniforms: {
      size: { value: { x: 1, y: 1 } },
      finish: { value: 0 },
      most: { value: place.most },
      tint: { value: new Ink(1, 1, 1) },
      inks: { value: Array.from({ length: 5 }, () => new Ink()) },
      key: { value: new three.Vector3() },
      eye: { value: 1 },
      // The part of the front that holds the picture, and which way the front faces.
      art: { value: { x: 0, y: 0.5, z: 1, w: 1 } },
      ahead: { value: new three.Vector3(0, 0, 1) },
    },
    blending: three.CustomBlending,
    blendSrc: three.OneFactor,
    blendDst: three.OneMinusSrcAlphaFactor,
  });
  const edge = new three.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.4 });
  const body = new three.Group();
  scene.add(body);

  const empty = (group: Object3D) => {
    for (const child of [...group.children]) {
      group.remove(child);
      (child as Mesh<BufferGeometry>).geometry?.dispose();
    }
  };

  /** The strap's width, in px. */
  const strapWide = () =>
    settings.strapWidth * Math.min(place.width, place.height) * high * narrow * 0.17;

  /** The strap's cloth: twill, a hem down each side, and its words. */
  const weave = () => {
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
    const css = `#${color.getHexString(three.SRGBColorSpace)}`;
    pen.fillStyle = css;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    const shown = { r: 0, g: 0, b: 0 };
    color.getRGB(shown, three.SRGBColorSpace);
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
    const map = new three.CanvasTexture(canvas);
    map.colorSpace = three.SRGBColorSpace;
    map.wrapT = three.RepeatWrapping;
    map.anisotropy = 8;
    map.repeat.set(1, ((place.over + place.strap) * high * across) / (strapWide() * canvas.height));
    cloth.map = map;
    cloth.sheenColor.copy(color).lerp(new Ink(1, 1, 1), 0.4);
    cloth.needsUpdate = true;
  };

  /** An outline with round corners, as wide on both sides of the middle. */
  const rounded = (half: number, low: number, high: number, corner: number) => {
    const shape = new three.Shape();
    const [x, bottom, top] = [half - corner, low + corner, high - corner];
    [
      [x, bottom],
      [x, top],
      [-x, top],
      [-x, bottom],
    ].forEach(([cx = 0, cy = 0], i) => {
      shape.absarc(cx, cy, corner, (i - 1) * (Math.PI / 2), i * (Math.PI / 2), false);
    });
    return shape.closePath() as typeof shape;
  };

  let made = "";
  const build = () => {
    const [width, height] = [place.width * high * narrow, place.height * high * narrow];
    const short = Math.min(width, height);
    const wide = strapWide();
    const key = [width, height, wide, settings.badgeRadius].map((n) => n.toFixed(2)).join();
    if (key === made || high < 2) return;
    made = key;
    empty(clip);
    empty(hook);
    empty(body);

    // The badge's outline, with a slot cut out of it below its top edge.
    const slot = height / 2 - short * 0.085;
    const round = settings.badgeRadius * short * 0.24 + 1;
    const card = rounded(width / 2, -height / 2, height / 2, round);
    const hole = new three.Path();
    const [end, half] = [short * 0.025, short * 0.075];
    hole.moveTo(-half, slot - end);
    hole.absarc(-half, slot, end, -Math.PI / 2, Math.PI / 2, true);
    hole.lineTo(half, slot + end);
    hole.absarc(half, slot, end, Math.PI / 2, -Math.PI / 2, true);
    card.holes.push(hole);
    const deep = short * thick;
    const face = new three.ShapeGeometry(card, 14);
    const front = new three.Mesh(face, sheen);
    front.position.z = deep / 2 + 0.2;
    const back = new three.Mesh(face, sheen);
    back.rotation.y = Math.PI;
    back.position.z = -deep / 2 - 0.2;
    front.renderOrder = back.renderOrder = -2;
    const rim = new three.Mesh(
      new three.ExtrudeGeometry(card, { depth: deep, bevelEnabled: false, curveSegments: 14 }),
      [new three.MeshPhysicalMaterial({ visible: false }), edge],
    );
    rim.position.z = -deep / 2;
    rim.renderOrder = -1;
    body.add(front, back, rim);
    sheen.uniforms.size = { value: { x: width, y: height } };

    // The metal end of the strap, a swivel under it, a ring, and the hook through the slot.
    const drop = place.clip * high;
    const [cw, ch] = [wide * 0.57, Math.max(wide * 0.5, drop * 0.2)];
    const plate = rounded(cw, 0, ch, wide * 0.1);
    const bevel = wide * 0.035;
    const sleeve = new three.ExtrudeGeometry(plate, {
      depth: wide * 0.13,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 8,
    });
    sleeve.translate(0, 0, -wide * 0.065);
    clip.add(new three.Mesh(sleeve, metal));
    // Two rivets, like dots.
    for (const x of [-0.5, 0.5]) {
      const rivet = new three.SphereGeometry(wide * 0.055, 16, 8);
      rivet.scale(1, 1, 0.5);
      rivet.translate(x * cw, ch / 2, wide * 0.1);
      clip.add(new three.Mesh(rivet, metal));
    }
    const bar = Math.min(drop * 0.075, short * 0.017);
    const ring = drop * 0.17;
    const loop = new three.TorusGeometry(ring, bar * 0.8, 14, 40);
    loop.translate(0, -ring * 0.55, 0);
    hook.add(new three.Mesh(loop, metal));
    const neck = new three.CylinderGeometry(bar * 1.35, bar * 1.7, ring * 0.8, 24);
    neck.translate(0, -ring * 1.9, 0);
    hook.add(new three.Mesh(neck, metal));
    // The hook itself is seen from the side: down in front of the badge, through the slot, up behind.
    const top = -ring * 2.2;
    const foot = -drop - (height / 2 - slot) - bar * 0.4;
    const reach = Math.max(deep * 1.4, bar * 2.6);
    const middle = (top + foot) / 2;
    const way = new three.CatmullRomCurve3(
      [
        [top, 0],
        [top - reach * 0.45, reach * 0.8],
        [middle, reach],
        [foot + reach * 0.55, reach * 0.82],
        [foot, 0],
        [foot + reach * 0.55, -reach * 0.82],
        [middle, -reach],
        [top - reach * 0.45, -reach * 0.8],
      ].map(([y, z]) => new three.Vector3(0, y, z)),
      true,
      "centripetal",
    );
    hook.add(new three.Mesh(new three.TubeGeometry(way, 72, bar, 14, true), metal));
    // Its spring gate: a thicker sleeve on the front leg, which the thumb pushes.
    const gate = new three.CylinderGeometry(bar * 1.42, bar * 1.42, (top - foot) * 0.3, 20);
    gate.translate(0, middle + (top - foot) * 0.04, reach);
    hook.add(new three.Mesh(gate, metal));
    weave();
  };

  let side = 0;
  const line = new three.CatmullRomCurve3(
    Array.from({ length: strapPieces + 1 }, () => new three.Vector3()),
    false,
    "catmullrom",
  );
  /** A point on the strap's smooth line, from 0 at its fixed end to 1 at the clip. */
  const along = (share: number) =>
    line.getPoint(Math.min(1, Math.max(0, share))).toArray() as Three;

  /** Lays the band along the strap's line, turning with it and with its twist. */
  const lay = (from: Three, wide: number) => {
    // Inside the metal that closes its end the cloth is flat and has all of its twist.
    const held = (wide * 0.7) / ((place.over + place.strap) * high);
    const position = band.getAttribute("position");
    const normal = band.getAttribute("normal");
    const uv = band.getAttribute("uv");
    line.points.forEach((point, i) => {
      point.fromArray(strap.points, i * 3);
    });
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
      const t = unit(add(q, p, -1));
      // Carried along the line without turning, then twisted by its share of the badge's turn.
      const straight = across[0] * t[0] + across[1] * t[1] + across[2] * t[2];
      across = unit(add(across, t, -straight));
      const other = cross(t, across);
      const turn = -strap.twist * Math.min(1, share / (1 - held)) ** 1.4;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const wide_ = add(add([0, 0, 0], across, c), other, s);
      const n = cross(wide_, t).map((v) => -v) as Three;
      const facing = n[2] < 0 && share < 0.01 ? -1 : 1;
      // Cloth under tension cups a little, more where the strap turns.
      const cup =
        wide * (0.05 + 0.1 * Math.min(1, Math.abs(turn))) * Math.min(1, (1 - share) / held);
      const middle = add(from, at, high);
      for (let i = 0; i < columns; i += 1) {
        const x = (i / (columns - 1)) * 2 - 1;
        const v = row * columns + i;
        const bow = cup * (1 - x * x) * facing;
        position.setXYZ(v, ...add(add(middle, wide_, (wide / 2) * x), n, bow));
        normal.setXYZ(v, ...unit(add(n, wide_, ((4 * cup) / wide) * x)));
        uv.setXY(v, (x + 1) / 2, 1 - share);
      }
      [end, down, out] = [at, t, n];
      if (row === rows) across = wide_;
    }
    position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true;
    return { end, down, across, out };
  };

  const vector = (at: Three) => new three.Vector3(...at);
  const stand = (group: Object3D, x: Three, y: Three, z: Three, at: Three) => {
    group.matrixAutoUpdate = false;
    group.matrix.makeBasis(vector(x), vector(y), vector(z)).setPosition(vector(at));
  };

  /** How far it hangs from the middle, in px: a quarter of the stage, or as far as it has room. */
  const aside = () =>
    settings.shift *
    Math.max(0, Math.min(stage.width / 4, stage.width * 0.48 - (place.width * high * narrow) / 2));

  /** From px on the stage to the strap's own measure, on the plane the badge hangs in. */
  const toStrap = (x: number, y: number) => ({
    x: (x - stage.width / 2 - aside()) / high,
    y: -y / high - place.over,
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
      this.drag(x, y);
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
      settings = next;
      place = next.place;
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
            ? { x: 0, y: 0, z: place.art, w: 1 }
            : { x: 0, y: 1 - place.art, z: 1, w: 1 },
      };
      sheen.uniforms.finish = { value: finishes.indexOf(next.finish) };
      sheen.uniforms.inks = {
        value: [1, 2, 3, 4, 5].map((n) => {
          // Laid straight over the page, so it is added in the page's own terms.
          const ink = stage.colorOf(`var(--chart-${n}, var(--accent))`);
          return ink.convertLinearToSRGB();
        }),
      };
      // The theme may have changed under the same settings, and the cloth is dyed in its colour, so
      // it is all made again: a few small shapes and one strip of cloth.
      made = "";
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

      const from: Three = [aside(), high / 2 + place.over * high, 0];
      const wide = strapWide();
      const { end, down, across, out } = lay(from, wide);
      const { x, y, z } = strap.badge;
      const at = add(from, [x, y, z], high);
      const tip = add(from, end, high);
      const back = down.map((v) => -v) as Three;
      stand(clip, across, back, out, tip);

      // The badge's own axes: up toward the clip, and its face turned about that.
      const up = unit(add(tip, at, -1));
      const flat = unit(add([0, 0, 1], up, -up[2]));
      const beside = cross(up, flat);
      const [cos, sin] = [Math.cos(strap.turn), Math.sin(strap.turn)];
      const n = add(add([0, 0, 0], flat, cos), beside, sin);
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
        const spread = 1 + z * 0.5;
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
      sheen.uniforms.ahead = { value: vector(n) };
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
