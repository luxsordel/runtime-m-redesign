"""Original studio illustration. Run in a separate background Blender process."""
import bpy
import bmesh
import math
import sys
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
draft = '--draft' in sys.argv
scene.cycles.samples = 4 if draft else 24
scene.cycles.max_bounces = 5
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 600 if draft else 1600
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Studio')
scene.world.color = (.095, .103, .12)
scene.view_settings.look = 'AgX - Medium High Contrast'
folder = Path.cwd() / '.local' / 'preview-source'

# Revolve the cross-section, including turned grooves, chamfers and recessed bore.
def turn(name, profile, segments=288):
    vertices, faces = [], []
    for radius, z in profile:
        for i in range(segments):
            theta = math.tau * i / segments
            vertices.append((radius * math.cos(theta), radius * math.sin(theta), z))
    for j in range(len(profile)):
        a, b = j * segments, (j + 1) % len(profile) * segments
        for i in range(segments):
            k = (i + 1) % segments
            faces.append((a+i, a+k, b+k, b+i))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


body = turn('Flange', [
    (.92,-.72), (1.55,-.72), (1.60,-.67), (1.60,-.50), (2.43,-.50),
    (2.50,-.43), (2.50,-.31), (2.47,-.28), (2.43,-.28), (2.43,-.21),
    (2.47,-.21), (2.50,-.18), (2.50,.20), (2.46,.24),
    (2.35,.24), (2.33,.22), (2.33,.20), (2.29,.20), (2.29,.24),
    (1.68,.24), (1.66,.22), (1.66,.19), (1.60,.19), (1.60,.24),
    (1.50,.24), (1.46,.28), (1.46,.41), (1.42,.45), (1.32,.45),
    (1.32,.49), (1.38,.49), (1.38,.78), (1.33,.83),
    (1.14,.83), (1.10,.79), (1.10,.52), (1.07,.49), (.93,.49),
    (.87,.43), (.87,-.67)
])
bpy.context.view_layer.objects.active = body
for i in range(20):
    angle = math.tau * (i + .2) / 20
    # Closed cylindrical cutters with stepped counterbores.
    profile = [(.001,-1), (.14,-1), (.14,.014), (.21,.014), (.21,.213), (.237,.24), (.237,1), (.001,1)]
    if i % 2:
        profile = [(.001,-1), (.069,-1), (.069,.216), (.093,.24), (.093,1), (.001,1)]
    tool = turn('Drill', profile, 64)
    tool.location = (1.975 * math.cos(angle), 1.975 * math.sin(angle), 0)
    # Merge the inner ring at the axis to remove the central core of the cutter.
    for v in tool.data.vertices:
        if v.co.xy.length < .002:
            v.co.x = v.co.y = 0
    bm = bmesh.new()
    bm.from_mesh(tool.data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00001)
    bm.to_mesh(tool.data)
    bm.free()
    cut = body.modifiers.new('Bore', 'BOOLEAN')
    cut.object = tool
    cut.operation = 'DIFFERENCE'
    cut.solver = 'EXACT'
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(tool, do_unlink=True)

bevel = body.modifiers.new('Edge break', 'BEVEL')
bevel.width = .007
bevel.segments = 3
bevel.use_clamp_overlap = False
bevel.harden_normals = True
for face in body.data.polygons:
    face.use_smooth = True
body.modifiers.new('Normals', 'WEIGHTED_NORMAL')
metal = bpy.data.materials.new('Turned satin steel')
metal.use_nodes = True
body.data.materials.clear()
body.data.materials.append(metal)
for face in body.data.polygons:
    face.material_index = 0
nodes, links = metal.node_tree.nodes, metal.node_tree.links
shader = nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value = (.61, .65, .71, 1)
shader.inputs['Metallic'].default_value = 1
coord = nodes.new('ShaderNodeTexCoord')
wave = nodes.new('ShaderNodeTexWave')
wave.wave_type = 'RINGS'
wave.rings_direction = 'Z'
wave.inputs['Scale'].default_value = 41
links.new(coord.outputs['Object'], wave.inputs['Vector'])
rough = nodes.new('ShaderNodeMapRange')
rough.inputs['To Min'].default_value = .18
rough.inputs['To Max'].default_value = .31
links.new(wave.outputs['Fac'], rough.inputs[0])
links.new(rough.outputs[0], shader.inputs['Roughness'])


def light(pos, width, height, power, color=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=pos)
    obj = bpy.context.object
    obj.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    obj.data.shape = 'RECTANGLE'
    obj.data.size, obj.data.size_y = width, height
    obj.data.energy, obj.data.color = power, color


light((-4, 1, 6), 3, 7, 650)
light((2, 4, 4), 1.2, 8, 460, (.80,.89,1))
light((5, 0, .8), 2, 6, 480)
light((-4,-3,.4), .75, 5, 350, (.85,.92,1))
light((1,-6,5), 1.5, 4, 210)
light((-2,3,-4), 5, 3, 430)
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 5.57
for n, (pos, roll) in enumerate([((5,-8,8), -32), ((0,-.01,12), 0), ((-6,-8,3), 12)]):
    cam.location = pos
    cam.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    cam.rotation_euler.rotate_axis('Z', math.radians(roll))
    scene.render.filepath = str(folder / ('proof.png' if draft else f'studio-{n}.png'))
    bpy.ops.render.render(write_still=True)
    if draft:
        break
