// The kolam in 3D: a solid ribbon that plaits over and under itself above its dots, drawn on by a
// moving tip and lit by a room of light, with the shadows both leave on the ground.
import type { BufferGeometry, Mesh } from "three";
import { type KolamLine, kolamLine, uneven } from "../../lib/kolam-ribbon/line";
import {
  buildRibbon,
  frameAt,
  heights,
  type RibbonShape,
  ribbonShape,
} from "../../lib/kolam-ribbon/ribbon";
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import type { Turn } from "../../lib/scene-3d/turn";
import { createLights } from "../../lib/stage-light/stage-light";
import { tokenColor } from "../../system/color";
import { tokenMs } from "../../system/spring-curve";
import type { Kolam3DLook } from "./styles";

export type KolamSettings = Kolam3DLook & {
  /** Goes up each time the line is to be drawn again. */
  run: number;
  paused: boolean;
};

export interface KolamShared {
  turn: Turn;
}

const degrees = Math.PI / 180;
const lens = 30;
/** Pieces along the line: more than this can't be told apart. */
const rings = 1000;
/** How bright the room is for each material: flour gives back far more light than metal. */
const brightness = { rice: 0.5, brass: 0.8, glaze: 0.75 } as const;

export const createKolam: CreateDrawing<KolamSettings, KolamShared> = async (stage, first) => {
  const { scene, camera, renderer, shared, host, plain } = stage;
  const three = await import("three");
  const {
    BufferAttribute,
    BufferGeometry,
    DataTexture,
    DirectionalLight,
    DynamicDrawUsage,
    Group,
    InstancedMesh,
    LinearFilter,
    LinearMipmapLinearFilter,
    Matrix4,
    Mesh,
    MeshPhysicalMaterial,
    NeutralToneMapping,
    VSMShadowMap,
    PlaneGeometry,
    RedFormat,
    RepeatWrapping,
    ShadowMaterial,
    SphereGeometry,
    Vector3,
  } = three;
  const lights = await createLights(stage);
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  renderer.shadowMap.autoUpdate = !plain;

  // Flour is made of grains and brass of fine lines: one small sheet of noise serves both.
  const grain = (() => {
    const [wide, high] = [256, 256];
    const random = uneven(11);
    const data = new Uint8Array(wide * high);
    for (let i = 0; i < data.length; i += 1) data[i] = 96 + random() * 159;
    const sheet = new DataTexture(data, wide, high, RedFormat);
    sheet.wrapS = sheet.wrapT = RepeatWrapping;
    sheet.magFilter = LinearFilter;
    sheet.minFilter = LinearMipmapLinearFilter;
    sheet.generateMipmaps = true;
    sheet.anisotropy = 8;
    sheet.needsUpdate = true;
    return sheet;
  })();

  const material = new MeshPhysicalMaterial();
  const bead = new MeshPhysicalMaterial({ roughness: 0.55, metalness: 0 });
  const ground = new Mesh(new PlaneGeometry(6, 6), new ShadowMaterial({ opacity: 0.3 }));
  ground.receiveShadow = true;
  // The kolam lies in x and y, and its ground is at z = 0. `table` lies back; `plate` turns on it.
  const table = new Group();
  const plate = new Group();
  table.add(plate, ground);
  scene.add(table);

  let ribbon: Mesh<BufferGeometry, typeof material> | undefined;
  let tips: Mesh<BufferGeometry, typeof material>[] = [];
  let beads: InstanceType<typeof InstancedMesh> | undefined;
  let line: KolamLine = kolamLine(first.pattern, rings);
  let shape: RibbonShape = ribbonShape(line, first);
  let height = heights(line, shape);
  /** The kolam's outermost points, as a distance and an angle, one for each way it faces. */
  let hull: [number, number][] = [];
  let around = 0;
  let pieces = 0;

  const sun = new DirectionalLight();
  sun.castShadow = true;
  // Half the size with half the blur is as soft, and a small part of the work for each frame.
  sun.shadow.mapSize.setScalar(plain ? 256 : 512);
  // Wide and soft, as from a window: the further a strand is from the ground, the softer it is.
  sun.shadow.radius = plain ? 2.25 : 4.5;
  sun.shadow.blurSamples = plain ? 6 : 12;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.006;
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, far: 6 });
  scene.add(sun, sun.target);

  /** Half a ball with the ribbon's own edge, to close its end while it is being drawn. */
  const makeTip = (from: Float32Array, normals: Float32Array) => {
    const steps = 8;
    const { place, along, side, up } = frameAt(line, height, 0);
    const flat = (list: Float32Array, i: number, origin: readonly number[]) => {
      const at = [0, 1, 2].map((k) => (list[i * 3 + k] ?? 0) - (origin[k] ?? 0));
      const dot = (way: readonly number[]) => at.reduce((sum, v, k) => sum + v * (way[k] ?? 0), 0);
      return [dot(side), dot(up)] as const;
    };
    const position: number[] = [];
    const normal: number[] = [];
    const index: number[] = [];
    for (let step = 0; step <= steps; step += 1) {
      const angle = (step / steps) * (Math.PI / 2);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      for (let n = 0; n < around; n += 1) {
        const [x, y] = flat(from, n, place);
        const [nx, ny] = flat(normals, n, [0, 0, 0]);
        // Round from above, and round over its top as well.
        position.push(x * cos, y * Math.sqrt(cos), sin * (shape.width / 2));
        const size = Math.hypot(nx * cos, ny, sin * Math.abs(nx) + sin * sin * 0.4) || 1;
        normal.push((nx * cos) / size, ny / size, (sin * Math.abs(nx) + sin * sin * 0.4) / size);
        if (step === steps) continue;
        const [a, b] = [step * around + n, step * around + ((n + 1) % around)];
        index.push(a, b, a + around, b, b + around, a + around);
      }
    }
    const tip = new BufferGeometry();
    tip.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    tip.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    tip.setAttribute("uv", new BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
    tip.setIndex(index);
    return { tip, along };
  };

  const build = (look: Kolam3DLook) => {
    line = kolamLine(look.pattern, rings);
    shape = ribbonShape(line, look);
    height = heights(line, shape);
    const made = buildRibbon(line, shape);
    const reach = new Array<number>(48).fill(0);
    let widest = 0;
    for (let i = 0; i < line.points.length; i += 2) {
      const [px, py] = [line.points[i] ?? 0, line.points[i + 1] ?? 0];
      const way = Math.round(((Math.atan2(py, px) + Math.PI) / (Math.PI * 2)) * 47);
      reach[way] = Math.max(reach[way] ?? 0, Math.hypot(px, py) + shape.width / 2);
      widest = Math.max(widest, reach[way] ?? 0);
    }
    hull = reach.map((far, way) => [
      look.turn === "slow" ? widest : far,
      (way / 47) * Math.PI * 2 - Math.PI,
    ]);
    ({ around, pieces } = made);
    for (const old of [ribbon, ...tips]) {
      if (!old) continue;
      plate.remove(old);
      old.geometry.dispose();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(made.position, 3));
    geometry.setAttribute("normal", new BufferAttribute(made.normal, 3));
    geometry.setAttribute("uv", new BufferAttribute(made.uv, 2));
    geometry.setIndex(new BufferAttribute(made.index, 1));
    ribbon = new Mesh(geometry, material);
    ribbon.castShadow = true;
    ribbon.receiveShadow = !plain;
    const { tip } = makeTip(made.position, made.normal);
    tips = [new Mesh(tip, material), new Mesh(tip, material)];
    for (const end of tips) {
      end.castShadow = true;
      end.matrixAutoUpdate = false;
    }
    plate.add(ribbon, ...tips);

    if (beads) {
      plate.remove(beads);
      beads.geometry.dispose();
      beads.dispose();
    }
    const count = line.dots.length / 2;
    beads = new InstancedMesh(
      new SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      bead,
      count,
    );
    beads.instanceMatrix.setUsage(DynamicDrawUsage);
    beads.castShadow = beads.receiveShadow = true;
    beads.frustumCulled = false;
    plate.add(beads);
    // Brass is drawn along its length and flour is even, whatever the line's length.
    grain.repeat.set(look.material === "rice" ? 26 / (line.pitch * 4) : 5, 1);
  };

  const place = new Matrix4();
  const [x, y, z, at] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const setTip = (end: Mesh | undefined, where: number, way: 1 | -1) => {
    if (!end) return;
    const frame = frameAt(line, height, where);
    z.set(...frame.along).multiplyScalar(way);
    y.set(...frame.up);
    x.set(...frame.side).multiplyScalar(way);
    at.set(...frame.place);
    end.matrix.makeBasis(x, y, z).setPosition(at);
  };

  let settings = first;
  let built = "";
  const trace = tokenMs(host, "--duration-trace", 1200) / 1000;
  /** A long line takes longer than an icon's, at a pace the eye can follow. */
  const lasts = trace * 2.6;
  let [run, age, sway, swell, frames] = [0, 0, 0, 0, 0];
  /** The dots stand as they will: nothing more to work out for them. */
  let placed = false;
  const random = uneven(5);
  const sizes = Array.from({ length: 64 }, () => 0.94 + random() * 0.12);

  const setDots = (seconds: number) => {
    if (!beads) return;
    const size = line.pitch * 0.085;
    for (let i = 0; i < line.dots.length / 2; i += 1) {
      const [px, py] = [line.dots[i * 2] ?? 0, line.dots[i * 2 + 1] ?? 0];
      // They are set down first, from the middle out, each with a small overshoot.
      const wait = Math.hypot(px, py) * trace * 0.3;
      const t = Math.min(1, Math.max(0.3, 0.3 + (seconds - wait) / (trace * 0.4)));
      const grown = t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
      const s = Math.max(0.0001, grown * size * (sizes[i % 64] ?? 1));
      place.makeScale(s, s, s * 0.72);
      // Half a ball with its flat side down, its round side toward z.
      place.multiply(new Matrix4().makeRotationX(Math.PI / 2)).setPosition(px, py, 0);
      beads.setMatrixAt(i, place);
    }
    beads.instanceMatrix.needsUpdate = true;
  };

  /** How far off the camera has to be for the kolam to fit, as it is turned now or all round. */
  const distance = (all: boolean) => {
    const half = Math.tan((lens / 2) * degrees) * 0.92;
    const [turned, lies] = [plate.rotation.z, -table.rotation.x];
    const [ct, st, cl, sl] = [Math.cos(turned), Math.sin(turned), Math.cos(lies), Math.sin(lies)];
    let most = 0;
    for (const [far, angle] of hull) {
      const [px, py] = all
        ? [far * Math.cos(angle), far * Math.sin(angle)]
        : [
            far * (Math.cos(angle) * ct - Math.sin(angle) * st),
            far * (Math.cos(angle) * st + Math.sin(angle) * ct),
          ];
      // Lying back, its near side comes toward the camera and so looks larger.
      const high = Math.abs(py * cl) + shape.lift;
      most = Math.max(most, high / half - py * sl, Math.abs(px) / (half * camera.aspect) - py * sl);
    }
    return most;
  };
  let near = 0;

  return {
    update(next) {
      settings = next;
      const key = [
        next.pattern,
        next.width,
        next.thickness,
        next.lift,
        next.material,
        next.turn,
      ].join();
      if (key !== built) {
        built = key;
        build(next);
        placed = false;
      }
      if (next.run !== run) {
        run = next.run;
        placed = false;
        age = next.intro ? 0 : Number.POSITIVE_INFINITY;
      }
      lights.set(next.light, brightness[next.material]);
      const color = stage.colorOf(tokenColor(next.lineColor));
      const own = next.lineColor === "foreground";
      material.color.copy(color);
      material.metalness = 0;
      material.clearcoat = 0;
      material.sheen = 0;
      material.bumpMap = material.roughnessMap = null;
      material.anisotropy = 0;
      if (next.material === "rice") {
        material.roughness = 0.94;
        material.sheen = plain ? 0 : 0.7;
        material.sheenRoughness = 0.7;
        material.sheenColor.copy(color).lerp(lights.tint, 0.35).multiplyScalar(0.5);
        material.bumpMap = plain ? null : grain;
        material.bumpScale = 1.6;
      } else if (next.material === "brass") {
        // Metal's own colour is what it reflects.
        if (own) material.color.setRGB(0.83, 0.55, 0.2);
        material.metalness = 1;
        material.roughness = 0.34;
        material.roughnessMap = grain;
      } else {
        material.roughness = 0.32;
        material.clearcoat = 1;
        material.clearcoatRoughness = 0.03;
      }
      material.needsUpdate = true;
      bead.color.copy(stage.colorOf(tokenColor(next.dotColor)));
      if (beads) beads.visible = next.dots;
    },
    frame(seconds) {
      const { turn } = shared;
      let moving = lights.move(seconds);
      if (turn.move(seconds, 0)) moving = true;
      age += seconds;

      // The tip starts and ends slowly, and the line closes on itself where it began.
      const lead = trace * 0.45;
      const t = Math.min(1, Math.max(0, (age - lead) / lasts));
      const drawn = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
      const done = Math.floor(drawn * pieces);
      if (ribbon) {
        // One speck of it is there from the first picture, so that all it needs is made ready then and
        // not as the line sets off.
        ribbon.geometry.setDrawRange(0, Math.max(3, done * around * 6));
        const open = done < pieces;
        for (const tip of tips) tip.visible = open;
        if (open) {
          setTip(tips[0], done, 1);
          setTip(tips[1], 0, -1);
          // As small as a speck until the line sets off.
          if (done === 0) for (const tip of tips) tip.matrix.scale(at.setScalar(0.0001));
        }
      }
      if (t < 1) moving = true;
      if (!placed) setDots(age);
      placed = t >= 1;

      const sways = settings.turn === "sway" && !settings.paused;
      swell += ((sways && !turn.held ? 1 : 0) - swell) * (1 - Math.exp(-seconds * 1.6));
      if (sways) sway += seconds;
      if (sways || swell > 0.001) moving = true;
      plate.rotation.z = turn.yaw + Math.sin(sway * 0.55) * 0.42 * swell;
      const lies = Math.min(84, Math.max(0, settings.tilt - turn.tilt / degrees)) * degrees;
      table.rotation.x = -lies;

      sun.position.copy(lights.from).multiplyScalar(3);
      // The lamp stands above the table however far the table lies back.
      sun.position.z = Math.max(sun.position.z, 2.4);
      sun.color.copy(lights.tint);
      sun.intensity = lights.power * (settings.material === "rice" ? 0.85 : 0.6);
      ground.material.opacity = 0.34;

      // It stands as near as it can with the whole kolam in the picture. One that goes all the way
      // round is given room for that, so the camera stays put; otherwise it follows the turn.
      const goal = distance(settings.turn === "slow");
      near =
        near === 0 || seconds === 0 ? goal : near + (goal - near) * (1 - Math.exp(-seconds * 6));
      if (Math.abs(goal - near) > 0.002) moving = true;
      // Without a graphics card its shadow follows in every second picture from the first, and in
      // the last.
      frames += 1;
      renderer.shadowMap.needsUpdate = frames % 2 === 1 || !moving;
      camera.fov = lens;
      camera.near = 0.2;
      camera.far = near + 6;
      camera.position.set(0, 0, near);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      return moving;
    },
    release() {
      lights.release();
      grain.dispose();
    },
  };
};
