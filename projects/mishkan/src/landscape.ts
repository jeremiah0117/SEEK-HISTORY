import { Color3, DirectionalLight, Mesh, MeshBuilder, PBRMaterial, Scene, ShaderMaterial, Texture, TransformNode, Vector3, VertexData } from "@babylonjs/core";

function setOpenSky(scene: Scene) {
  const box = scene.getMeshByName("desert-hdri-sky");
  const sun = scene.getLightByName("desert-sun");
  if (!box || !(sun instanceof DirectionalLight)) return;
  const material = new ShaderMaterial("arid-sky-gradient", scene, {
    vertexSource: `precision highp float;
      attribute vec3 position; uniform mat4 worldViewProjection; varying vec3 vDirection;
      void main() { vDirection = position; gl_Position = worldViewProjection * vec4(position, 1.0); }`,
    fragmentSource: `precision highp float;
      varying vec3 vDirection; uniform vec3 sunDirection; uniform float daylight;
      void main() {
        vec3 ray = normalize(vDirection);
        float height = max(ray.y, 0.0);
        float haze = exp(-height * 6.0);
        vec3 zenith = mix(vec3(.028,.042,.09), vec3(.07,.31,.74), daylight);
        vec3 horizon = mix(vec3(.22,.18,.22), vec3(.94,.84,.66), daylight);
        vec3 sky = mix(zenith, horizon, haze);
        float facing = max(0.0, dot(ray, sunDirection));
        sky += vec3(1.0,.78,.48) * (pow(facing, 20.0) * .16 + pow(facing, 350.0) * .40 + smoothstep(.99997,.999992,facing) * 3.0) * daylight;
        gl_FragColor = vec4(sky, 1.0);
      }`,
  }, { attributes: ["position"], uniforms: ["worldViewProjection", "sunDirection", "daylight"] });
  material.backFaceCulling = false;
  const direction = Vector3.Zero();
  material.onBindObservable.add(() => {
    sun.direction.scaleToRef(-1, direction);
    material.setVector3("sunDirection", direction.normalize());
    material.setFloat("daylight", Math.min(1, Math.max(0, (sun.intensity - 0.92) / (4.4 - 0.92))));
  });
  // Keep Goegap as the PBR reflection/light source; the visible sky shares the scene sun.
  box.material = material;
  box.applyFog = false;
}

