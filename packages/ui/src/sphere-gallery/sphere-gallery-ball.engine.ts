// The menu: flat tiles on the outside of a ball. Each one's place is worked out here with every
// frame, since the tiles make room for the one in front and stretch along the movement.
import type { InstancedBufferAttribute, InstancedMesh as InstancedMeshType } from "three";
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import { tokenMs } from "../../system/spring-curve";
import { createLifts, createTiles, easeOut } from "./sphere-gallery.engine";
import type { SphereLook, SphereView } from "./styles";

const stand = /* glsl */ `
attribute vec2 aState;
varying vec2 vAt;
varying vec2 vHalf;
varying float vShow;
varying float vAlpha;
varying float vLift;
void main() {
  vAt = position.xy * 2.04;
  vHalf = vec2(1.0);
  vShow = aState.x;
  vAlpha = aState.y;
  vLift = 0.0;
  gl_Position = projectionMatrix * instanceMatrix * vec4(vAt, 0.0, 1.0);
}`;

/** Draws the ball. */
const createBall: CreateDrawing<SphereLook, SphereView> = async (stage, first) => {
  const { InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry } = await import("three");
  const { shared: view, scene, camera } = stage;
  const tiles = await createTiles(stage, stand, {}, true);
  const lifts = createLifts();
  const matrix = new Matrix4();
  let look = first;
  let built = "";
  let from = 0;
  const lasts = tokenMs(stage.host, "--duration-trace", 1200) * 1.35;
  interface Group {
    cells: number[];
    state: InstancedBufferAttribute;
    meshes: InstancedMeshType[];
  }
  let groups: Group[] = [];

  const clear = () => {
    for (const { meshes } of groups) {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        (mesh.material as { dispose(): void }).dispose();
        mesh.dispose();
        scene.remove(mesh);
      }
    }
    groups = [];
    tiles.forget();
  };
  const build = () => {
    clear();
    lifts.reset(view.cells.length);
    for (const [image, src] of look.sources.entries()) {
      const cells = view.cells.flatMap((cell, at) => (cell.image === image ? [at] : []));
      if (!cells.length) continue;
      const geometry = new PlaneGeometry(1, 1);
      const state = new InstancedBufferAttribute(new Float32Array(cells.length * 2), 2);
      geometry.setAttribute("aState", state);
      // The far side is drawn first, then what stands in front of it.
      const meshes = [true, false].map((back) => {
        const mesh = new InstancedMesh(geometry, tiles.material(src, back), cells.length);
        mesh.frustumCulled = false;
        mesh.renderOrder = back ? 0 : 1;
        scene.add(mesh);
        return mesh;
      });
      groups.push({ cells, state, meshes });
    }
    tiles.fetch(look.sources, 1024);
  };

  /** Puts every tile where it is this moment. */
  const place = (share: number) => {
    // What a tile at the front moves by, which the others follow round the ball.
    const { yaw, tilt } = view.speed;
    const pull = Math.min(0.75, Math.hypot(yaw, tilt) * look.stretch * 0.16);
    for (const { cells, state, meshes } of groups) {
      for (const [order, index] of cells.entries()) {
        const cell = view.cells[index];
        if (!cell) continue;
        const { at, right, up, half, show, seen } = view.pose(cell);
        // The way it moves: the ball turns about its upright axis and the viewer's level one.
        const deep = at[2] + view.away;
        const way = [yaw * deep, -tilt * deep, tilt * at[1] - yaw * at[0]];
        const pace = Math.hypot(...way) || 1;
        const [vx = 0, vy = 0, vz = 0] = way.map((part) => part / pace);
        const long = pull * Math.min(1, pace / (Math.hypot(yaw, tilt) || 1));
        const size = 1 + 0.06 * lifts.of(index);
        const side = ([x, y, z]: SpherePoint, by: number): SpherePoint => {
          const along = (x * vx + y * vy + z * vz) * (long + long / 3);
          const thin = 1 - long / 3;
          return [
            (x * thin + vx * along) * by,
            (y * thin + vy * along) * by,
            (z * thin + vz * along) * by,
          ];
        };
        const come = easeOut(share * 1.8 - (index / view.cells.length) * 0.8);
        const [rx, ry, rz] = side(right, half[0] * size * come);
        const [ux, uy, uz] = side(up, half[1] * size * come);
        // It gathers from all around the ball.
        const spread = look.intro === "gather" ? 1 + (1 - come) * 0.9 : 1;
        const z = (at[2] + view.away) * spread - view.away;
        const nx = ry * uz - rz * uy;
        const ny = rz * ux - rx * uz;
        const nz = rx * uy - ry * ux;
        const long3 = Math.hypot(nx, ny, nz) || 1;
        matrix.set(
          rx,
          ux,
          nx / long3,
          at[0] * spread,
          ry,
          uy,
          ny / long3,
          at[1] * spread,
          rz,
          uz,
          nz / long3,
          z,
          0,
          0,
          0,
          1,
        );
        for (const mesh of meshes) mesh.setMatrixAt(order, matrix);
        state.setXY(order, show, come * seen);
      }
      state.needsUpdate = true;
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    }
  };

  const resize = () => {
    const focal = view.focal(stage.width, stage.height);
    camera.fov = (Math.atan(stage.height / 2 / focal) * 360) / Math.PI;
    camera.updateProjectionMatrix();
  };

  return {
    update(next) {
      look = next;
      const key = `${next.sources.join()}|${view.cells.length}`;
      if (key !== built) build();
      built = key;
      tiles.update(next);
      resize();
    },
    resize,
    frame(seconds, now) {
      from ||= now;
      const share = look.intro === "none" ? 1 : Math.min(1, (now - from) / lasts);
      if (share >= 1) view.entered = true;
      view.spin = look.intro === "spin" ? (1 - easeOut(share)) * -2.4 : 0;
      const moves = view.move(seconds, now);
      const lifting = lifts.frame(seconds, view.hot, () => {});
      place(share);
      return [tiles.frame(seconds), moves, lifting, share < 1].some(Boolean);
    },
    release() {
      clear();
      tiles.release();
    },
  };
};

type SpherePoint = readonly [number, number, number];

export default createBall;
