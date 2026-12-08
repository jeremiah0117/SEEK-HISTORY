import {
  ArcRotateCamera, Color3, Color4, CubeTexture, DynamicTexture, InstancedMesh,
  Material, MeshBuilder, PBRMaterial, Scene, StandardMaterial, Vector3,
} from "@babylonjs/core";
import { SANCTUARY } from "./domain/geometry-contract";

// Default world layers use the low 28 bits. The same exhibit meshes can be
// inspected independently without copying, moving or scaling the reconstruction.
const EXHIBIT_LAYER = 0x10000000;

function makeStudioFloor(scene: Scene) {
  const floor = MeshBuilder.CreateGround("exhibit-contact-shadow", { width: 1.95, height: 2.65 }, scene);
  floor.position.set(SANCTUARY.arkCenterX, SANCTUARY.floorTopY - .003, 0);
  floor.layerMask = EXHIBIT_LAYER;
  floor.isPickable = false;
  const texture = new DynamicTexture("exhibit-shadow", 256, scene, false);
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(.72, 1.05);
  const fade = ctx.createRadialGradient(0, 0, 3, 0, 0, 100);
  fade.addColorStop(0, "rgba(0,0,0,0.86)");
  fade.addColorStop(.38, "rgba(0,0,0,0.57)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(-180, -130, 360, 260);
  ctx.restore();
  texture.hasAlpha = true;
  texture.update();
  const material = new StandardMaterial("exhibit-shadow-matte", scene);
  material.diffuseTexture = texture;
  material.useAlphaFromDiffuseTexture = true;
  material.transparencyMode = Material.MATERIAL_ALPHABLEND;
  material.disableLighting = true;
  material.specularColor = Color3.Black();
  floor.material = material;
}

export function createArkDisplay(scene: Scene, camera: ArcRotateCamera) {
  let lightbox: CubeTexture | undefined;
  let restore: (() => void) | undefined;
  const frame = () => {
    // Reserve room around both ends of the poles even on a portrait phone.
    const aspect = scene.getEngine().getAspectRatio(camera);
    camera.setTarget(new Vector3(SANCTUARY.arkCenterX, .66, 0));
    camera.alpha = .42;
    camera.beta = 1.28;
    camera.radius = Math.max(3.15, 2.95 / aspect);
    camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0;
  };
  return {
    enter() {
      if (restore) { frame(); return; }
      const root = scene.getTransformNodeByName("authored-ark-placement") ?? scene.getTransformNodeByName("ark");
      if (!root) return;
      if (!lightbox) {
        lightbox = CubeTexture.CreateFromPrefilteredData("./assets/hdr/studio_small_09_128.env", scene);
        lightbox.rotationY = 1.25;
        makeStudioFloor(scene);
      }
      const meshes = root.getChildMeshes().map(mesh => ({ mesh, mask: mesh.layerMask }));
      const sources = new Set(meshes.map(({ mesh }) => mesh instanceof InstancedMesh ? mesh.sourceMesh : mesh));
      const shadowStates = [...sources].map(mesh => ({ mesh, enabled: mesh.receiveShadows }));
      const finishes = new Set(meshes.map(({ mesh }) => mesh.material).filter(m => m instanceof PBRMaterial));
      const materials = [...finishes].map(m => ({ m, reflection: m.reflectionTexture, intensity: m.environmentIntensity }));
      const clear = scene.clearColor, fog = scene.fogEnabled;
      const old = { layerMask: camera.layerMask, lowerRadiusLimit: camera.lowerRadiusLimit,
        upperRadiusLimit: camera.upperRadiusLimit, upperBetaLimit: camera.upperBetaLimit,
        panningSensibility: camera.panningSensibility, wheelPrecision: camera.wheelPrecision };
      restore = () => {
        for (const { mesh, mask } of meshes) mesh.layerMask = mask;
        for (const { mesh, enabled } of shadowStates) mesh.receiveShadows = enabled;
        for (const { m, reflection, intensity } of materials) { m.reflectionTexture = reflection; m.environmentIntensity = intensity; }
        Object.assign(camera, old);
        scene.clearColor = clear;
        scene.fogEnabled = fog;
      };
      for (const { mesh } of meshes) mesh.layerMask |= EXHIBIT_LAYER;
      for (const { mesh } of shadowStates) mesh.receiveShadows = false;
      for (const { m } of materials) {
        // The studio changes the PBR shadow sampler layout. Wait for the matching
        // shader on both enter and exit instead of drawing with the previous layout.
        m.allowShaderHotSwapping = false;
        m.reflectionTexture = lightbox;
        m.environmentIntensity = 1.15;
      }
      scene.clearColor = new Color4(.105, .091, .078, 1);
      scene.fogEnabled = false;
      camera.layerMask = EXHIBIT_LAYER;
      camera.lowerRadiusLimit = 1.05;
      camera.upperRadiusLimit = 10;
      camera.upperBetaLimit = Math.PI * .49;
      camera.panningSensibility = 0;
      camera.wheelPrecision = 60;
      frame();
    },
    exit() { restore?.(); restore = undefined; },
  };
}
