// The globe in WebGL. Dots, points and arcs are each drawn in one go, and the graphics card works
// out what faces the viewer, so a turn of the globe costs two numbers.
import type { InstancedBufferGeometry as Instanced, Mesh as MeshType } from "three";
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import { tokenMs } from "../../system/spring-curve";
import { arcLift, directionOf, dotsApart, spreadDots } from "./pulli-globe-land.engine";
import type { GlobeLook, GlobeView } from "./styles";

/** What every part starts with: the turn of the ball, and what the ball hides. */
const shared = /* glsl */ `
uniform vec2 uFace;
uniform float uAway;
uniform float uFar;
vec3 turned(vec3 p) {
  float c = cos(uFace.x);
  float s = sin(uFace.x);
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
  c = cos(uFace.y);
  s = sin(uFace.y);
  p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c);
  return p;
}
vec4 seen(vec3 p) {
  return projectionMatrix * vec4(p.xy, p.z - uAway, 1.0);
}
// 1 where a place on the ball faces the viewer, −1 where it faces away, 0 at the edge.
float facing(vec3 n) {
  return dot(n, normalize(vec3(0.0, 0.0, uAway) - n));
}
// How much shows of a place on the ball: less near its edge, and little of the far side.
float shows(vec3 n) {
  float f = facing(n);
  return f > 0.0 ? smoothstep(0.0, 0.5, f) : uFar * smoothstep(0.0, 0.5, -f);
}
// A flat place on the ball, by its middle and how far along it is.
vec3 lying(vec3 n, vec2 by) {
  vec3 along = normalize(cross(abs(n.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n));
  return n + along * by.x + cross(n, along) * by.y;
}`;

const dotVertex = /* glsl */ `${shared}
attribute vec4 aDot;
uniform float uSize;
uniform float uSea;
uniform float uEnter;
varying vec2 vAt;
varying float vInk;
void main() {
  vAt = position.xy * 2.6;
  // They swell into place from the north, as if the ball were dusted.
  float come = smoothstep(0.0, 0.3, uEnter * 1.3 - (0.5 - aDot.y * 0.5));
  vec3 n = turned(aDot.xyz);
  vInk = shows(n) * mix(uSea, 1.0, aDot.w) * come;
  gl_Position = seen(turned(lying(aDot.xyz, vAt * uSize * mix(0.2, 1.0, come))));
}`;
const dotFragment = /* glsl */ `
uniform vec3 uInk;
varying vec2 vAt;
varying float vInk;
void main() {
  float edge = length(vAt) - 1.0;
  float alpha = clamp(0.5 - edge / max(fwidth(edge), 1e-5), 0.0, 1.0) * vInk;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uInk, alpha);
  #include <colorspace_fragment>
}`;

