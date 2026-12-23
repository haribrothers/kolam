// The gallery: tiles on the inside of a dome, each bent with its curve by the graphics card, so a
// turn of the view costs one number however many tiles there are.
import type { BufferGeometry, InstancedBufferAttribute, Mesh as MeshType } from "three";
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import { tokenMs } from "../../system/spring-curve";
import { createLifts, createTiles, easeOut } from "./sphere-gallery-tiles.engine";
import type { SphereLook, SphereView } from "./styles";

const bend = /* glsl */ `
attribute vec3 aPlace;
attribute vec2 aState;
uniform vec2 uFace;
uniform float uAway;
uniform float uHalf;
uniform float uEnter;
varying vec2 vAt;
varying vec2 vHalf;
varying float vShow;
varying float vAlpha;
varying float vLift;
void main() {
  // The tiles nearest the front come first.
  float come = 1.0 - pow(1.0 - clamp(uEnter * 1.8 - aPlace.z * 0.8, 0.0, 1.0), 3.0);
  vLift = aState.x;
  float size = uHalf * mix(0.55, 1.0, come) * (1.0 + 0.07 * vLift);
  // A little over its edge, so the soft edge has room.
  vAt = position.xy * 2.08;
  float lon = aPlace.x + uFace.x + vAt.x * size;
  float lat = aPlace.y + vAt.y * size;
  vec3 at = vec3(sin(lon) * cos(lat), sin(lat), -cos(lon) * cos(lat));
  at *= 1.0 + (1.0 - come) * 1.1 - 0.05 * vLift;
  float c = cos(uFace.y);
  float s = sin(uFace.y);
  at.yz = vec2(at.y * c + at.z * s, at.z * c - at.y * s);
  at.z -= uAway;
  vHalf = vec2(cos(aPlace.y), 1.0);
  vShow = 1.0;
  vAlpha = come * aState.y;
  gl_Position = projectionMatrix * vec4(at, 1.0);
}`;

/** Draws the dome. */
const createDome: CreateDrawing<SphereLook, SphereView> = async (stage, first) => {
  const { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, Vector2 } =
    await import("three");
  const { shared: view, scene, camera } = stage;
  const own = {
    uFace: { value: new Vector2() },
    uAway: { value: view.away },
    uHalf: { value: view.half },
    uEnter: { value: first.intro === "none" ? 1 : 0 },
  };
  const tiles = await createTiles(stage, bend, own, false);
  const lifts = createLifts();
  let meshes: MeshType[] = [];
  /** Where each tile's state is kept. */
  let places: (readonly [InstancedBufferAttribute, number])[] = [];
  let look = first;
  let built = "";
  let gone = -1;
  let from = 0;
  const lasts = tokenMs(stage.host, "--duration-trace", 1200) * 1.35;

  const clear = () => {
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      (mesh.material as { dispose(): void }).dispose();
      scene.remove(mesh);
    }
    meshes = [];
    tiles.forget();
  };
  const build = () => {
    clear();
    const { cells, half } = view;
    lifts.reset(cells.length);
    places = [];
    // A tile bends in steps too small to see.
    const steps = Math.max(3, Math.ceil(half / 0.02));
    const flat: BufferGeometry = new PlaneGeometry(1, 1, steps, steps);
    for (const [image, src] of look.sources.entries()) {
      const mine = cells.flatMap((cell, at) => (cell.image === image ? [{ ...cell, at }] : []));
      if (!mine.length) continue;
      const geometry = new InstancedBufferGeometry();
      geometry.index = flat.index;
      geometry.setAttribute("position", flat.getAttribute("position"));
      geometry.instanceCount = mine.length;
      const place = mine.flatMap(({ yaw, tilt }) => [
        yaw,
        tilt,
        Math.min(1, Math.hypot(Math.atan2(Math.sin(yaw), Math.cos(yaw)), tilt * 1.4) / 1.5),
      ]);
      const state = new InstancedBufferAttribute(new Float32Array(mine.length * 2), 2);
      for (const [order, { at }] of mine.entries()) {
        state.setXY(order, 0, 1);
        places[at] = [state, order];
      }
      geometry.setAttribute("aPlace", new InstancedBufferAttribute(new Float32Array(place), 3));
      geometry.setAttribute("aState", state);
      const mesh = new Mesh(geometry, tiles.material(src));
      mesh.frustumCulled = false;
      meshes.push(mesh);
      scene.add(mesh);
    }
    tiles.fetch(look.sources, 640);
  };
  const setState = (cell: number, lift: number, seen: number) => {
    const [state, order] = places[cell] ?? [];
    if (!state || order === undefined) return;
    state.setXY(order, lift, seen);
    state.needsUpdate = true;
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
      own.uHalf.value = view.half * (1 - next.gap);
      tiles.update(next);
      resize();
    },
    resize,
    frame(seconds, now) {
      from ||= now;
      const share = look.intro === "none" ? 1 : Math.min(1, (now - from) / lasts);
      own.uEnter.value = look.intro === "gather" ? share : easeOut(share * 1.8);
      if (share >= 1) view.entered = true;
      view.spin = look.intro === "spin" ? (1 - easeOut(share)) * -1.5 : 0;
      const moves = view.move(seconds, now);
      own.uFace.value.set(view.yaw, view.tilt);
      own.uAway.value = view.away;
      if (gone !== view.gone) {
        setState(gone, lifts.of(gone), 1);
        gone = view.gone;
        setState(gone, 0, 0);
      }
      const lifting = lifts.frame(seconds, view.hot, (cell, lift) =>
        setState(cell, lift, cell === gone ? 0 : 1),
      );
      return [tiles.frame(seconds), moves, lifting, share < 1].some(Boolean);
    },
    release() {
      clear();
      tiles.release();
    },
  };
};

export default createDome;
