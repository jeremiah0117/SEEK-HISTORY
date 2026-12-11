"""Create the editable and runtime tabernacle shell assets.

Blender is used only as the DCC authoring step. The exported GLB contains the
historically-specific forms that are not available as trustworthy CC0 assets:
draped cover panels, seams, guy ropes, and timber stakes.
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import bpy


def script_args() -> argparse.Namespace:
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    parser.add_argument("--blend", required=True)
    return parser.parse_args(args)


def reset_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.length_unit = "METERS"
    bpy.context.scene.unit_settings.scale_length = 1.0


def material(name: str, color: tuple[float, float, float, float], roughness: float, metallic: float = 0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def grid_surface(
    name: str,
    x_segments: int,
    y_segments: int,
    point_fn,
    mat,
    thickness: float = 0.035,
    bevel: float = 0.014,
):
    vertices = []
    uv_values = []
    for yi in range(y_segments + 1):
        v = yi / y_segments
        for xi in range(x_segments + 1):
            u = xi / x_segments
            vertices.append(point_fn(u, v))
            uv_values.append((u, v))

    faces = []
    row = x_segments + 1
    for yi in range(y_segments):
        for xi in range(x_segments):
            a = yi * row + xi
            faces.append((a, a + 1, a + 1 + row, a + row))

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        for loop_index in polygon.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            uv_layer.data[loop_index].uv = uv_values[vertex_index]

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    obj["mishkan_role"] = "covering"
    obj["evidence_tier"] = "t2"

    if thickness:
        modifier = obj.modifiers.new("Fabric Thickness", "SOLIDIFY")
        modifier.thickness = thickness
        modifier.offset = 0.0
    if bevel:
        modifier = obj.modifiers.new("Soft Fabric Edge", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
    return obj


def convert_to_mesh(obj) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj.select_set(False)


def curve_rope(name: str, points: list[tuple[float, float, float]], mat, radius: float = 0.022):
    curve = bpy.data.curves.new(name=f"{name}_Curve", type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 2
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, coordinate in zip(spline.bezier_points, points):
        point.co = coordinate
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    obj["mishkan_role"] = "guy_rope"
    obj["evidence_tier"] = "t2"
    convert_to_mesh(obj)
    return obj


def cylinder(name: str, radius: float, depth: float, location, rotation, mat, vertices: int = 12):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=depth,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.name = f"{name}_Mesh"
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


def add_top_cover(name: str, side: int, mat, z_offset: float = 0.0, width_offset: float = 0.0):
    half_length = 6.9
    half_width = 2.38 - width_offset

    def point(u: float, v: float):
        x = -half_length + u * half_length * 2
        y = side * v * half_width
        ridge = 0.25 * (1.0 - v)
        bay_phase = (u * 8.0) % 1.0
        restrained_sag = -0.045 * math.sin(math.pi * bay_phase)
        cross_ripple = 0.018 * math.sin(u * math.pi * 10.0) * math.sin(v * math.pi)
        z = 4.43 + ridge + restrained_sag + cross_ripple + z_offset
        return (x, y, z)

    return grid_surface(name, 48, 12, point, mat, thickness=0.045, bevel=0.0)


def add_side_drape(name: str, side: int, mat, y_offset: float = 0.0, z_bottom: float = 0.18):
    half_length = 6.9
    side_y = side * (2.36 + y_offset)

    def point(u: float, v: float):
        x = -half_length + u * half_length * 2
        z = z_bottom + v * (4.38 - z_bottom)
        vertical_wave = math.sin(v * math.pi) * math.sin(u * math.pi * 12.0) * 0.032
        edge_flutter = math.sin(u * math.pi * 5.0) * (1.0 - v) * 0.028
        y = side_y + side * (vertical_wave + edge_flutter)
        return (x, y, z)

    return grid_surface(name, 48, 14, point, mat, thickness=0.038, bevel=0.0)


def add_end_flap(name: str, x: float, mat):
    half_width = 2.36

    def point(u: float, v: float):
        y = -half_width + u * half_width * 2
        z = 0.2 + v * 4.22
        ripple = math.sin(u * math.pi * 7.0) * math.sin(v * math.pi) * 0.025
        return (x + ripple, y, z)

    return grid_surface(name, 18, 14, point, mat, thickness=0.04, bevel=0.0)


def build_shell() -> None:
    outer = material("Tachash_Weathered", (0.26, 0.19, 0.135, 1.0), 0.79)
    outer_north = material("Tachash_Sunbleached", (0.34, 0.27, 0.19, 1.0), 0.82)
    ram = material("Ram_Skin_Red", (0.39, 0.075, 0.042, 1.0), 0.74)
    goat = material("Goat_Hair", (0.27, 0.22, 0.165, 1.0), 0.93)
    rope = material("Flax_Rope", (0.34, 0.23, 0.12, 1.0), 0.96)
    wood = material("Acacia_Stake", (0.22, 0.105, 0.042, 1.0), 0.76)

    # Blender +Y becomes glTF -Z. Names below follow the Babylon world convention,
    # where +Z is south, so semantic cutaway controls stay correct after export.
    add_top_cover("Cover_Top_South", -1, outer)
    add_top_cover("Cover_Top_North", 1, outer_north)
    add_top_cover("Ram_Layer_South", -1, ram, z_offset=-0.09, width_offset=0.05)
    add_top_cover("Ram_Layer_North", 1, ram, z_offset=-0.09, width_offset=0.05)
    add_top_cover("Goat_Layer_South", -1, goat, z_offset=-0.17, width_offset=0.09)
    add_top_cover("Goat_Layer_North", 1, goat, z_offset=-0.17, width_offset=0.09)
    add_side_drape("Cover_Side_South", -1, outer)
    add_side_drape("Cover_Side_North", 1, outer_north)
    add_end_flap("Cover_Back_West", -6.89, outer_north)

    # Reinforced seams follow the likely panel bays. Their exact placement is T2.
    for side in (-1, 1):
        side_name = "South" if side < 0 else "North"
        for x in (-6.7, -5.0, -3.3, -1.65, 0.0, 1.65, 3.3, 5.0, 6.7):
            top_y = side * 2.31
            curve_rope(
                f"Seam_{side_name}_{x:+.2f}",
                [(x, 0.02 * side, 4.66), (x, side * 1.18, 4.53), (x, top_y, 4.39)],
                rope,
                radius=0.014,
            )

    # Guy ropes and stakes use repeated geometry and are candidates for GPU instancing.
    stake_mesh = None
    for side in (-1, 1):
        side_name = "South" if side < 0 else "North"
        for index, x in enumerate((-6.55, -4.75, -2.85, -0.95, 0.95, 2.85, 4.75, 6.55)):
            end_y = side * 5.35
            curve_rope(
                f"GuyRope_{side_name}_{index:02d}",
                [(x, side * 2.34, 4.29), (x + 0.04, side * 3.55, 2.25), (x, end_y, 0.18)],
                rope,
            )
            stake = cylinder(
                f"Stake_{side_name}_{index:02d}",
                radius=0.055,
                depth=0.62,
                location=(x, end_y, 0.24),
                rotation=(side * math.radians(19), 0, 0),
                mat=wood,
            )
            stake["mishkan_role"] = "stake"
            stake["evidence_tier"] = "t2"
            if stake_mesh is None:
                stake_mesh = stake.data
            else:
                stake.data = stake_mesh

    # Small rope collars at the ridge and lower edges add readable close-up detail.
    for x in (-5.0, -3.3, -1.65, 0.0, 1.65, 3.3, 5.0):
        cylinder(f"RidgeTie_{x:+.2f}", 0.026, 0.22, (x, 0, 4.65), (0, math.pi / 2, 0), rope, vertices=10)


def apply_modifiers() -> None:
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH" or not obj.modifiers:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        for modifier in list(obj.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=modifier.name)
            except RuntimeError:
                pass
        obj.select_set(False)


def main() -> None:
    args = script_args()
    output = Path(args.output).resolve()
    blend = Path(args.blend).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    blend.parent.mkdir(parents=True, exist_ok=True)

    reset_scene()
    build_shell()
    apply_modifiers()

    bpy.context.scene["asset_name"] = "Mishkan Tabernacle Shell"
    bpy.context.scene["license"] = "Project-authored; source measurements documented in project"
    bpy.context.scene["evidence_policy"] = "T1 dimensions; T2 drape, seam, rope and stake reconstruction"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend))
    bpy.ops.export_scene.gltf(
        filepath=str(output),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_extras=True,
        export_cameras=False,
        export_lights=False,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
    )
    print(f"EXPORT_OK {output}")


if __name__ == "__main__":
    main()
