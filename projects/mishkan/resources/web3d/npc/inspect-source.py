import bpy, json
from pathlib import Path
base = Path(__file__).resolve().parent
for kind in ['cow', 'sheep', 'bird']:
    bpy.ops.wm.open_mainfile(filepath=str(base / 'sources' / f'{kind}.blend'), load_ui=False, use_scripts=False)
    bpy.context.scene.frame_set(1)
    print('NPC_SOURCE', json.dumps({
        'kind': kind, 'fps': bpy.context.scene.render.fps,
        'objects': [{'name':o.name, 'type':o.type, 'location':list(o.location), 'dimensions':list(o.dimensions), 'rotation':list(o.rotation_euler)} for o in bpy.data.objects],
        'actions': [{'name':a.name,'range':list(a.frame_range)} for a in bpy.data.actions],
        'materials':[{'name':m.name,'rgba':list(m.diffuse_color),'nodes':m.use_nodes} for m in bpy.data.materials],
        'bones':[{'object':o.name,'name':b.name,'head':list(b.head_local),'tail':list(b.tail_local)} for o in bpy.data.objects if o.type=='ARMATURE' for b in o.data.bones if any(x in b.name.lower() for x in ['head','beak','neck','tail','wing'])]
    }))
