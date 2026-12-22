/**
 * Makes the straight levels look like winding, hilly paths. The game itself still runs on
 * a straight line; only the picture is bent: the further a point is from the camera, the
 * more it is moved sideways and up or down on the screen. Close to the monkey nothing
 * moves, so jumps look exactly as long as they are.
 */
import * as THREE from 'three';

/** x: sideways, y: up and down. Shared by every material. */
const bend = { value: new THREE.Vector2() };
/** Distance from the camera at which the bending starts. */
const START = 10;

const DECLARE = 'uniform vec2 uBend;\n';
const APPLY = (v: string) => `{
  vec4 bent = ${v};
  float away = max(0.0, -bent.z - ${START.toFixed(1)});
  bent.xy += uBend * away * away;
  gl_Position = projectionMatrix * bent;
}`;

type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string };

/** Adds the bend to a built-in material's shader. Materials with their own hook call this at its end. */
export function bendShader(shader: Shader): void {
  const chunk = '#include <project_vertex>';
  const sprite = 'gl_Position = projectionMatrix * mvPosition;';
  if (shader.vertexShader.includes(chunk)) shader.vertexShader = shader.vertexShader.replace(chunk, chunk + APPLY('mvPosition'));
  else if (shader.vertexShader.includes(sprite)) shader.vertexShader = shader.vertexShader.replace(sprite, APPLY('mvPosition'));
  else return;
  shader.uniforms.uBend = bend;
  shader.vertexShader = DECLARE + shader.vertexShader;
}

/** For the hand-written shaders: declaration, uniform and the last line of main(). */
export const BEND_GLSL = DECLARE;
export const bendUniform = { uBend: bend };
export const bendLine = (v: string) => APPLY(v);

let installed = false;

/** Every material without its own hook gets the bend. Shadow maps are drawn from the straight world. */
export function installBend(): void {
  if (installed) return;
  installed = true;
  THREE.Material.prototype.onBeforeCompile = function (this: THREE.Material, shader) {
    if (this instanceof THREE.MeshDepthMaterial || this instanceof THREE.MeshDistanceMaterial || this instanceof THREE.ShaderMaterial) return;
    bendShader(shader);
  };
}

/** Bend at this spot of a level. Every level winds in its own way; boss arenas are straight. */
export function bendAt(levelId: number, z: number, arenaZ: number | null): { x: number; y: number } {
  const a = levelId * 2.4;
  const side = 0.0085 + 0.0045 * (0.5 + 0.5 * Math.sin(levelId * 5.1));
  const hill = 0.0018 + 0.0022 * (0.5 + 0.5 * Math.sin(levelId * 3.7));
  const calm = arenaZ === null ? 1 : Math.max(0, Math.min(1, (z - arenaZ - 6) / 35));
  return {
    x: calm * side * Math.sin(z / (22 + (levelId % 5) * 3) + a),
    y: calm * hill * Math.sin(z / (31 + (levelId % 4) * 4) + a * 1.7),
  };
}

export function setBend(x: number, y: number): void {
  bend.value.set(x, y);
}

const padded = new WeakSet<THREE.BufferGeometry>();
const ROOM = 9;

/** Things bent into view must not be skipped as "outside the picture". */
export function widenBounds(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) {
      if (!o.boundingSphere) o.computeBoundingSphere();
      o.boundingSphere!.radius += ROOM;
    } else if (o instanceof THREE.Mesh) {
      const g = o.geometry as THREE.BufferGeometry;
      if (padded.has(g)) return;
      padded.add(g);
      if (!g.boundingSphere) g.computeBoundingSphere();
      g.boundingSphere!.radius += ROOM;
    }
  });
}
