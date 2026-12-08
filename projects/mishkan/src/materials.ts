import {
  BaseTexture,
  Color3,
  DynamicTexture,
  PBRMaterial,
  Scene,
  Texture,
} from "@babylonjs/core";

export interface MishkanMaterials {
  ground: PBRMaterial;
  linen: PBRMaterial;
  linenWarm: PBRMaterial;
  gateBlue: PBRMaterial;
  gatePurple: PBRMaterial;
  gateScarlet: PBRMaterial;
  entranceScreen: PBRMaterial;
  veilWoven: PBRMaterial;
  leather: PBRMaterial;
  ramLeather: PBRMaterial;
  acacia: PBRMaterial;
  gold: PBRMaterial;
  goldSoft: PBRMaterial;
  goldLeaf: PBRMaterial;
  bronze: PBRMaterial;
  bronzeDark: PBRMaterial;
  silver: PBRMaterial;
  water: PBRMaterial;
  stone: PBRMaterial;
  bread: PBRMaterial;
  coal: PBRMaterial;
  flame: PBRMaterial;
  foliage: PBRMaterial;
}

function pbr(scene: Scene, name: string, color: Color3, metallic: number, roughness: number): PBRMaterial {
  const material = new PBRMaterial(name, scene);
  material.albedoColor = color;
  material.metallic = metallic;
  material.roughness = roughness;
  material.environmentIntensity = 1;
  return material;
}

function loadSurface(
  scene: Scene,
  name: string,
  directory: string,
  color: Color3,
  uScale: number,
  vScale: number,
): PBRMaterial {
  const material = pbr(scene, name, color, 0, 0.86);
  const albedo = new Texture(`${directory}/albedo.jpg`, scene);
  const normal = new Texture(`${directory}/normal.jpg`, scene);
  const roughness = new Texture(`${directory}/roughness.jpg`, scene);

  for (const texture of [albedo, normal, roughness]) {
    texture.uScale = uScale;
    texture.vScale = vScale;
  }

  material.albedoTexture = albedo;
  material.bumpTexture = normal;
  material.metallicTexture = roughness;
  material.useRoughnessFromMetallicTextureGreen = true;
  material.useRoughnessFromMetallicTextureAlpha = false;
  material.useMetallnessFromMetallicTextureBlue = false;
  material.invertNormalMapY = true;
  return material;
}

function createStripedFabric(
  scene: Scene,
  name: string,
  colors: string[],
  linenNormal: BaseTexture | null,
): PBRMaterial {
  const texture = new DynamicTexture(`${name}-albedo`, { width: 512, height: 512 }, scene, true);
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;
  const stripeWidth = 512 / colors.length;

  ctx.fillStyle = "#e8dfcf";
  ctx.fillRect(0, 0, 512, 512);
  colors.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(index * stripeWidth, 0, stripeWidth * 0.72, 512);
    ctx.fillStyle = "rgba(255,255,255,.16)";
    ctx.fillRect(index * stripeWidth, 0, 3, 512);
  });
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,.06)" : "rgba(24,16,11,.035)";
    ctx.fillRect(0, y, 512, 1);
  }
  texture.update();
  texture.uScale = 2;
  texture.vScale = 1;

  const material = pbr(scene, name, Color3.White(), 0, 0.92);
  material.albedoTexture = texture;
  material.bumpTexture = linenNormal;
  material.twoSidedLighting = true;
  material.backFaceCulling = false;
  return material;
}

function createWovenScreens(scene: Scene): [PBRMaterial, PBRMaterial] {
  const path = "./assets/materials/hangings";
  const normal = new Texture(`${path}/rough-linen-normal.png`, scene);
  const roughness = new Texture(`${path}/rough-linen-roughness.png`, scene);
  for (const texture of [normal, roughness]) {
    // UV2 is in metres. Scan coverage calculated from the source's 37.8 px/cm at 1K.
    texture.coordinatesIndex = 1;
    texture.uScale = texture.vScale = 1 / 0.271;
    texture.gammaSpace = false;
    texture.anisotropicFilteringLevel = 8;
  }
  normal.level = 0.38;

  const makeScreen = (name: string, design: string) => {
    const material = pbr(scene, name, Color3.White(), 0, 1);
    material.albedoTexture = new Texture(`${path}/${design}.webp`, scene);
    material.bumpTexture = normal;
    material.invertNormalMapY = true;
    material.metallicTexture = roughness;
    material.useRoughnessFromMetallicTextureGreen = true;
    material.useRoughnessFromMetallicTextureAlpha = false;
    material.useMetallnessFromMetallicTextureBlue = false;
    material.sheen.isEnabled = true;
    material.sheen.color = new Color3(0.55, 0.44, 0.37);
    material.sheen.intensity = 0.17;
    material.sheen.roughness = 0.88;
    material.metadata = { colorAndMotifs: "reconstruction-T3", surfaceReference: "Poly Haven Rough Linen" };
    return material;
  };
  return [makeScreen("embroidered-entrance-screen", "embroidered-screen"), makeScreen("cherubim-veil-woven", "woven-veil")];
}

