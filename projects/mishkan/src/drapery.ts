import { Mesh, PBRMaterial, Scene, TransformNode, VertexData } from "@babylonjs/core";

type Hanging = "gate" | "door" | "veil";

/**
 * A sewn hanging draped across its supports. UV0 holds the embroidery repeat;
 * UV1 measures the undrawn linen in metres for a physically scaled weave.
 * Openings and the pattern are our exhibition reconstruction choices.
 */
export function createHanging(
  scene: Scene, kind: Hanging, x: number, posts: number[], height: number,
  material: PBRMaterial, parent: TransformNode,
): Mesh[] {
  const start = posts[0];
  const end = posts[posts.length - 1];
  const bay = posts[1] - start;
  // The five-post door has a central pillar. The passage occupies the bay south of it.
  const split = kind === "door" ? bay / 2 : 0;
  const ranges = kind === "veil" ? [[start, end]] : [[start, split], [split, end]];
  const prefix = { gate: "gate-curtain", door: "tent-door-panel", veil: "veil-panel" }[kind];

  return ranges.map(([lo, hi], index) => {
    const mesh = new Mesh(`${prefix}-${index}`, scene);
    const centerZ = (lo + hi) * 0.5;
    const width = hi - lo;
    const columns = Math.ceil(width * 36);
    const rows = Math.ceil(height * 6);
    const positions: number[] = [], indices: number[] = [], uvs: number[] = [], uv2s: number[] = [];
    const stride = columns + 1;
    const sideSize = stride * (rows + 1);
    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        for (let i = 0; i <= columns; i++) {
          const u = i / columns;
          const flatZ = lo + width * u;
          const freeEdge = index === 0 ? u : 1 - u;
          const gathered = kind === "veil" ? 0 : Math.pow(freeEdge, 2);
          const clearance = kind === "gate" ? 0.77 : bay / 2 - 0.07;
          const gather = gathered * (clearance + 0.06 * (1 - v));
          const z = flatZ + (index === 0 ? -gather : gather);
          // Sag and tension respond to actual support positions. Folds broaden
          // and drift as the hanging falls, while the top stays near its posts.
          const betweenPosts = Math.sin(Math.PI * (z - start) / bay) ** 2;
          const drift = 0.63 * Math.sin(2.1 * flatZ + 0.8 * v)
            + 0.28 * Math.sin(5.9 * flatZ - v)
            + (1 - v) * (1.55 * Math.sin(2.9 * flatZ + 1.2 * v) + gathered);
          const phase = (flatZ - start) * 15.7 + drift;
          const pleat = Math.sin(phase) + 0.24 * Math.sin(2 * phase - 0.85);
          const amplitude = (0.058 + 0.065 * (1 - v) + 0.07 * gathered)
            * (0.79 + 0.22 * Math.sin(flatZ * 3.1 + 1.9 * v))
            * (1 - 0.75 * v ** 4 * (1 - betweenPosts));
          const stress = (v - 0.91 + 0.28 * betweenPosts) / 0.095;
          const depth = amplitude * pleat + 0.125 * betweenPosts * Math.sin(v * Math.PI)
            + 0.068 * Math.exp(-stress * stress) * betweenPosts;
          const hem = 0.05 + 0.018 * Math.cos(phase) + 0.075 * gathered;
          const top = height - 0.02 - 0.085 * betweenPosts;
          positions.push(depth + (side === 0 ? 0.003 : -0.003), hem + (top - hem) * v, z - centerZ);
          uvs.push((flatZ - start) / height, v);
          uv2s.push(flatZ - start, v * height);
        }
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1;
        indices.push(a, b, c, b, d, c);
        indices.push(a + sideSize, c + sideSize, b + sideSize, b + sideSize, c + sideSize, d + sideSize);
      }
    }
    // Return the selvedges and hem. The back surface provides the opposite
    // winding for visitors approaching a physical obstruction from either side.
    const edge = (a: number, b: number) => indices.push(a, a + sideSize, b, b, a + sideSize, b + sideSize);
    for (let i = 0; i < columns; i++) {
      edge(i, i + 1);
      edge(rows * stride + i + 1, rows * stride + i);
    }
    for (let j = 0; j < rows; j++) {
      edge((j + 1) * stride, j * stride);
      edge(j * stride + columns, (j + 1) * stride + columns);
    }
    const data = new VertexData();
    data.positions = positions;
    data.indices = indices;
    data.normals = [];
    VertexData.ComputeNormals(positions, indices, data.normals);
    data.uvs = uvs;
    data.uvs2 = uv2s;
    data.applyToMesh(mesh);
    mesh.position.set(x, 0, centerZ);
    mesh.parent = parent;
    mesh.material = material;
    mesh.receiveShadows = true;
    mesh.metadata = { reconstruction: "T3", component: kind };
    return mesh;
  });
}
