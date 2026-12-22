/** Merges a model made of many small meshes into one mesh with vertex colours, so scenery costs one draw call. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const smooth = new THREE.MeshLambertMaterial({ vertexColors: true });
const flat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

export function bake(root: THREE.Object3D, opts: { flat?: boolean; material?: THREE.Material } = {}): THREE.Mesh {
  root.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const src = o.geometry as THREE.BufferGeometry;
    const g = src.index ? src.toNonIndexed() : src.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.applyMatrix4(o.matrixWorld);
    const c = (o.material as THREE.MeshStandardMaterial).color;
    const normal = g.getAttribute('normal');
    const colors = new Float32Array(normal.count * 3);
    for (let i = 0; i < normal.count; i++) {
      // Undersides a little darker: cheap ambient occlusion
      const k = 0.8 + 0.2 * normal.getY(i);
      colors[i * 3] = c.r * k;
      colors[i * 3 + 1] = c.g * k;
      colors[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(g);
    if (src.index) src.dispose();
  });
  const mesh = new THREE.Mesh(mergeGeometries(parts), opts.material ?? (opts.flat ? flat : smooth));
  for (const p of parts) p.dispose();
  mesh.castShadow = true;
  return mesh;
}