function addDryTrees(scene: Scene, root: TransformNode): void {
  let seed = 16729;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Batch the whole grove into two static draws. The curved fork structure remains readable
  // through the gaps between sprays and when seen against the bright horizon.
  const bark = { positions: [] as number[], normals: [] as number[], indices: [] as number[] };
  const leaves = { positions: [] as number[], normals: [] as number[], indices: [] as number[], uvs: [] as number[], colors: [] as number[] };
  function branch(start: Vector3, end: Vector3, base: number, tip: number) {
    const axis = end.subtract(start).normalize();
    const u = Vector3.Cross(axis, Vector3.Forward()).normalize();
    const v = Vector3.Cross(u, axis);
    const offset = bark.positions.length / 3;
    for (let side = 0; side < 6; side++) {
      const a = Math.PI * side / 3;
      const n = u.scale(Math.cos(a)).add(v.scale(Math.sin(a)));
      bark.positions.push(...start.add(n.scale(base)).asArray(), ...end.add(n.scale(tip)).asArray());
      bark.normals.push(...n.asArray(), ...n.asArray());
      const i = offset + side * 2;
      const j = offset + (side + 1) % 6 * 2;
      bark.indices.push(i, j, i + 1, j, j + 1, i + 1);
    }
  }
  function spray(base: Vector3, width: number, angle: number) {
    const dx = Math.cos(angle) * width * 0.5;
    const dz = Math.sin(angle) * width * 0.5;
    const height = width * (0.32 + random() * 0.15);
    const lean = width * (random() - 0.5) * 0.6;
    const tip = base.add(new Vector3(-Math.sin(angle) * lean, height, Math.cos(angle) * lean));
    const i = leaves.positions.length / 3;
    leaves.positions.push(base.x - dx, base.y, base.z - dz, base.x + dx, base.y, base.z + dz,
      tip.x + dx, tip.y, tip.z + dz, tip.x - dx, tip.y, tip.z - dz);
    leaves.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    leaves.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    const tone = 0.62 + random() * 0.38;
    for (let corner = 0; corner < 4; corner++) {
      leaves.normals.push(0, 1, 0);
      leaves.colors.push(tone, tone, tone * 0.95, 1);
    }
  }
  const planting = [[-38,-11],[34,18],[28,-27],[-28,29],[1,-39],[55,-15],[17,51],[-61,26],[-49,-22],[42,38],[-6,57],[49,-40],[-34,-50]];
  for (const [x, z] of planting) {
    const k = 0.60 + random() * 0.43;
    const foot = new Vector3(x, -0.23, z);
    const fork = foot.add(new Vector3((random() - 0.5) * 0.45, 1.8 * k, (random() - 0.5) * 0.32));
    branch(foot, fork, 0.25 * k, 0.16 * k);
    const twist = random() * Math.PI * 2;
    for (let arm = 0; arm < 6; arm++) {
      const a = twist + (arm + random() * 0.6) * Math.PI / 3;
      const r = (1.1 + random() * 0.9) * k;
      const joint = fork.add(new Vector3(Math.cos(a) * r, (0.8 + random() * 0.65) * k, Math.sin(a) * r));
      branch(fork, joint, 0.13 * k, 0.068 * k);
      for (let twig = 0; twig < 4; twig++) {
        const bearing = a + (twig - 1.5 + random() * 0.6) * 0.68;
        const reach = (0.85 + random() * 1.35) * k;
        const tip = joint.add(new Vector3(Math.cos(bearing) * reach, (0.65 + random() * 0.65) * k, Math.sin(bearing) * reach));
        branch(joint, tip, 0.062 * k, 0.028 * k);
        for (let bud = 0; bud < 5; bud++) {
          const b = bearing + (bud - 2) * 0.88;
          const spread = (0.5 + random() * 0.65) * k;
          const leafBase = tip.add(new Vector3(Math.cos(b) * spread, (0.1 + random() * 0.5) * k, Math.sin(b) * spread));
          branch(tip, leafBase, 0.028 * k, 0.012 * k);
          spray(leafBase, (1.0 + random() * 0.7) * k, b);
          spray(leafBase, (0.7 + random() * 0.55) * k, b + 1.45);
        }
      }
    }
  }
  const barkMaterial = new PBRMaterial("dry-branch-bark", scene);
  barkMaterial.albedoColor = Color3.FromHexString("#645347").toLinearSpace();
  barkMaterial.metallic = 0;
  barkMaterial.roughness = 1;
  barkMaterial.backFaceCulling = false;
  const canopy = new PBRMaterial("dry-pinnate-foliage", scene);
  const sprig = new Texture("./assets/landscape/dry-leaf-sprig.png", scene);
  sprig.hasAlpha = true;
  sprig.wrapU = sprig.wrapV = Texture.CLAMP_ADDRESSMODE;
  canopy.albedoTexture = sprig;
  canopy.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST;
  canopy.alphaCutOff = 0.32;
  canopy.backFaceCulling = false;
  canopy.metallic = 0;
  canopy.roughness = 1;
  for (const [label, shape, material] of [["branches", bark, barkMaterial], ["sprays", leaves, canopy]] as const) {
    const mesh = new Mesh(`wadi-tree-${label}`, scene);
    Object.assign(new VertexData(), shape).applyToMesh(mesh);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.parent = root;
    mesh.freezeWorldMatrix();
  }
}

/** Contemporary Sinai terrain used as an exhibition backdrop, with distances compressed for the set. */
export function makeDistantLandscape(scene: Scene, root: TransformNode): void {
  setOpenSky(scene);
  const relief = MeshBuilder.CreateGroundFromHeightMap("feiran-relief", "./assets/landscape/feiran-height.png", {
    width: 560, height: 560, subdivisions: 176, minHeight: -1.5, maxHeight: 78.5, alphaFilter: 0.5,
  }, scene);
  relief.position.set((0.5 - 0.38) * 560, 0, (0.5 - 0.42) * 560);
  relief.parent = root;
  relief.isPickable = false;
  const stone = new PBRMaterial("weathered-mountain-surface", scene);
  stone.albedoTexture = new Texture("./assets/landscape/feiran-colour.webp", scene);
  stone.albedoColor = new Color3(0.86, 0.85, 0.88);
  stone.metallic = 0;
  stone.roughness = 1;
  stone.environmentIntensity = 0.55;
  relief.material = stone;
  relief.metadata = { evidenceTier: "t3", source: "Mapzen Terrain Tiles / USGS, modern southwest Sinai", placement: "scaled-scenic-backdrop" };
  addDryTrees(scene, root);
}
