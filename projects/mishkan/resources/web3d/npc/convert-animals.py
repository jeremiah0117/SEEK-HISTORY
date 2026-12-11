"""Convert Quaternius CC0 source .blend files to self-contained animated GLB.

Run from project root with .tools/Blender.app/Contents/MacOS/Blender
  --background --factory-startup --python resources/web3d/npc/convert-animals.py
Original archives and .blend sources are preserved unchanged.
"""
import bpy, json
from pathlib import Path
from mathutils import Vector

base = Path(__file__).resolve().parent
project = base.parents[2]
output = project / 'public/assets/npc'
output.mkdir(parents=True, exist_ok=True)
report = []
for kind in ['cow', 'sheep', 'bird']:
    bpy.ops.wm.open_mainfile(filepath=str(base / 'sources' / f'{kind}.blend'), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    keep = {'Flying', 'Idle'} if kind == 'bird' else {'Idle', 'Walk', 'WalkSlow'}
    for obj in bpy.data.objects:
        if obj.animation_data:
            obj.animation_data.action = None
            for track in list(obj.animation_data.nla_tracks):
                obj.animation_data.nla_tracks.remove(track)
    for action in list(bpy.data.actions):
        if action.name not in keep:
            bpy.data.actions.remove(action)
        else:
            action.use_fake_user = True
    # Original flat materials are converted to PBR. Muted earth colours keep
    # these general illustrative animals from asserting modern breed identity.
    palettes = {
        'cow': {'Black':(.095,.055,.032,1),'White':(.30,.17,.085,1),'Pink':(.34,.21,.14,1)},
        'sheep': {'Black':(.075,.055,.038,1),'White':(.66,.59,.46,1)},
        'bird': {'Beak':(.24,.19,.11,1),'Claws':(.20,.13,.065,1),'Head':(.12,.10,.075,1),'Wings':(.075,.055,.035,1)},
    }
    for mat in bpy.data.materials:
        colour = palettes[kind].get(mat.name, (.25,.19,.12,1))
        mat.use_nodes = True
        mat.node_tree.nodes.clear()
        shader = mat.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
        shader.inputs['Base Color'].default_value = colour
        shader.inputs['Roughness'].default_value = .86
        shader.inputs['Metallic'].default_value = 0
        out = mat.node_tree.nodes.new('ShaderNodeOutputMaterial')
        mat.node_tree.links.new(shader.outputs['BSDF'], out.inputs['Surface'])
        mat.diffuse_color = colour
    bpy.ops.object.select_all(action='DESELECT')
    for obj in scene.objects:
        if obj.type in {'MESH','ARMATURE'}:
            obj.select_set(True)
            if obj.type == 'ARMATURE':
                bpy.context.view_layer.objects.active = obj
    scene.frame_set(0)
    bpy.ops.export_scene.gltf(
        filepath=str(output / f'{kind}.glb'), export_format='GLB', use_selection=True,
        export_animations=True, export_animation_mode='ACTIONS', export_frame_range=False,
        export_rest_position_armature=True, export_force_sampling=True,
    )
    meshes = [o for o in scene.objects if o.type == 'MESH']
    for mesh in meshes: mesh.data.calc_loop_triangles()
    points = [mesh.matrix_world @ Vector(c) for mesh in meshes for c in mesh.bound_box]
    minimum=[min(v[i] for v in points) for i in range(3)]
    maximum=[max(v[i] for v in points) for i in range(3)]
    report.append({'kind':kind,'sourceBlenderBounds':{'min':minimum,'max':maximum},'triangles':sum(len(o.data.loop_triangles) for o in meshes),'actions':[{'name':a.name,'frames':list(a.frame_range),'seconds':(a.frame_range.y-a.frame_range.x)/scene.render.fps} for a in bpy.data.actions]})
(base / 'conversion-report.json').write_text(json.dumps(report, indent=2)+'\n')
