"""Gold lion-faced cherub busts for the user's reconstruction reference.

The feline anatomy and ornamental mane are a user-selected visual hypothesis,
NOT an identification of the biblical cherubim. Exodus does not specify a
single lion face. This module builds only the two busts; wings and the ark are
authored separately. Units are metres, Blender Z is up, X is the ark length.

Public entry point: build_lion_bust(side, gold_material, accent_material).
No materials, camera, scene, export, or application-wide reset is created here.
"""

from __future__ import annotations

import math

import bpy
from mathutils import Vector


def build_lion_bust(side: int, gold_material, accent_material) -> list[bpy.types.Object]:
    """Create one inward-facing, legless lion bust at an end of the cover.

    ``side=-1`` creates the left bust, facing +X. ``side=1`` creates the right
    bust, facing -X. The cover surface is Z=0.7045. Returned objects are meshes
    with baked topology so glTF export does not depend on unapplied modifiers.
    Only the supplied materials are assigned. Selection is restored on exit.
    """
    if side not in (-1, 1):
        raise ValueError("side must be -1 (left) or 1 (right)")
    prefix = "Lion_Left" if side == -1 else "Lion_Right"
    origin_x = side * 0.425
    facing = -side
    created: list[bpy.types.Object] = []
    previous_selected = list(bpy.context.selected_objects)
    previous_active = bpy.context.view_layer.objects.active

    def mesh(name, vertices, faces, material=gold_material):
        # Local u is the direction of the muzzle; v is across the head.
        points = [(origin_x + facing * p[0], p[1], p[2]) for p in vertices]
        if facing < 0:
            faces = [tuple(reversed(face)) for face in faces]
        data = bpy.data.meshes.new(f"{prefix}_{name}_Mesh")
        data.from_pydata(points, [], faces)
        data.update()
        obj = bpy.data.objects.new(f"{prefix}_{name}", data)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(material)
        for polygon in data.polygons:
            polygon.use_smooth = True
        obj["evidence_tier"] = "t3"
        obj["visual_basis"] = "user_reference"
        obj["anatomy"] = "lion_face_with_mane_no_legs"
        obj["mishkan_role"] = "cherub_bust"
        created.append(obj)
        return obj

    def ellipsoid(name, center, scale, material=gold_material, rotation=0.0, segments=24, rings=14):
        verts = []
        faces = []
        ca, sa = math.cos(rotation), math.sin(rotation)
        for row in range(rings + 1):
            phi = math.pi * row / rings
            for col in range(segments):
                theta = math.tau * col / segments
                a = scale[0] * math.sin(phi) * math.cos(theta)
                b = scale[1] * math.sin(phi) * math.sin(theta)
                verts.append((center[0] + ca * a - sa * b,
                              center[1] + sa * a + ca * b,
                              center[2] + scale[2] * math.cos(phi)))
        for row in range(rings):
            for col in range(segments):
                a = row * segments + col
                b = row * segments + (col + 1) % segments
                # The outward winding is retained before the X mirror.
                faces.append((a, a + segments, b + segments, b))
        return mesh(name, verts, faces, material)

    def bezier(points, t):
        p = [Vector(x) for x in points]
        while len(p) > 1:
            p = [a.lerp(b, t) for a, b in zip(p[:-1], p[1:])]
        return p[0]

    def strand(name, points, width, depth, material=gold_material, segments=10, sides=8, taper=True):
        """Closed smooth tapered lock/tube following a Bezier spine."""
        vertices = []
        faces = []
        previous_a = None
        for row in range(segments + 1):
            t = row / segments
            center = bezier(points, t)
            tangent = (bezier(points, min(1, t + 0.006)) -
                       bezier(points, max(0, t - 0.006))).normalized()
            # Cross-section orientation is stable even for vertical mane locks.
            if previous_a is None:
                auxiliary = Vector((1, 0, 0))
                if abs(tangent.dot(auxiliary)) > 0.94:
                    auxiliary = Vector((0, 1, 0))
                a = tangent.cross(auxiliary).normalized()
            else:
                # Parallel-transport the frame instead of changing a fallback
                # axis midway: an abrupt frame change would kink the mane.
                a = (previous_a - tangent * previous_a.dot(tangent)).normalized()
            b = tangent.cross(a).normalized()
            previous_a = a
            radius = (0.12 + 0.88 * math.sin(math.pi * t) ** 0.55) if taper else 1.0
            # A pointed tip makes each mane lock legible as swept hair.
            if taper:
                radius *= (1.0 - 0.72 * t ** 3)
            for col in range(sides):
                angle = math.tau * col / sides
                point = center + a * (math.cos(angle) * width * radius) + b * (math.sin(angle) * depth * radius)
                vertices.append(tuple(point))
        for row in range(segments):
            for col in range(sides):
                a = row * sides + col
                b = row * sides + (col + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        faces.append(tuple(reversed(range(sides))))
        faces.append(tuple(segments * sides + col for col in range(sides)))
        return mesh(name, vertices, faces, material)

    def merge_sculpt(parts):
        # Voxel union removes the primitive-ball seams. This is isolated to our
        # own temporary parts, and never joins or deletes an existing object.
        for obj in bpy.context.selected_objects:
            obj.select_set(False)
        for obj in parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        obj = parts[0]
        obj.name = f"{prefix}_SculptedHeadAndChest"
        remesh = obj.modifiers.new("Fused sculpt surface", "REMESH")
        remesh.mode = "VOXEL"
        remesh.voxel_size = 0.0035
        remesh.use_smooth_shade = True
        bpy.ops.object.modifier_apply(modifier=remesh.name)
        relax = obj.modifiers.new("Gentle sculpt smoothing", "SMOOTH")
        relax.factor = 0.7
        relax.iterations = 4
        bpy.ops.object.modifier_apply(modifier=relax.name)
        reduce = obj.modifiers.new("Runtime sculpt budget", "DECIMATE")
        reduce.ratio = 0.30
        bpy.ops.object.modifier_apply(modifier=reduce.name)
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
        # The joined Blender objects no longer exist: discard their references.
        del created[:len(parts)]
        created.insert(0, obj)
        return obj

    try:
        # Compact chest and tapered neck: no four-legged or human body. The
        # lower ornament intersects the lid slightly to form a seated join.
        volumes = [
            ellipsoid("ChestCore", (-0.029, 0, 0.785), (0.073, 0.074, 0.081)),
            ellipsoid("BackOfMane", (-0.033, 0, 0.896), (0.068, 0.087, 0.143)),
            ellipsoid("NeckCore", (0.005, 0, 0.886), (0.047, 0.060, 0.089)),
            ellipsoid("Cranium", (0.006, 0, 0.974), (0.068, 0.070, 0.075)),
            ellipsoid("Forehead", (0.038, 0, 1.008), (0.036, 0.046, 0.038)),
            ellipsoid("NasalBridge", (0.067, 0, 0.970), (0.036, 0.030, 0.038)),
            ellipsoid("CheekMinus", (0.035, -0.046, 0.953), (0.040, 0.029, 0.034)),
            ellipsoid("CheekPlus", (0.035, 0.046, 0.953), (0.040, 0.029, 0.034)),
            ellipsoid("LowerJaw", (0.057, 0, 0.923), (0.046, 0.040, 0.026)),
            ellipsoid("Chin", (0.080, 0, 0.920), (0.028, 0.029, 0.017)),
            # Paired, short and WIDE feline whisker pads, not a long canine snout.
            ellipsoid("MuzzleMinus", (0.088, -0.024, 0.944), (0.025, 0.027, 0.019)),
            ellipsoid("MuzzlePlus", (0.088, 0.024, 0.944), (0.025, 0.027, 0.019)),
        ]
        merge_sculpt(volumes)

        # Rounded ears with a shallow recessed gold cup, visible above the
        # cheeks. The darker inner gold remains a material, not a black hole.
        for sign in (-1, 1):
            suffix = "Near" if sign < 0 else "Far"
            ellipsoid(f"RoundEar_{suffix}", (-0.015, sign * 0.066, 1.034),
                      (0.016, 0.020, 0.023), rotation=sign * 0.30)
            ellipsoid(f"EarCup_{suffix}", (0.0005, sign * 0.066, 1.037),
                      (0.003, 0.011, 0.015), accent_material, rotation=sign * 0.30, segments=20, rings=10)

        # Broad triangular feline nose, with bevelled corners. Its upper width
        # and short forward projection deliberately avoid an eagle beak.
        nose_vertices = [
            (0.109, -0.022, 0.960), (0.109, 0.022, 0.960), (0.113, 0.010, 0.945),
            (0.115, 0, 0.942), (0.113, -0.010, 0.945),
            (0.100, -0.020, 0.958), (0.100, 0.020, 0.958), (0.100, 0.008, 0.945),
            (0.100, 0, 0.943), (0.100, -0.008, 0.945),
        ]
        nose_faces = [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)]
        nose_faces += [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)]
        nose = mesh("BroadCatNose", nose_vertices, nose_faces, accent_material)
        for obj in bpy.context.selected_objects:
            obj.select_set(False)
        nose.select_set(True)
        bpy.context.view_layer.objects.active = nose
        bevel = nose.modifiers.new("Soft sculpted nose edges", "BEVEL")
        bevel.width = 0.003
        bevel.segments = 3
        bpy.ops.object.modifier_apply(modifier=bevel.name)

        # Eyes sit on an oblique feline facial plane, with heavy brows and a
        # round large-cat pupil, not a human face or a slit domestic-cat pupil.
        for sign in (-1, 1):
            suffix = "Near" if sign < 0 else "Far"
            angle = sign * 0.60
            ellipsoid(f"EyeSocket_{suffix}", (0.055, sign * 0.045, 0.994),
                      (0.007, 0.019, 0.010), accent_material, rotation=angle, segments=20, rings=10)
            ellipsoid(f"EyeSurface_{suffix}", (0.060, sign * 0.048, 0.994),
                      (0.004, 0.014, 0.006), gold_material, rotation=angle, segments=20, rings=10)
            ellipsoid(f"RoundLionPupil_{suffix}", (0.063, sign * 0.050, 0.994),
                      (0.0025, 0.0043, 0.0045), accent_material, rotation=angle, segments=16, rings=8)
            strand(f"HeavyFelineBrow_{suffix}", [
                (0.071, sign * 0.027, 1.003), (0.069, sign * 0.041, 1.012),
                (0.049, sign * 0.060, 1.015), (0.030, sign * 0.065, 1.002),
            ], 0.0052, 0.0045, segments=12, sides=8)
            strand(f"LowerEyeLid_{suffix}", [
                (0.070, sign * 0.029, 0.991), (0.064, sign * 0.043, 0.984),
                (0.042, sign * 0.060, 0.987),
            ], 0.0027, 0.0024, segments=10, sides=6)
            strand(f"MuzzleMouthFold_{suffix}", [
                (0.111, 0, 0.936), (0.115, sign * 0.010, 0.926),
                (0.105, sign * 0.030, 0.924), (0.085, sign * 0.042, 0.933),
            ], 0.0016, 0.0016, accent_material, segments=12, sides=6, taper=False)
            # Three low-contrast incised whisker pores per cheek, not wires.
            for index, (v, z) in enumerate(((0.017, 0.945), (0.032, 0.943), (0.026, 0.935))):
                ellipsoid(f"WhiskerPore_{suffix}_{index}", (0.112, sign * v, z),
                          (0.0008, 0.0012, 0.0012), accent_material, segments=8, rings=6)
        strand("CentralLipSeam", [(0.113, 0, 0.944), (0.115, 0, 0.938), (0.111, 0, 0.932)],
               0.0015, 0.0015, accent_material, segments=6, sides=6, taper=False)

        # Crown flows backwards, never forwards into a horn or crest. These
        # independent, smooth locks add sculptural relief to the fused core.
        for index in range(7):
            v = (index - 3) * 0.016
            top = 1.055 - 0.013 * abs(index - 3) / 3
            strand(f"CrownMane_{index:02d}", [
                (0.013, v, top), (-0.015, v * 1.16, top + 0.014),
                (-0.061, v * 1.22, top - 0.010), (-0.085, v * 1.12, top - 0.052),
            ], 0.012, 0.0075, segments=10, sides=8)

        # Swept cheek and neck mane: wide at the cheek, tapered at the lid.
        # Layer offsets avoid a single smooth cone and preserve clear lion
        # anatomy from side views and from the ark's three-quarter camera.
        for sign in (-1, 1):
            suffix = "Near" if sign < 0 else "Far"
            for index in range(5):
                z = 1.001 - index * 0.033
                v = sign * (0.071 + 0.002 * index)
                strand(f"CheekMane_{suffix}_{index:02d}", [
                    (0.018 + index * 0.003, v, z),
                    (-0.009, sign * (0.088 - 0.002 * index), z - 0.005),
                    (-0.055, sign * (0.094 - 0.003 * index), z - 0.041),
                    (-0.084, sign * (0.072 - 0.001 * index), z - 0.069),
                ], 0.022, 0.009, segments=11, sides=8)
            for index in range(4):
                z = 0.956 - index * 0.039
                strand(f"OuterMane_{suffix}_{index:02d}", [
                    (-0.042, sign * 0.077, z), (-0.077, sign * 0.083, z - 0.022),
                    (-0.103, sign * 0.067, z - 0.065), (-0.112, sign * 0.049, z - 0.096),
                ], 0.023, 0.010, segments=10, sides=8)
            for index in range(3):
                z = 0.883 - index * 0.043
                strand(f"ChestMane_{suffix}_{index:02d}", [
                    (0.035, sign * 0.022, z), (0.039, sign * 0.051, z - 0.018),
                    (0.010, sign * 0.070, z - 0.062), (-0.045, sign * 0.076, z - 0.084),
                ], 0.016, 0.008, segments=10, sides=8)

        for index in range(7):
            v = (index - 3) * 0.019
            z = 0.914 - 0.040 * abs(index - 3) / 3
            strand(f"ThroatMane_{index:02d}", [
                (0.046, v * 0.72, z), (0.057, v * 0.95, z - 0.052),
                (0.045, v * 1.15, 0.767), (0.010, v * 1.12, 0.707),
            ], 0.015, 0.0065, segments=12, sides=8)

        # A flowing, low-profile mantle seats the bust on the cover. It is not
        # a paw, and its flat lower edge is deliberately at the cover level.
        for index in range(7):
            v = (index - 3) * 0.020
            strand(f"SeatedMantle_{index:02d}", [
                (-0.018, v * 0.75, 0.808), (-0.055, v, 0.743),
                (-0.103, v * 1.05, 0.714), (-0.126, v * 1.10, 0.706),
            ], 0.013, 0.006, segments=12, sides=8)

        for obj in created:
            obj["part_group"] = prefix
            obj["reference_note"] = "User reference: inward-facing lion bust. Shape is interpretive, not scripturally specified."
        return created
    finally:
        for obj in bpy.context.selected_objects:
            obj.select_set(False)
        for obj in previous_selected:
            if obj.name in bpy.context.view_layer.objects:
                obj.select_set(True)
        if previous_active is not None and previous_active.name in bpy.context.view_layer.objects:
            bpy.context.view_layer.objects.active = previous_active
