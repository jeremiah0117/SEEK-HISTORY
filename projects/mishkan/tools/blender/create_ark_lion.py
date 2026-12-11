"""Editable, reference-led lion-faced Ark. No claim of excavated authenticity.

Usage: blender --background --factory-startup --python this.py -- --render
The saved authoring scene retains separate feathers and a packed reference.
Only a disposable runtime copy is merged for GLB draw-call economy.
"""
from __future__ import annotations

import argparse
import math
from pathlib import Path
import sys

import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT = SCRIPT_DIR.parent.parent
sys.path.insert(0, str(SCRIPT_DIR))
from lion_bust import build_lion_bust

LENGTH, WIDTH, HEIGHT = 1.1125, 0.6675, 0.6675
COVER_THICKNESS = 0.037
COVER_TOP = HEIGHT + COVER_THICKNESS
MODEL_OBJECTS = []


def tag(obj, role, tier="t3"):
    obj["mishkan_role"] = role
    obj["evidence_tier"] = tier
    obj["visual_basis"] = "user_reference"
    MODEL_OBJECTS.append(obj)
    return obj


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    mat.diffuse_color = (*color, 1)
    return mat


def baked_overlay_material():
    """Bake a real tangent-space RGB normal in Blender, not grayscale-as-normal."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    mat = material("Ark_GoldOverlay_FinePeening", (.83,.46,.095), 1, .31)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    coordinate = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 95
    noise.inputs["Detail"].default_value = 2
    noise.inputs["Roughness"].default_value = .58
    links.new(coordinate.outputs["UV"], noise.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .48
    bump.inputs["Distance"].default_value = .004
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    image = bpy.data.images.new("GoldPeening_TangentNormal_1024", width=1024, height=1024, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    target = nodes.new("ShaderNodeTexImage")
    target.image = image
    nodes.active = target
    bpy.ops.mesh.primitive_plane_add(size=1)
    plane = bpy.context.object
    plane.name = "BAKE_ONLY_NormalReferencePlane"
    plane.data.materials.append(mat)
    scene.render.bake.use_selected_to_active = False
    scene.render.bake.normal_space = "TANGENT"
    scene.render.bake.margin = 8
    bpy.ops.object.bake(type="NORMAL")
    texture_dir = PROJECT / "assets-source/textures"
    texture_dir.mkdir(parents=True, exist_ok=True)
    image.filepath_raw = str(texture_dir / "ark-gold-peening-normal.png")
    image.file_format = "PNG"
    image.save()
    image.pack()
    bpy.data.objects.remove(plane, do_unlink=True)
    nodes.remove(noise)
    nodes.remove(bump)
    normal = nodes.new("ShaderNodeNormalMap")
    normal.inputs["Strength"].default_value = .55
    links.new(target.outputs["Color"], normal.inputs["Color"])
    links.new(normal.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(coordinate.outputs["UV"], target.inputs["Vector"])
    return mat


def box(name, dimensions, position, mat, bevel=0.0025, role="body", tier="t3"):
    # Millimetre foil faces end underneath the separately bevelled mouldings.
    # Micro-bevelling the thin coating creates unstable corner tangent frames;
    # the craft edge belongs to its supporting geometry, not to the foil sheet.
    if role == "gold_overlay":
        bevel = 0
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Crafted edge radius", "BEVEL")
        mod.width, mod.segments = bevel, 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
        normal = obj.modifiers.new("Weighted face normals", "WEIGHTED_NORMAL")
        bpy.ops.object.modifier_apply(modifier=normal.name)
    return tag(obj, role, tier)


def cylinder(name, radius, length, position, mat, role, axis="X"):
    rotation = (0, math.pi / 2, 0) if axis == "X" else (math.pi / 2, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=length,
                                       location=position, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Rounded end grain overlay", "BEVEL")
    bevel.width, bevel.segments = min(radius * .18, .003), 3
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    for poly in obj.data.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    return tag(obj, role)


def trim_rect(name, x, y, z, width, height, mat):
    # Four mitre-overlapping strips, within the nominal body envelope.
    box(name + "_Front", (x, width, height), (0, -(y-width)/2, z), mat, .0012, "moulding")
    box(name + "_Back", (x, width, height), (0, (y-width)/2, z), mat, .0012, "moulding")
    box(name + "_Left", (width, y-2*width, height), (-(x-width)/2, 0, z), mat, .0012, "moulding")
    box(name + "_Right", (width, y-2*width, height), ((x-width)/2, 0, z), mat, .0012, "moulding")


def build_box(gold, edge, wood):
    wall = .025  # Engineering visualization, NOT a scriptural thickness.
    leaf = .0015
    # Five independent wood-core walls form a real hollow chest.
    box("Ark_Body_WoodCore_Bottom", (LENGTH-2*leaf, WIDTH-2*leaf, wall),
        (0, 0, wall/2+leaf), wood, .001, "wood_core")
    for sign in (-1, 1):
        box(f"Ark_Body_WoodCore_Long_{sign}", (LENGTH-2*leaf, wall, HEIGHT-wall-leaf),
            (0, sign*(WIDTH/2-wall/2-leaf), (HEIGHT+wall+leaf)/2), wood, .001, "wood_core")
        box(f"Ark_Body_WoodCore_End_{sign}", (wall, WIDTH-2*wall-2*leaf, HEIGHT-wall-leaf),
            (sign*(LENGTH/2-wall/2-leaf), 0, (HEIGHT+wall+leaf)/2), wood, .001, "wood_core")
        # Exterior and interior faces are separate, physically thin surfaces.
        for interior in (False, True):
            y = WIDTH/2-leaf/2 if not interior else WIDTH/2-wall-leaf*1.5
            x = LENGTH/2-leaf/2 if not interior else LENGTH/2-wall-leaf*1.5
            suffix = "Inner" if interior else "Outer"
            long_span = LENGTH-2*wall-2*leaf if interior else LENGTH
            short_span = WIDTH-2*wall-2*leaf if interior else WIDTH-2*leaf
            # The outer panels stop at the mouldings: no coplanar overlays or
            # black z-fighting stripes on the long faces in either renderer.
            panel_height = HEIGHT if interior else HEIGHT-.044
            panel_z = HEIGHT/2 if interior else (HEIGHT+.004)/2
            box(f"Ark_Body_Gold_{suffix}_Long_{sign}", (long_span, leaf, panel_height),
                (0, sign*y, panel_z), gold, .0004, "gold_overlay", "t1")
            box(f"Ark_Body_Gold_{suffix}_End_{sign}", (leaf, short_span, panel_height),
                (sign*x, 0, panel_z), gold, .0004, "gold_overlay", "t1")
    box("Ark_Body_Gold_InnerFloor", (LENGTH-2*wall, WIDTH-2*wall, leaf),
        (0, 0, wall+leaf*1.5), gold, .0004, "gold_overlay", "t1")
    box("Ark_Body_Gold_Underside", (LENGTH, WIDTH, leaf),
        (0, 0, leaf/2), gold, .0004, "gold_overlay", "t1")
    trim_rect("Ark_Body_TopMoulding", LENGTH, WIDTH, HEIGHT-.010, .012, .020, edge)
    trim_rect("Ark_Body_BaseMoulding", LENGTH, WIDTH, .012, .012, .024, edge)
    box("Ark_Cover_MercySeat", (LENGTH, WIDTH, COVER_THICKNESS),
        (0, 0, HEIGHT+COVER_THICKNESS/2), gold, .003, "mercy_seat", "t1")
    ring_z = HEIGHT*.23
    for ysign in (-1, 1):
        y = ysign*(WIDTH/2+.095)
        for xsign in (-1, 1):
            x = xsign*(LENGTH/2-.115)
            cylinder(f"Ark_Ring_Mount_{ysign}_{xsign}", .033, .062,
                     (x, ysign*(WIDTH/2+.027), ring_z), edge, "ring_mount", axis="Y")
            bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=12,
                location=(x, y, ring_z), rotation=(0, math.pi/2, 0),
                major_radius=.075, minor_radius=.013)
            ring = bpy.context.object
            ring.name = f"Ark_Ring_{ysign}_{xsign}"
            ring.data.materials.append(edge)
            for poly in ring.data.polygons:
                poly.use_smooth = True
            tag(ring, "carrying_ring", "t1")
        cylinder(f"Ark_Pole_{ysign}", .0275, 2.25, (0, y, ring_z), gold, "carrying_pole")
        for sign in (-1, 1):
            cylinder(f"Ark_Pole_EndBand_{ysign}_{sign}", .028, .012,
                     (sign*1.099, y, ring_z), edge, "pole_band")


def feather(name, root, tip, half_width, mat, ysign, layer):
    """Closed, softly keeled feather, authored as an editable individual mesh."""
    root, tip = Vector(root), Vector(tip)
    direction = (tip-root).normalized()
    broad = Vector((-direction.z, 0, direction.x)).normalized()
    normal = direction.cross(broad).normalized()
    verts, faces = [], []
    rows, sides = 12, 8
    for row in range(rows+1):
        t = row/rows
        center = root.lerp(tip, t)
        center.y += ysign*(.017*math.sin(math.pi*t) + layer*.0015)
        width = half_width*(.10+.90*math.sin(math.pi*t)**.62)*(1-.28*t)
        thickness = .0028*(.2+.8*math.sin(math.pi*t))
        for side in range(sides):
            a = math.tau*side/sides
            point = center + broad*(width*math.cos(a)) + normal*(thickness*math.sin(a))
            verts.append(tuple(point))
    for row in range(rows):
        for col in range(sides):
            a = row*sides+col
            b = row*sides+(col+1)%sides
            faces.append((a, b, b+sides, a+sides))
    faces += [tuple(reversed(range(sides))), tuple(rows*sides+c for c in range(sides))]
    mesh = bpy.data.meshes.new(name+"_Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    tag(obj, "cherub_wing")


def build_wings(gold, edge):
    for side in (-1, 1):
        name = "Left" if side < 0 else "Right"
        for ysign in (-1, 1):
            for layer, count in enumerate((23, 21, 18)):
                for index in range(count):
                    u = (index+.25*layer)/(count-1+.5*layer)
                    root = Vector((side*(.48-.21*u), ysign*(.068+.025*u), 1.00+.29*u))
                    tip = Vector((side*(.57*math.cos(math.pi*u/2)+.020),
                                  ysign*(.065+.105*math.sin(math.pi*u)),
                                  .96+.49*math.sin(math.pi*u/2)))
                    # Coverts follow the same feather direction, in offset rows.
                    fraction = (1.0, .72, .44)[layer]
                    short_tip = root.lerp(tip, fraction)
                    short_tip.y += ysign*layer*.009
                    root.y += ysign*layer*.007
                    feather(f"Wing_{name}_{ysign}_Layer{layer}_Feather{index:02d}",
                            root, short_tip, (.026, .022, .019)[layer],
                            edge if layer == 2 else gold, ysign, layer)


def unwrap_crafted_surfaces():
    # Bevel-generated UVs can collapse into lines at box/cylinder corners,
    # producing zero-length exported tangents. Blender's standard island
    # projection gives those faces actual UV area before MikkTSpace export.
    for obj in MODEL_OBJECTS:
        if not obj.data.uv_layers:
            continue
        mesh = bmesh.new()
        mesh.from_mesh(obj.data)
        bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=1e-7)
        bmesh.ops.dissolve_degenerate(mesh, edges=list(mesh.edges), dist=1e-7)
        collapsed = [face for face in mesh.faces if face.calc_area() < 1e-14]
        if collapsed:
            bmesh.ops.delete(mesh, geom=collapsed, context="FACES_ONLY")
        mesh.to_mesh(obj.data)
        mesh.free()
        obj.data.update()
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.015)
        bpy.ops.object.mode_set(mode="OBJECT")


def stage():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1440, 1080
    scene.render.resolution_percentage = 100
    scene.world.use_nodes = True
    nodes = scene.world.node_tree.nodes
    background = nodes.get("Background")
    hdr = PROJECT / "public/assets/hdr/goegap_1k.hdr"
    if hdr.exists():
        environment = nodes.new("ShaderNodeTexEnvironment")
        environment.image = bpy.data.images.load(str(hdr))
        environment.image.pack()
        scene.world.node_tree.links.new(environment.outputs["Color"], background.inputs["Color"])
    background.inputs["Strength"].default_value = .45
    for name, position, energy, size in [
        ("Studio_Key", (1.2,-2.3,3.4), 320, 3.0),
        ("Studio_Rim", (-1.6,1.0,2.8), 450, 2.0),
        ("Studio_Fill", (2.2,2.3,1.7), 190, 2.0),
    ]:
        bpy.ops.object.light_add(type="AREA", location=position)
        light = bpy.context.object
        light.name = name
        light.data.energy, light.data.shape, light.data.size = energy, "DISK", size
        light.rotation_euler = (Vector((0,0,.65))-light.location).to_track_quat("-Z","Y").to_euler()
    mat = material("Studio_Sandstone", (.47,.43,.35), 0, .85)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.003))
    bpy.context.object.name = "Studio_Backdrop_NotExported"
    bpy.context.object.data.materials.append(mat)
    bpy.ops.object.camera_add(location=(2.10,-3.20,1.85))
    camera = bpy.context.object
    camera.name = "Camera_Reference_ThreeQuarter"
    camera.rotation_euler = (Vector((0,0,.69))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type, camera.data.ortho_scale = "ORTHO", 2.9
    scene.camera = camera
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = -.75
    reference = bpy.data.images.load(str(PROJECT / "assets-source/references/ark-lion-user-reference.png"))
    reference.pack()
    reference.name = "USER_REFERENCE_Not_Archaeological_Evidence"
    # A packed image is available in the Image Editor, without obscuring model.
    scene["reference_image"] = reference.name
    scene["evidence_policy"] = "T1 nominal dimensions/material categories; T3 user-selected lion busts, wing shape, surface finish and low ring placement."
    scene["asset_version"] = "ark_lion_reference_v1"
    scene["units_note"] = "1 Blender unit = 1 metre; chosen cubit .445 m is an engineering scale assumption."
    scene.unit_settings.system = "METRIC"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.type = "MATERIAL"


def save_export(render):
    source = PROJECT / "assets-source/ark_lion_reference_v1.blend"
    output = PROJECT / "build-assets/ark_lion_reference_v1.raw.glb"
    source.parent.mkdir(parents=True, exist_ok=True)
    output.parent.mkdir(parents=True, exist_ok=True)
    # Useful authoring groups, with independent geometry inside each group.
    collections = {}
    for obj in list(bpy.context.scene.objects):
        if obj in MODEL_OBJECTS:
            family = ("03_Lion_Busts" if obj.name.startswith("Lion_") else
                      "04_Individual_Feathers" if obj.name.startswith("Wing_") else
                      "02_Rings_And_Poles" if obj.name.startswith(("Ark_Ring", "Ark_Pole")) else
                      "01_Chest_And_Mercy_Seat")
        else:
            family = "05_Studio_Not_Exported"
        if family not in collections:
            collection = bpy.data.collections.new(family)
            bpy.context.scene.collection.children.link(collection)
            collections[family] = collection
        for previous in list(obj.users_collection):
            previous.objects.unlink(obj)
        collections[family].objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.wm.save_as_mainfile(filepath=str(source))
    if render:
        bpy.context.scene.render.filepath = str(PROJECT / "output/renders/ark-lion-v1-hero.png")
        bpy.ops.render.render(write_still=True)
        camera = bpy.context.scene.camera
        camera.location = (-.04,-1.3,1.17)
        camera.rotation_euler = (Vector((-.39,0,.97))-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.ortho_scale = .68
        bpy.context.scene.render.resolution_x = 1200
        bpy.context.scene.render.resolution_y = 1200
        bpy.context.scene.render.filepath = str(PROJECT / "output/renders/ark-lion-v1-lion-detail.png")
        bpy.ops.render.render(write_still=True)
    # Runtime-only grouping; source file already saved with editable pieces.
    groups = {}
    for obj in MODEL_OBJECTS:
        if obj.name.startswith("Lion_"):
            key = "_".join(obj.name.split("_")[:2])
        elif obj.name.startswith("Wing_"):
            key = "_".join(obj.name.split("_")[:3])
        elif obj.name.startswith("Ark_Body"):
            key = "Ark_Body_WoodCore" if "WoodCore" in obj.name else "Ark_Body_GoldOverlay"
        elif obj.name.startswith("Ark_Cover"):
            key = "Ark_Cover_MercySeat"
        else:
            key = obj.name
        groups.setdefault(key, []).append(obj)
    exported = []
    for key, objects in groups.items():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        if len(objects) > 1:
            bpy.ops.object.join()
        result = bpy.context.object
        result.name = key
        triangulate = result.modifiers.new("Portable glTF tangent topology", "TRIANGULATE")
        bpy.ops.object.modifier_apply(modifier=triangulate.name)
        exported.append(result)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in exported:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", use_selection=True,
        export_apply=True, export_yup=True, export_materials="EXPORT", export_extras=True,
        export_cameras=False, export_lights=False, export_normals=True, export_tangents=True)
    triangles = sum(sum(len(poly.vertices)-2 for poly in obj.data.polygons) for obj in exported)
    print(f"ARK_EXPORT_OK objects={len(exported)} triangles={triangles} source={source} glb={output}")


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--render", action="store_true")
    flags = args.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    overlay = baked_overlay_material()
    gold = material("Ark_SculptedGold_PBR", (.83,.46,.095), 1, .34)
    edge = material("Ark_PolishedGold_Detail", (.90,.52,.13), 1, .30)
    accent = material("Ark_RecessedGold_Detail", (.26,.12,.023), 1, .35)
    wood = material("Ark_Acacia_Core_Engineering", (.22,.095,.031), 0, .68)
    build_box(overlay, edge, wood)
    for side in (-1, 1):
        MODEL_OBJECTS.extend(build_lion_bust(side, gold, accent))
    build_wings(gold, edge)
    unwrap_crafted_surfaces()
    stage()
    save_export(flags.render)


if __name__ == "__main__":
    main()