export function createGoldLeaf(scene: Scene): PBRMaterial {
  const material = pbr(scene, "gold-overlay-neutral-pbr", new Color3(0.92, 0.57, 0.19), 1, 0.29);
  material.environmentIntensity = 1.35;
  // Babylon expects RGB normals here, not grayscale height. Use an untextured
  // baseline until the asset pipeline produces a validated tangent-space map.
  material.bumpTexture = null;
  material.metadata = { basis: "engineering-assumption", surfaceDetail: "awaiting-baked-normal" };
  return material;
}

export function createMaterials(scene: Scene): MishkanMaterials {
  const ground = loadSurface(scene, "ground-pbr", "./assets/landscape/ground", new Color3(0.99, 0.94, 0.81), 112, 112);
  ground.roughness = 0.9;

  const linen = loadSurface(scene, "linen-pbr", "./assets/materials/linen", new Color3(0.94, 0.89, 0.79), 4, 1.5);
  linen.twoSidedLighting = true;
  linen.backFaceCulling = false;

  const linenWarm = linen.clone("linen-warm-pbr");
  linenWarm.albedoColor = new Color3(0.79, 0.68, 0.53);

  const gateBlue = createStripedFabric(scene, "woven-blue", ["#365d7b", "#e6dcc9", "#29465e", "#e6dcc9"], linen.bumpTexture);
  const gatePurple = createStripedFabric(scene, "woven-purple", ["#6e355f", "#e6dcc9", "#4d2a50", "#e6dcc9"], linen.bumpTexture);
  const gateScarlet = createStripedFabric(scene, "woven-scarlet", ["#a53a2d", "#e6dcc9", "#762a28", "#e6dcc9"], linen.bumpTexture);
  const [entranceScreen, veilWoven] = createWovenScreens(scene);

  const leather = loadSurface(scene, "outer-leather-pbr", "./assets/materials/leather", new Color3(0.54, 0.43, 0.32), 2.5, 2.5);
  leather.roughness = 0.82;
  leather.twoSidedLighting = true;
  leather.backFaceCulling = false;
  const ramLeather = leather.clone("ram-leather-pbr");
  ramLeather.albedoColor = new Color3(0.58, 0.18, 0.12);

  const acacia = loadSurface(scene, "acacia-pbr", "./assets/materials/wood", new Color3(0.56, 0.34, 0.17), 2, 1);
  acacia.roughness = 0.68;

  const gold = pbr(scene, "gold-pbr", new Color3(1.0, 0.58, 0.16), 1, 0.2);
  gold.environmentIntensity = 1.45;
  const goldSoft = gold.clone("gold-soft-pbr");
  goldSoft.albedoColor = new Color3(0.91, 0.53, 0.18);
  goldSoft.roughness = 0.34;
  const goldLeaf = createGoldLeaf(scene);

  const bronze = pbr(scene, "bronze-pbr", new Color3(0.58, 0.24, 0.08), 0.92, 0.31);
  bronze.environmentIntensity = 1.25;
  const bronzeDark = bronze.clone("bronze-dark-pbr");
  bronzeDark.albedoColor = new Color3(0.24, 0.08, 0.035);
  bronzeDark.roughness = 0.5;

  const silver = pbr(scene, "silver-pbr", new Color3(0.78, 0.79, 0.76), 1, 0.24);
  const water = pbr(scene, "water-pbr", new Color3(0.05, 0.23, 0.3), 0, 0.09);
  water.alpha = 0.78;
  water.indexOfRefraction = 1.333;
  water.subSurface.isRefractionEnabled = true;
  water.subSurface.refractionIntensity = 0.55;

  const stone = pbr(scene, "stone-pbr", new Color3(0.38, 0.31, 0.23), 0, 0.91);
  const bread = pbr(scene, "bread-pbr", new Color3(0.72, 0.45, 0.18), 0, 0.78);
  const coal = pbr(scene, "coal-pbr", new Color3(0.055, 0.032, 0.022), 0.05, 0.84);
  coal.emissiveColor = new Color3(0.45, 0.055, 0.008);
  const flame = pbr(scene, "flame-pbr", new Color3(1, 0.42, 0.04), 0, 0.25);
  flame.emissiveColor = new Color3(1.0, 0.16, 0.015);
  const foliage = pbr(scene, "foliage-pbr", new Color3(0.18, 0.25, 0.08), 0, 0.9);

  return {
    ground,
    linen,
    linenWarm,
    gateBlue,
    gatePurple,
    gateScarlet,
    entranceScreen,
    veilWoven,
    leather,
    ramLeather,
    acacia,
    gold,
    goldSoft,
    goldLeaf,
    bronze,
    bronzeDark,
    silver,
    water,
    stone,
    bread,
    coal,
    flame,
    foliage,
  };
}