const pointVertex = /* glsl */ `${shared}
attribute vec4 aPoint;
attribute float aGrow;
uniform float uSize;
varying vec2 vAt;
varying float vInk;
varying float vPhase;
varying float vGrow;
void main() {
  vAt = position.xy * 7.0;
  vPhase = aPoint.w;
  vGrow = aGrow;
  vInk = shows(turned(aPoint.xyz));
  // A little over the ball's own dots.
  gl_Position = seen(turned(lying(aPoint.xyz * 1.004, vAt * uSize * (1.0 + 0.55 * aGrow))));
}`;
const pointFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uGround;
uniform float uTime;
uniform int uShape;
varying vec2 vAt;
varying float vInk;
varying float vPhase;
varying float vGrow;
float soft(float edge) {
  return clamp(0.5 - edge / max(fwidth(edge), 1e-5), 0.0, 1.0);
}
void main() {
  float far = length(vAt);
  float turn = atan(vAt.y, vAt.x);
  float solid;
  float clear = 0.0;
  if (uShape == 0) {
    solid = soft(far - 1.0);
  } else if (uShape == 1) {
    solid = soft(abs(far - 1.1) - 0.3);
    solid = max(solid, soft(far - 0.38));
  } else {
    // Eight petals round a seed, each a mango with its tip out.
    float petal = abs(mod(turn + 0.3927, 0.7854) - 0.3927);
    solid = soft(far - (0.95 + 0.85 * pow(max(0.0, 1.0 - petal / 0.3927), 0.75)));
    clear = soft(abs(far - 0.62) - 0.12);
  }
  // One ring every two seconds and a bit, that is gone before the next comes.
  float beat = fract(uTime * 0.45 + vPhase);
  float ring = soft(abs(far - mix(1.2, 3.1, beat)) - 0.14) * pow(1.0 - beat, 1.6) * smoothstep(0.0, 0.12, beat);
  float glow = exp(-far * far * 0.5) * (0.25 + 0.25 * vGrow);
  float alpha = max(solid, max(ring * 0.75, glow)) * vInk;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(uInk, uGround, clear * solid), alpha);
  #include <colorspace_fragment>
}`;

const arcVertex = /* glsl */ `${shared}
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec3 aArc;
uniform vec2 uBox;
uniform float uWide;
varying float vAlong;
varying float vSide;
varying float vTurn;
varying float vLength;
varying vec3 vPlace;
vec3 place(float along) {
  float apart = max(1e-3, aArc.y);
  vec3 way = (aFrom * sin((1.0 - along) * apart) + aTo * sin(along * apart)) / sin(apart);
  // It leaves and lands at a slant, and is flat on top.
  float up = 4.0 * along * (1.0 - along);
  return turned(way * (1.004 + aArc.x * up * (0.55 + 0.45 * up)));
}
void main() {
  vAlong = position.x;
  vSide = position.y;
  vTurn = aArc.z;
  vLength = aArc.y;
  vPlace = place(vAlong);
  float to = vAlong < 0.5 ? 1.0 : -1.0;
  vec4 here = seen(vPlace);
  vec4 next = seen(place(vAlong + to * 0.01));
  vec2 way = (next.xy / next.w - here.xy / here.w) * uBox * to;
  way = normalize(way + vec2(1e-6, 0.0));
  here.xy += vec2(-way.y, way.x) * vSide * uWide / uBox * 2.0 * here.w;
  gl_Position = here;
}`;
const arcFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uBright;
uniform float uAway;
uniform float uFar;
uniform float uTime;
uniform float uPace;
uniform float uCycle;
uniform float uWide;
uniform float uLine;
varying float vAlong;
varying float vSide;
varying float vTurn;
varying float vLength;
varying vec3 vPlace;
void main() {
  // What the ball hides: the way to it goes through the ball first.
  vec3 eye = vec3(0.0, 0.0, uAway);
  vec3 way = normalize(vPlace - eye);
  float middle = -dot(eye, way);
  float past = sqrt(max(0.0, dot(eye, eye) - middle * middle));
  float behind = smoothstep(middle - 0.12, middle + 0.12, length(vPlace - eye));
  float hidden = behind * smoothstep(1.02, 0.97, past);
  float seenBy = mix(1.0, uFar * 0.8, hidden);

  float line = clamp(0.5 - (abs(vSide) * uWide - uLine) / max(fwidth(vSide) * uWide, 1e-5), 0.0, 1.0);
  float drawn = 1.0;
  float head = 0.0;
  if (uPace > 0.0) {
    // Seconds since its turn came: it draws itself, stays a while and is wiped from where it began.
    float draws = 0.9 + 0.5 * vLength;
    float now = mod(uTime * uPace - vTurn, uCycle);
    float front = now / draws;
    front = front < 1.0 ? front * front * (3.0 - 2.0 * front) : 1.0;
    float back = clamp((now - draws - 2.2) / (draws * 1.2), 0.0, 1.0);
    back = back * back;
    float under = front - vAlong;
    drawn = step(0.0, under) * smoothstep(back - 0.02, back + 0.1, vAlong + 0.02) * step(back, 0.999);
    float leads = 1.0 - smoothstep(0.92, 1.12, now / draws);
    head = exp(-max(0.0, under) * vLength * 9.0) * step(0.0, under) * leads;
    // A glow round the very tip.
    vec2 off = vec2(under * vLength * 46.0, vSide * uWide * 0.4);
    float tip = exp(-dot(off, off)) * leads;
    line = max(line, tip * 0.9);
    drawn = max(drawn, tip);
    head = max(head, tip);
  }
  float alpha = line * drawn * mix(0.62, 1.0, head) * seenBy;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(uInk, uBright, head * 0.85), alpha);
  #include <colorspace_fragment>
}`;

const rimVertex = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy * 4.0;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}`;
const rimFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uBody;
uniform vec2 uReach;
uniform float uRim;
uniform float uEnter;
varying vec2 vAt;
void main() {
  // 1 at the ball's edge.
  vec2 at = vAt * 0.5 * uReach;
  float far = length(at);
  float side = 0.5 + 0.5 * dot(at / max(far, 1e-4), normalize(vec2(-0.62, 0.78)));
  side = pow(side, 2.4);
  float pixel = fwidth(far);
  float inside = clamp(0.5 - (far - 1.0) / pixel, 0.0, 1.0);
  // The light lies along the edge, falls a little way in and glows out into the air.
  float inner = inside * (pow(far, 14.0) * 0.55 + pow(far, 5.0) * 0.16);
  float outer = (1.0 - inside) * exp(-(far - 1.0) * 9.0) * 0.5;
  // Nothing is left at the edge of the box.
  vec2 left = abs(vAt * 0.5);
  outer *= smoothstep(1.0, 0.8, max(left.x, left.y));
  float light = (inner + outer) * side * uRim * uEnter;
  // The ball has a little body of its own, more towards its edge.
  float body = inside * (0.02 + 0.05 * pow(far, 4.0)) * uEnter;
  float alpha = light + body * (1.0 - light);
  if (alpha < 0.002) discard;
  gl_FragColor = vec4(mix(uBody, uInk, light / alpha), alpha);
  #include <colorspace_fragment>
}`;

