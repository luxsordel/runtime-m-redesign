"""Illustrative three-axis machining sequence. Run in background Blender."""
import bpy
import math
import random
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples = 4
s.cycles.max_bounces = 3
s.cycles.use_denoising = True
s.render.resolution_x, s.render.resolution_y = 980, 614
s.render.resolution_percentage = 100
s.world = bpy.data.worlds.new('Studio')
s.world.color = (.055, .074, .1)
s.view_settings.look = 'AgX - Medium High Contrast'
out = Path.cwd()/'.local/preview-source/mill'
out.mkdir(exist_ok=True)


def material(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = .95
    b.inputs['Roughness'].default_value = rough
    return m


steel = material('Aluminium', (.68,.73,.81), .28)
dark = material('Bed', (.085,.12,.17), .32)
black = material('Chuck', (.024,.03,.044), .31)
grey = material('Jaws', (.24,.28,.32), .26)
gold = material('TiN', (.99,.54,.07), .24)
bright = material('Cut', (.72,.83,.97), .19)


def finish(o, m, radius):
    o.data.materials.append(m)
    if radius:
        bevel = o.modifiers.new('Edges', 'BEVEL')
        bevel.width, bevel.segments = radius, 3
        o.modifiers.new('Normals', 'WEIGHTED_NORMAL')
    return o


def box(pos, size, m, r=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.object
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o,m,r)


def cylinder(pos, radius, depth, m, r=.016):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=depth, location=pos)
    return finish(bpy.context.object,m,r)


def cut(obj, tool):
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new('Relief','BOOLEAN')
    mod.operation, mod.object, mod.solver = 'DIFFERENCE', tool, 'EXACT'
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)


for i in range(-9,10):
    box((0,i*1.14,-1.47),(24,1.02,.52),dark,.045)
box((0,0,-1.08),(7.7,5.75,.65),black,.09)
for side in [-1,1]:
    box((0,side*2.35,-.61),(7.15,.85,.95),grey,.052)
    box((0,side*2.02,-.35),(7.16,.19,.53),dark,.026)
    for x in [-2.7,2.7]:
        cylinder((x,side*2.48,-.134),.18,.03,black)
        cylinder((x,side*2.48,-.116),.105,.016,grey,.004)
plate = box((0,0,-.39),(6,3.85,.78),steel,0)
for x in [-2.52,2.52]:
    for y in [-1.46,1.46]:
        cut(plate,cylinder((x,y,0),.145,2,black,0))
        cut(plate,cylinder((x,y,.04),.245,.34,black,0))
bpy.context.view_layer.objects.active = plate
bevel = plate.modifiers.new('Stock edges', 'BEVEL')
bevel.width, bevel.segments = .018, 2
bpy.ops.object.modifier_apply(modifier=bevel.name)
bpy.ops.object.empty_add()
head = bpy.context.object
for z,r,h,m in [(1.95,.80,1.7,grey),(1.2,.73,.24,black),(1.06,.62,.13,steel),
                (.90,.55,.25,black),(.74,.48,.12,grey),(.66,.36,.065,gold),
                (.41,.247,.46,bright),(-.02,.244,.49,gold)]:
    cylinder((0,0,z),r,h,m,.014).parent = head
for i in range(4):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object
    o.dimensions=(.092,.15,.57)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for v in o.data.vertices:
        v.co.x += .225
    subdiv=o.modifiers.new('Segments','SUBSURF')
    subdiv.subdivision_type='SIMPLE'
    subdiv.levels=subdiv.render_levels=4
    twist=o.modifiers.new('Flutes','SIMPLE_DEFORM')
    twist.deform_method,twist.deform_axis,twist.angle='TWIST','Z',1.22
    o.rotation_euler.z=i*math.pi/2
    o.parent=head
    finish(o,grey,0)
for i in range(12):
    a=math.tau*i/12
    o=box((.547*math.cos(a),.547*math.sin(a),.9),(.055,.105,.18),dark,.009)
    o.rotation_euler.z=a
    o.parent=head


def lamp(x,y,z,w,h,p,color=(1,1,1)):
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    o=bpy.context.object
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.shape='RECTANGLE'
    o.data.size,o.data.size_y,o.data.energy,o.data.color=w,h,p,color


lamp(-4,4,6,9,1.4,910,(.66,.84,1))
lamp(2,5,3,2,7,550)
lamp(-4,-3,3,1.2,6,560)
lamp(5,-2,4,4,2,440,(.62,.8,1))
lamp(.5,-5,1.8,6,.45,210)
bpy.ops.object.camera_add(location=(5,-11,9))
cam=s.camera=bpy.context.object
cam.data.type,cam.data.ortho_scale='ORTHO',8.55
cam.rotation_euler=(Vector((0,0,.24))-cam.location).to_track_quat('-Z','Y').to_euler()

# Rounded slot with a stepped outline. Each pass removes actual mesh volume.
path=[(-1.88,-.99),(1.88,-.99),(1.88,.18),(.94,.18),(.94,.99),(-1.88,.99),(-1.88,-.99)]
lengths=[math.dist(a,b) for a,b in zip(path,path[1:])]


def groove(obj,a,b):
    angle=math.atan2(b[1]-a[1],b[0]-a[0])
    pts=[]
    for center,offset in [(b,-math.pi/2),(a,math.pi/2)]:
        for i in range(33):
            t=angle+offset+math.pi*i/32
            pts.append((center[0]+.271*math.cos(t),center[1]+.271*math.sin(t)))
    n=len(pts)
    mesh=bpy.data.meshes.new('Slot')
    mesh.from_pydata([(x,y,z) for z in [-.27,.55] for x,y in pts],[],
        [tuple(reversed(range(n))),tuple(range(n,n*2))]+
        [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    cutter=bpy.data.objects.new('Swept tool',mesh)
    s.collection.objects.link(cutter)
    cut(obj,cutter)


for frame in range(57):
    obj=plate.copy()
    obj.data=plate.data.copy()
    s.collection.objects.link(obj)
    plate.hide_render=True
    obj.hide_render=False
    pos=path[0]
    distance=min(1,max(0,(frame-4)/48))*sum(lengths)
    for a,b,length in zip(path,path[1:],lengths):
        if distance<.0001:
            break
        t=min(distance/length,1)
        pos=tuple(x+(y-x)*t for x,y in zip(a,b))
        groove(obj,a,pos)
        distance-=length
    # Keep the milled walls sharp where consecutive sweeps meet.
    head.location=(*pos,.013+max(0,4-frame)*.22+max(0,frame-52)*.69)
    head.rotation_euler.z=frame*.65
    chips=[]
    if 4<frame<53:
        rng=random.Random(frame)
        for i in range(15):
            a=rng.uniform(0,math.tau)
            r=rng.uniform(.31,.72)
            o=box((pos[0]+r*math.cos(a),pos[1]+r*math.sin(a),rng.uniform(.016,.17)),
                  (.09,.027,.009),bright,0)
            o.rotation_euler=(a,.7,r*11)
            chips.append(o)
    s.render.filepath=str(out/f'{frame:02}.png')
    bpy.ops.render.render(write_still=True)
    for o in [obj]+chips:
        bpy.data.objects.remove(o,do_unlink=True)
