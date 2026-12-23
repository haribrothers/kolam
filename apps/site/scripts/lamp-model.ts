// Makes the model the product stage shows in its examples: a brass oil lamp of Kolam's own, turned
// from curves worked out here. Writes public/samples/models/brass-lamp.glb, which is committed;
// run `node scripts/lamp-model.ts` again after changing its shape. Its poster is a picture of the
// stage itself: with the site running, `node scripts/lamp-model.ts --poster http://localhost:3000`.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

type Point = [number, number, number];
/** A surface from two numbers: how far along its outline, 0 to 1, and the angle round the lamp. */
type Surface = (along: number, angle: number) => Point;

interface Part {
  position: number[];
  normal: number[];
  index: number[];
}

const tau = Math.PI * 2;
const folder = path.join(import.meta.dirname, "../public/samples/models");
const at = (list: ArrayLike<number>, i: number) => list[i] ?? 0;
const smooth = (share: number) => {
  const x = Math.min(1, Math.max(0, share));
  return x * x * (3 - 2 * x);
};

/** A smooth curve through points of an outline, each its distance from the middle and its height. */
const outline = (points: readonly (readonly [number, number])[]) => (along: number) => {
  const place = Math.min(0.999999, Math.max(0, along)) * (points.length - 1);
  const i = Math.floor(place);
  const t = place - i;
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(
    (n) => points[Math.min(points.length - 1, Math.max(0, n))] ?? [0, 0],
  ) as [readonly [number, number], ...(readonly [number, number])[]];
  return [0, 1].map((axis) => {
    const [p, q, r, s] = [a, b, c, d].map((point) => point?.[axis] ?? 0) as [
      number,
      number,
      number,
      number,
    ];
    return (
      0.5 *
      (2 * q +
        (r - p) * t +
        (2 * p - 5 * q + 4 * r - s) * t * t +
        (3 * q - p - 3 * r + s) * t * t * t)
    );
  }) as [number, number];
};

/** A mesh over a surface, its shading normals worked out from the surface itself. */
function skin(surface: Surface, rows: number, columns: number, flip = false): Part {
  const part: Part = { position: [], normal: [], index: [] };
  const nudge = 0.0006;
  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const [u, angle] = [row / rows, (column / columns) * tau];
      const [u0, u1] = [Math.max(0, u - nudge), Math.min(1, u + nudge)];
      const [a, b] = [surface(u0, angle), surface(u1, angle)];
      const [c, d] = [surface(u, angle - nudge), surface(u, angle + nudge)];
      const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      let [vx, vy, vz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      if (Math.hypot(vx, vy, vz) < 1e-7) [vx, vy, vz] = [-Math.sin(angle), 0, Math.cos(angle)];
      const n: Point = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const size = (Math.hypot(...n) || 1) * (flip ? 1 : -1);
      part.position.push(...surface(u, angle));
      part.normal.push(n[0] / size, n[1] / size, n[2] / size);
      if (row === rows || column === columns) continue;
      const i = row * (columns + 1) + column;
      const [below, beside] = [i + columns + 1, i + 1];
      if (flip) part.index.push(i, below, beside, beside, below, below + 1);
      else part.index.push(i, beside, below, beside, below + 1, below);
    }
  }
  return part;
}

/** A turned piece: an outline carried once round the lamp. Outlines run from the top down. */
const turned = (points: readonly (readonly [number, number])[], rows: number, columns = 72) => {
  const line = outline(points);
  return skin(
    (along, angle) => {
      const [far, high] = line(along);
      return [Math.cos(angle) * far, high, Math.sin(angle) * far];
    },
    rows,
    columns,
  );
};

const joined = (parts: readonly Part[]): Part => {
  const whole: Part = { position: [], normal: [], index: [] };
  for (const part of parts) {
    const from = whole.position.length / 3;
    for (const value of part.position) whole.position.push(value);
    for (const value of part.normal) whole.normal.push(value);
    for (const value of part.index) whole.index.push(value + from);
  }
  return whole;
};

// The lamp, in centimetres, standing on 0.

/** How much an angle is in one of the five spouts: 1 at its middle. */
const spout = (angle: number, narrow: number) => {
  const fifth = tau / 5;
  const off = ((((angle + fifth / 2) % fifth) + fifth) % fifth) - fifth / 2;
  return Math.exp(-((off / narrow) ** 2));
};

