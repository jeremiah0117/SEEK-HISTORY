import {
  ArcRotateCamera, Color3, Color4, CubeTexture, DynamicTexture, InstancedMesh,
  Material, MeshBuilder, PBRMaterial, PointerEventTypes, Scene, StandardMaterial, Vector3,
} from "@babylonjs/core";
import { SANCTUARY } from "./domain/geometry-contract";

// Default world layers use the low 28 bits. The same exhibit meshes can be
// inspected independently without copying, moving or scaling the reconstruction.
const EXHIBIT_LAYER = 0x10000000;
export type ArkView = "overall" | "mercy" | "rings" | "lion";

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
  let transition: { elapsed: number; target: Vector3; from: Vector3; alpha: number; beta: number; radius: number; startAlpha: number; startBeta: number; startRadius: number } | undefined;
  const clearInertia = () => {
    camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0;
    camera.inertialPanningX = camera.inertialPanningY = 0;
  };
  scene.onPointerObservable.add(info => {
    if (info.type === PointerEventTypes.POINTERDOWN || info.type === PointerEventTypes.POINTERWHEEL) transition = undefined;
  });
  scene.onBeforeRenderObservable.add(() => {
    if (!transition || !restore) return;
    transition.elapsed += Math.min(.05, scene.getEngine().getDeltaTime() / 1000);
    const t = Math.min(1, transition.elapsed / .48);
    const eased = t * t * (3 - 2 * t);
    camera.setTarget(Vector3.Lerp(transition.from, transition.target, eased));
    camera.alpha = transition.startAlpha + (transition.alpha - transition.startAlpha) * eased;
    camera.beta = transition.startBeta + (transition.beta - transition.startBeta) * eased;
    camera.radius = transition.startRadius + (transition.radius - transition.startRadius) * eased;
    clearInertia();
    if (t === 1) transition = undefined;
  });
  const frame = (view: ArkView = "overall", animate = false) => {
    // Reserve room around both ends of the poles even on a portrait phone.
    const aspect = scene.getEngine().getAspectRatio(camera);
    let target = new Vector3(SANCTUARY.arkCenterX, .66, 0);
    let alpha = .42, beta = 1.28, radius = Math.max(3.15, 2.95 / aspect);
    if (view === "mercy") {
      target.y = .96; beta = .72; radius = Math.max(2.05, 1.7 / aspect);
    } else if (view === "rings" || view === "lion") {
      // Resolve actual transformed model bounds so the camera follows the GLB,
      // without changing its historical placement or scaling its geometry.
      const prefix = view === "rings" ? "Ark_Ring_" : "Lion_";
      const subjects = scene.meshes.filter(mesh => mesh.name.startsWith(prefix) && mesh.getTotalVertices() > 0);
      for (const mesh of subjects) mesh.computeWorldMatrix(true);
      subjects.sort((a, b) => b.getBoundingInfo().boundingBox.centerWorld.x - a.getBoundingInfo().boundingBox.centerWorld.x
        || b.getBoundingInfo().boundingBox.centerWorld.z - a.getBoundingInfo().boundingBox.centerWorld.z);
      if (subjects[0]) target = subjects[0].getBoundingInfo().boundingBox.centerWorld.clone();
      else target.y = view === "rings" ? .23 : 1;
      alpha = view === "rings" ? .5 : -.5;
      beta = view === "rings" ? 1.15 : 1.32;
      radius = Math.max(view === "rings" ? 1.05 : 1.15, .85 / aspect);
    }
    clearInertia();
    if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const delta = Math.atan2(Math.sin(alpha - camera.alpha), Math.cos(alpha - camera.alpha));
      transition = { elapsed: 0, target, from: camera.target.clone(), alpha: camera.alpha + delta, beta, radius,
        startAlpha: camera.alpha, startBeta: camera.beta, startRadius: camera.radius };
    } else {
      transition = undefined;
      camera.setTarget(target); camera.alpha = alpha; camera.beta = beta; camera.radius = radius;
    }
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
    focus(view: ArkView) { if (restore) frame(view, true); },
    exit() { transition = undefined; restore?.(); restore = undefined; },
  };
}