/** Draws the globe. */
const createGlobe: CreateDrawing<GlobeLook, GlobeView> = async (stage, first) => {
  const {
    BufferAttribute,
    BufferGeometry,
    Color: Ink,
    DoubleSide,
    InstancedBufferAttribute,
    InstancedBufferGeometry,
    Mesh,
    PlaneGeometry,
    ShaderMaterial,
    Vector2,
  } = await import("three");
  const { shared: view, scene, camera } = stage;
  let look = first;
  let from = 0;
  const lasts = tokenMs(stage.host, "--duration-trace", 1200) * 1.2;
  const every = {
    uFace: { value: new Vector2() },
    uAway: { value: view.away },
    uFar: { value: 0 },
    uTime: { value: 0 },
    uEnter: { value: 0 },
  };
  const ink = { dots: { value: new Ink() }, arcs: { value: new Ink() } };
  const own = {
    uSea: { value: 0.28 },
    uGround: { value: new Ink() },
    uBright: { value: new Ink() },
    uShape: { value: 0 },
    uPace: { value: 0 },
    uCycle: { value: 1 },
    uBox: { value: new Vector2(1, 1) },
    uReach: { value: new Vector2(1, 1) },
    uRim: { value: 0 },
    uWide: { value: 9 },
    uLine: { value: 0.8 },
  };
  const material = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, { value: unknown }>,
  ) =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...every, ...own, ...uniforms },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // The far side is seen through the ball, from behind.
      side: DoubleSide,
    });
  const square = new PlaneGeometry(1, 1);
  /** One square for each thing, or one ribbon. */
  const many = (shape: typeof square | BufferGeometryOf): Instanced => {
    const geometry = new InstancedBufferGeometry();
    // Copies of its own: freeing one part's numbers must not take another's with them.
    geometry.index = shape.index?.clone() ?? null;
    geometry.setAttribute("position", shape.getAttribute("position").clone());
    geometry.instanceCount = 0;
    return geometry;
  };
  const steps = 72;
  const ribbon = new BufferGeometry();
  ribbon.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array(
        Array.from({ length: (steps + 1) * 2 }, (_, at) => [
          Math.floor(at / 2) / steps,
          at % 2 ? 1 : -1,
          0,
        ]).flat(),
      ),
      3,
    ),
  );
  /** Two triangles for each square, whose corners start `apart` places after the last one's. */
  const squares = (count: number, apart: number) =>
    Array.from(
      { length: count * 6 },
      (_, at) => ([0, 1, 2, 2, 1, 3][at % 6] ?? 0) + Math.floor(at / 6) * apart,
    );
  ribbon.setIndex(squares(steps, 2));

  const dotSize = { value: 0.01 };
  const pointSize = { value: 0.02 };
  const add = (order: number, geometry: MeshType["geometry"], of: ReturnType<typeof material>) => {
    const mesh = new Mesh(geometry, of);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  add(0, square, material(rimVertex, rimFragment, { uInk: ink.arcs, uBody: ink.dots }));
  const dots = add(
    1,
    new BufferGeometry(),
    material(dotVertex, dotFragment, { uInk: ink.dots, uSize: dotSize }),
  );
  const arcs = add(2, many(ribbon), material(arcVertex, arcFragment, { uInk: ink.arcs }));
  const points = add(
    3,
    many(square),
    material(pointVertex, pointFragment, { uInk: ink.arcs, uSize: pointSize }),
  );
  /** Puts new numbers in a part: one row of \`size\` for each thing. */
  const fill = (mesh: MeshType, columns: Record<string, readonly [number, ArrayLike<number>]>) => {
    const geometry = mesh.geometry as Instanced;
    // Freed first: the graphics card keeps the old numbers otherwise.
    geometry.dispose();
    let count = 0;
    for (const [name, [size, numbers]] of Object.entries(columns)) {
      geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(numbers), size));
      count = numbers.length / size;
    }
    geometry.instanceCount = count;
    mesh.visible = count > 0;
  };

  let [spread, placed] = ["", ""];
  let grown: number[] = [];
  const spreadOut = () => {
    const apart = dotsApart(look.dotSize, view.radius(stage.width, stage.height));
    const key = `${apart}|${look.landOnly}`;
    if (key === spread) return;
    spread = key;
    // Thousands of small squares go faster as one shape than as a copy each.
    const each = spreadDots(apart, look.landOnly);
    const corners = each.length;
    const place = new Float32Array(corners * 4);
    for (let at = 0; at < place.length; at++) place[at] = each[((at >> 4) << 2) | (at & 3)] ?? 0;
    const position = new Float32Array(corners * 3);
    for (let at = 0; at < corners; at++) {
      position[at * 3] = (at & 1) - 0.5;
      position[at * 3 + 1] = ((at >> 1) & 1) - 0.5;
    }
    dots.geometry.dispose();
    dots.geometry = new BufferGeometry()
      .setAttribute("position", new BufferAttribute(position, 3))
      .setAttribute("aDot", new BufferAttribute(place, 4))
      .setIndex(squares(corners / 4, 4));
    dots.visible = corners > 0;
  };
  const place = () => {
    const key = JSON.stringify([look.points, look.arcs, look.arcHeight]);
    if (key === placed) return;
    placed = key;
    const ways = look.points.map(directionOf);
    grown = ways.map(() => 0);
    fill(points, {
      aPoint: [4, ways.flatMap((way, at) => [...way, (at * 0.618) % 1])],
      aGrow: [1, grown],
    });
    const rows = look.arcs.flatMap(([a, b], order) => {
      const [begin, end] = [ways[a], ways[b]];
      if (!begin || !end) return [];
      const apart = Math.acos(
        Math.min(1, Math.max(-1, begin[0] * end[0] + begin[1] * end[1] + begin[2] * end[2])),
      );
      return [
        { begin, end, rest: [arcLift(look.arcHeight, apart), Math.min(3.1, apart), order * 0.8] },
      ];
    });
    fill(arcs, {
      aFrom: [3, rows.flatMap(({ begin }) => begin)],
      aTo: [3, rows.flatMap(({ end }) => end)],
      aArc: [3, rows.flatMap(({ rest }) => rest)],
    });
    // Long enough for the longest to come and go before its turn comes again.
    own.uCycle.value = Math.max(rows.length * 0.8, 8.4);
  };
  const resize = () => {
    const { width, height } = stage;
    const radius = view.radius(width, height);
    // The ball's edge is where a line from the viewer just touches it.
    const focal = radius * Math.sqrt(view.away ** 2 - 1);
    camera.fov = (Math.atan(height / 2 / focal) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    const each = (view.away - 1) / focal;
    dotSize.value = (look.dotSize / 2) * each;
    // A lotus needs room for its petals.
    const large = look.shape === "lotus" ? 1.4 : 1;
    pointSize.value = Math.min(4.2, Math.max(2.6, radius / 52)) * large * each;
    own.uBox.value.set(width, height);
    own.uReach.value.set(width / 2 / radius, height / 2 / radius);
    spreadOut();
  };

  return {
    update(next) {
      look = next;
      ink.dots.value.copy(stage.colorOf(next.dotColor));
      ink.arcs.value.copy(stage.colorOf(next.arcColor));
      const ground = stage.colorOf("var(--background)");
      own.uGround.value.copy(ground);
      // Bright is lighter on a dark page and deeper on a light one.
      const dark = ground.r * 0.21 + ground.g * 0.72 + ground.b * 0.07 < 0.2;
      own.uBright.value
        .copy(ink.arcs.value)
        .lerp(dark ? new Ink(1, 1, 1) : stage.colorOf("var(--foreground)"), dark ? 0.75 : 0.35);
      own.uSea.value = 0.28;
      own.uRim.value = next.rim;
      own.uPace.value = next.arcPace;
      own.uShape.value = { pulli: 0, ring: 1, lotus: 2 }[next.shape];
      every.uFar.value = next.farSide;
      place();
      resize();
    },
    resize,
    frame(seconds, now) {
      from ||= now;
      const share = Math.min(1, (now - from) / lasts);
      every.uEnter.value = share;
      // The arcs wait until there is a globe to stand on.
      every.uTime.value = Math.max(0, every.uTime.value + (share < 0.6 ? 0 : seconds));
      let moves = view.move(seconds, now);
      every.uFace.value.set(view.yaw, view.tilt);
      let changed = false;
      for (const [at, was] of grown.entries()) {
        const goal = at === view.active ? 1 : 0;
        if (was === goal) continue;
        const next = was + (goal - was) * (1 - Math.exp(-seconds * 12));
        grown[at] = Math.abs(goal - next) < 0.01 ? goal : next;
        changed = true;
      }
      if (changed) {
        const grow = points.geometry.getAttribute("aGrow");
        for (const [at, value] of grown.entries()) grow.setX(at, value);
        grow.needsUpdate = true;
        moves = true;
      }
      // Points pulse and arcs draw themselves for as long as there are any.
      return moves || share < 1 || look.points.length > 0;
    },
    release() {
      square.dispose();
      ribbon.dispose();
    },
  };
};

type BufferGeometryOf = MeshType["geometry"];

export default createGlobe;