/** The oil dish: a shallow bowl whose rim is drawn out into five spouts, inside and out. */
const dishLine = outline([
  // From the stem out along the underside, over the rim, and back in along the inside.
  [1.0, 17.1],
  [2.6, 17.25],
  [4.6, 17.9],
  [5.75, 18.65],
  [6.1, 18.85],
  [6.2, 19.15],
  [6.75, 20.0],
  [7.02, 20.42],
  [6.98, 20.6],
  [6.72, 20.5],
  [6.3, 19.7],
  [5.4, 18.85],
  [3.4, 18.3],
  [0.9, 18.2],
]);
const dish: Surface = (along, angle) => {
  const [far, high] = dishLine(along);
  const near = smooth((far - 3.6) / 3.4);
  const pulled = near * near * spout(angle, 0.2);
  // Between two spouts the rim is drawn in a little, as beaten brass is.
  const wide = far + pulled * 2.5 - near * 0.35 * (1 - spout(angle, 0.42));
  return [Math.cos(angle) * wide, high + pulled * 0.35, Math.sin(angle) * wide];
};

/** The foot's upper face, beaten into sixteen lotus petals. */
const footLine = outline([
  [2.0, 5.3],
  [2.5, 4.75],
  [3.7, 4.1],
  [5.1, 3.25],
  [6.1, 2.3],
  [6.45, 1.75],
]);
const foot: Surface = (along, angle) => {
  const [far, high] = footLine(along);
  const petal = Math.abs(Math.cos(angle * 8));
  const swell = Math.sin(Math.PI * smooth(along * 1.04)) * petal ** 0.55;
  return [
    Math.cos(angle) * (far + swell * 0.26),
    high + swell * 0.3,
    Math.sin(angle) * (far + swell * 0.26),
  ];
};

/** The bud on top, with eight soft flutes. */
const budLine = outline([
  [0.0, 30.4],
  [0.16, 30.05],
  [0.34, 29.5],
  [0.85, 28.7],
  [1.18, 27.8],
  [1.0, 27.0],
  [0.55, 26.45],
  [0.5, 26.3],
]);
const bud: Surface = (along, angle) => {
  const [far, high] = budLine(along);
  const flute = 1 - 0.1 * smooth(Math.sin(Math.PI * along)) * (1 - Math.abs(Math.cos(angle * 4)));
  return [Math.cos(angle) * far * flute, high, Math.sin(angle) * far * flute];
};

const pearl = (angle: number, far: number, high: number, size: number) =>
  skin(
    (along, round) => {
      const tilt = along * Math.PI;
      return [
        Math.cos(angle) * far + Math.sin(tilt) * Math.cos(round) * size,
        high + Math.cos(tilt) * size,
        Math.sin(angle) * far + Math.sin(tilt) * Math.sin(round) * size,
      ];
    },
    4,
    6,
  );

const brass = joined([
  skin(bud, 15, 40),
  // The upper stem: a collar under the bud, a long waist and a ring where it enters the oil.
  turned(
    [
      [0.5, 26.3],
      [1.15, 26.15],
      [1.25, 25.95],
      [1.12, 25.75],
      [0.62, 25.55],
      [0.5, 25.0],
      [0.52, 23.4],
      [0.72, 21.6],
      [0.95, 20.7],
      [1.5, 20.35],
      [1.6, 20.05],
      [1.45, 19.75],
      [1.0, 19.5],
      [1.05, 18.2],
    ],
    24,
    36,
  ),
  skin(dish, 23, 90, true),
  // The lower stem: a cup under the dish, a big knop between two rings, a smaller one, and a flare.
  turned(
    [
      [1.7, 17.2],
      [1.75, 16.9],
      [1.5, 16.6],
      [0.95, 16.3],
      [0.82, 15.9],
      [1.3, 15.65],
      [1.42, 15.4],
      [1.28, 15.15],
      [0.85, 14.95],
      [0.95, 14.5],
      [1.7, 13.9],
      [2.05, 13.1],
      [1.8, 12.2],
      [1.05, 11.55],
      [0.86, 11.25],
      [1.32, 11.0],
      [1.45, 10.75],
      [1.3, 10.5],
      [0.86, 10.3],
      [0.8, 9.6],
      [0.98, 8.7],
      [1.42, 8.35],
      [1.52, 8.05],
      [1.36, 7.75],
      [1.02, 7.5],
      [1.08, 6.7],
      [1.42, 5.9],
      [2.3, 5.55],
      [2.42, 5.35],
      [2.0, 5.15],
    ],
    56,
    36,
  ),
  skin(foot, 12, 96),
  // The rim of the foot: a step, a flat band and a rolled edge.
  turned(
    [
      [6.3, 1.9],
      [6.75, 1.75],
      [7.0, 1.6],
      [7.05, 1.3],
      [7.12, 1.0],
      [7.55, 0.9],
      [7.85, 0.7],
      [7.9, 0.42],
      [7.75, 0.15],
      [7.4, 0.0],
    ],
    16,
  ),
  // A row of beads where the petals end.
  ...Array.from({ length: 32 }, (_, i) => pearl((i / 32) * tau, 6.72, 1.86, 0.22)),
]);

