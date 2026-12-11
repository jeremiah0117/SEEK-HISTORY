"""Local visual inspection of exported GLBs; not a runtime screenshot."""
import bpy, math
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
project=base.parents[2]
for kind in ['cow','sheep','bird']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(project/'public/assets/npc'/f'{kind}.glb'))
    imported=list(bpy.context.scene.objects)
    meshes=[o for o in imported if o.type=='MESH']
    points=[o.matrix_world @ Vector(v) for o in meshes for v in o.bound_box]
    minimum=Vector([min(v[i] for v in points) for i in range(3)])
    maximum=Vector([max(v[i] for v in points) for i in range(3)])
    center=(minimum+maximum)/2
    radius=max(maximum-minimum)
    bpy.ops.object.camera_add(location=center+Vector((1.3,-1.55,.8))*radius)
    camera=bpy.context.object
    camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO';camera.data.ortho_scale=radius*1.32
    scene=bpy.context.scene;scene.camera=camera
    scene.world=bpy.data.worlds.new('studio');scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.24,.24,1)
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.7
    bpy.ops.object.light_add(type='AREA',location=center+Vector((0,-1,2))*radius)
    light=bpy.context.object;light.data.energy=150*radius**2;light.data.shape='DISK';light.data.size=radius
    light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES';scene.cycles.samples=16
    scene.render.resolution_x=640;scene.render.resolution_y=480;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
    scene.render.filepath=str(base/f'{kind}-glb-check.png')
    bpy.ops.render.render(write_still=True)