/** The oil, up to just under the rim, with the dish's own five points. */
const oil = skin(
  (along, angle) => {
    const far = 1.0 + along * 5.35;
    const near = smooth((far - 3.6) / 3.4);
    const wide = far + near * near * spout(angle, 0.17) * 1.55 - near * 0.4;
    return [Math.cos(angle) * wide, 19.78, Math.sin(angle) * wide];
  },
  5,
  70,
);

/** A twist of cotton lying in each spout, its end just past the lip. */
const wicks = joined(
  Array.from({ length: 5 }, (_, i) => {
    const angle = (i / 5) * tau;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return skin(
      (along, round) => {
        const out = 4.6 + along * 4.55;
        const high = 19.8 + smooth((along - 0.35) / 0.65) * 1.25;
        const twist = 1 + 0.14 * Math.sin(round * 2 + along * 34);
        const thick = 0.21 * twist * (along > 0.93 ? Math.sqrt((1 - along) / 0.07) : 1);
        const side = Math.cos(round) * thick;
        return [cos * out - sin * side, high + Math.sin(round) * thick, sin * out + cos * side];
      },
      10,
      7,
      true,
    );
  }),
);

/** The triangles in a grid of boxes, to find quickly what a ray meets. */
function shadeOf(parts: readonly Part[]) {
  const [size, cell] = [36, 0.9];
  const boxes = new Map<number, number[]>();
  const corners: number[] = [];
  const low: Point = [(-size / 2) * cell, -1, (-size / 2) * cell];
  const key = (x: number, y: number, z: number) => (x * 64 + y) * 64 + z;
  for (const { position, index } of parts)
    for (let t = 0; t < index.length; t += 3) {
      const id = corners.length / 9;
      const from = [Infinity, Infinity, Infinity];
      const to = [-Infinity, -Infinity, -Infinity];
      for (let c = 0; c < 3; c += 1)
        for (let axis = 0; axis < 3; axis += 1) {
          const value = at(position, at(index, t + c) * 3 + axis);
          corners.push(value);
          const box = Math.floor((value - at(low, axis)) / cell);
          from[axis] = Math.min(at(from, axis), box);
          to[axis] = Math.max(at(to, axis), box);
        }
      for (let x = at(from, 0); x <= at(to, 0); x += 1)
        for (let y = at(from, 1); y <= at(to, 1); y += 1)
          for (let z = at(from, 2); z <= at(to, 2); z += 1) {
            const list = boxes.get(key(x, y, z)) ?? [];
            list.push(id);
            boxes.set(key(x, y, z), list);
          }
    }
  const meets = (o: Point, d: Point, id: number, reach: number) => {
    const c = (n: number) => at(corners, id * 9 + n);
    const [ax, ay, az] = [c(3) - c(0), c(4) - c(1), c(5) - c(2)];
    const [bx, by, bz] = [c(6) - c(0), c(7) - c(1), c(8) - c(2)];
    const [px, py, pz] = [d[1] * bz - d[2] * by, d[2] * bx - d[0] * bz, d[0] * by - d[1] * bx];
    const det = ax * px + ay * py + az * pz;
    if (Math.abs(det) < 1e-9) return false;
    const [tx, ty, tz] = [o[0] - c(0), o[1] - c(1), o[2] - c(2)];
    const u = (tx * px + ty * py + tz * pz) / det;
    if (u < 0 || u > 1) return false;
    const [qx, qy, qz] = [ty * az - tz * ay, tz * ax - tx * az, tx * ay - ty * ax];
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) return false;
    const far = (bx * qx + by * qy + bz * qz) / det;
    return far > 0.02 && far < reach;
  };
  return (o: Point, d: Point, reach: number) => {
    let last = -1;
    for (let far = 0; far < reach; far += cell * 0.45) {
      const [x, y, z] = [0, 1, 2].map((axis) =>
        Math.floor((at(o, axis) + at(d, axis) * far - at(low, axis)) / cell),
      ) as Point;
      const box = key(x, y, z);
      if (box === last) continue;
      last = box;
      for (const id of boxes.get(box) ?? []) if (meets(o, d, id, reach)) return true;
    }
    return false;
  };
}

/** How open each point is to the light, 0 to 1: the hollows of the metal are darker. */
function openness({ position, normal }: Part, blocked: ReturnType<typeof shadeOf>): number[] {
  const rays = 64;
  return Array.from({ length: position.length / 3 }, (_, i) => {
    const n: Point = [at(normal, i * 3), at(normal, i * 3 + 1), at(normal, i * 3 + 2)];
    const up: Point = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (a: Point, b: Point): Point => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const s = cross(up, n);
    const size = Math.hypot(...s) || 1;
    const side: Point = [s[0] / size, s[1] / size, s[2] / size];
    const other = cross(n, side);
    const from = [0, 1, 2].map((k) => at(position, i * 3 + k) + at(n, k) * 0.03) as Point;
    let open = 0;
    for (let ray = 0; ray < rays; ray += 1) {
      const far = Math.sqrt((ray + 0.5) / rays);
      const angle = ray * 2.399963;
      const [a, b, c] = [far * Math.cos(angle), far * Math.sin(angle), Math.sqrt(1 - far * far)];
      const way = [0, 1, 2].map((k) => at(side, k) * a + at(other, k) * b + at(n, k) * c) as Point;
      if (!blocked(from, way, 9)) open += 1;
    }
    return open / rays;
  });
}

// Writing it as a GLB: positions in 16 bits, normals and colours in 8.

const parts = [
  { part: brass, tint: [0.36, 0.3, 0.24], material: 0 },
  { part: oil, tint: [0.5, 0.45, 0.4], material: 1 },
  { part: wicks, tint: [0.5, 0.42, 0.34], material: 2 },
] as const;
const scale = 32;
const chunks: Buffer[] = [];
const bufferViews: object[] = [];
const accessors: object[] = [];
let offset = 0;
const view = (data: ArrayBufferView, target: number, byteStride?: number) => {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
  chunks.push(padded);
  bufferViews.push({
    buffer: 0,
    byteOffset: offset,
    byteLength: bytes.length,
    target,
    ...(byteStride ? { byteStride } : {}),
  });
  offset += padded.length;
  return bufferViews.length - 1;
};
const blocked = shadeOf([brass, oil]);
const primitives = parts.map(({ part, tint, material }) => {
  const count = part.position.length / 3;
  const place = new Int16Array(count * 4);
  const facing = new Int8Array(count * 4);
  const color = new Uint8Array(count * 4);
  const [min, max] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  const open = openness(part, blocked);
  for (let i = 0; i < count; i += 1) {
    const light = smooth(at(open, i) * 1.15);
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Math.round((at(part.position, i * 3 + axis) / scale) * 32767);
      place[i * 4 + axis] = value;
      min[axis] = Math.min(at(min, axis), value);
      max[axis] = Math.max(at(max, axis), value);
      facing[i * 4 + axis] = Math.round(at(part.normal, i * 3 + axis) * 127);
      const shade = at(tint, axis);
      // The end of a wick is burnt.
      const burnt =
        material === 2 && Math.hypot(at(part.position, i * 3), at(part.position, i * 3 + 2)) > 8.75
          ? 0.06
          : 1;
      color[i * 4 + axis] = Math.round((shade + (1 - shade) * light) * burnt * 255);
    }
    color[i * 4 + 3] = 255;
  }
  const add = (accessor: object) => accessors.push(accessor) - 1;
  const attributes = {
    POSITION: add({
      bufferView: view(place, 34962, 8),
      componentType: 5122,
      normalized: true,
      count,
      type: "VEC3",
      min,
      max,
    }),
    NORMAL: add({
      bufferView: view(facing, 34962, 4),
      componentType: 5120,
      normalized: true,
      count,
      type: "VEC3",
    }),
    COLOR_0: add({
      bufferView: view(color, 34962, 4),
      componentType: 5121,
      normalized: true,
      count,
      type: "VEC4",
    }),
  };
  return {
    attributes,
    indices: add({
      bufferView: view(Uint16Array.from(part.index), 34963),
      componentType: 5123,
      count: part.index.length,
      type: "SCALAR",
    }),
    material,
  };
});
const json = {
  asset: { version: "2.0", generator: "apps/site/scripts/lamp-model.ts" },
  extensionsUsed: ["KHR_mesh_quantization"],
  extensionsRequired: ["KHR_mesh_quantization"],
  scene: 0,
  scenes: [{ nodes: [0] }],
  // Held in centimetres; a glTF scene is in metres.
  nodes: [{ name: "Brass lamp", mesh: 0, scale: [scale / 100, scale / 100, scale / 100] }],
  meshes: [{ name: "Brass lamp", primitives }],
  materials: [
    {
      name: "Brass",
      pbrMetallicRoughness: {
        baseColorFactor: [0.83, 0.55, 0.2, 1],
        metallicFactor: 1,
        roughnessFactor: 0.23,
      },
    },
    {
      name: "Oil",
      pbrMetallicRoughness: {
        baseColorFactor: [0.2, 0.085, 0.008, 1],
        metallicFactor: 0,
        roughnessFactor: 0.06,
      },
    },
    {
      name: "Cotton",
      pbrMetallicRoughness: {
        baseColorFactor: [0.86, 0.8, 0.68, 1],
        metallicFactor: 0,
        roughnessFactor: 0.95,
      },
    },
  ],
  accessors,
  bufferViews,
  buffers: [{ byteLength: offset }],
};
const text = Buffer.from(JSON.stringify(json));
const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
const data = Buffer.concat(chunks);
const header = (length: number, kind: number) => {
  const bytes = Buffer.alloc(8);
  bytes.writeUInt32LE(length, 0);
  bytes.writeUInt32LE(kind, 4);
  return bytes;
};
const start = Buffer.alloc(12);
start.writeUInt32LE(0x46546c67, 0);
start.writeUInt32LE(2, 4);
start.writeUInt32LE(12 + 8 + head.length + 8 + data.length, 8);
const file = Buffer.concat([
  start,
  header(head.length, 0x4e4f534a),
  head,
  header(data.length, 0x004e4942),
  data,
]);
await mkdir(folder, { recursive: true });
await writeFile(path.join(folder, "brass-lamp.glb"), file);
console.log(
  `brass-lamp.glb: ${(file.length / 1000).toFixed(0)} kB, ${brass.position.length / 3} points`,
);

const site = process.argv[process.argv.indexOf("--poster") + 1];
if (process.argv.includes("--poster") && site) {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 1000 },
      deviceScaleFactor: 2,
    });
    // The lamp in its first place, before anything moves it.
    const settings = "autoRotate=false&float=0&lean=0&intro=none";
    await page.goto(`${site.replace(/\/$/, "")}/effects/model-stage?${settings}`);
    const stage = page.locator('[data-slot="model-stage"] [role="img"]').first();
    await stage.locator('[data-state="ready"]').waitFor();
    await stage.scrollIntoViewIfNeeded();
    // Only the lamp and its shadow, with nothing behind them, so it stands on any page.
    await page.addStyleTag({
      content:
        "* { background: transparent !important; box-shadow: none !important; border-color: transparent !important; } [role=img] img { display: none !important; }",
    });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
    const picture = await stage.screenshot({ omitBackground: true });
    const webp = await page.evaluate(
      async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext("2d")?.drawImage(image, 0, 0);
        return canvas.toDataURL("image/webp", 0.86).split(",")[1] ?? "";
      },
      `data:image/png;base64,${picture.toString("base64")}`,
    );
    const poster = Buffer.from(webp, "base64");
    await writeFile(path.join(folder, "brass-lamp.webp"), poster);
    console.log(`brass-lamp.webp: ${(poster.length / 1000).toFixed(0)} kB`);
  } finally {
    await browser.close();
  }
}
