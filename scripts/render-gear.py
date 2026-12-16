"""Decorative gear study for the design review, rendered with Blender in background mode."""
import math
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Softbox')
scene.world.color = (.055, .061, .096)
scene.view_settings.look = 'AgX - Medium High Contrast'
folder = Path.cwd() / '.local/preview-source'

metal = bpy.data.materials.new('Brushed alloy')
metal.use_nodes = True
nodes, links = metal.node_tree.nodes, metal.node_tree.links
bsdf = nodes.get('Principled BSDF')
bsdf.inputs['Base Color'].default_value = (.61, .65, .71, 1)
bsdf.inputs['Metallic'].default_value = 1
wave = nodes.new('ShaderNodeTexWave')
wave.wave_type = 'RINGS'
wave.rings_direction = 'Z'
wave.inputs['Scale'].default_value = 46
coord = nodes.new('ShaderNodeTexCoord')
links.new(coord.outputs['Object'], wave.inputs['Vector'])
rough = nodes.new('ShaderNodeMapRange')
rough.inputs['To Min'].default_value = .18
rough.inputs['To Max'].default_value = .34
links.new(wave.outputs['Fac'], rough.inputs[0])
links.new(rough.outputs[0], bsdf.inputs['Roughness'])

# Cross-section of a recessed wheel with a helical outer rim.
profile = [(.76, -.86), (.98, -.86), (1.04, -.80), (1.04, -.44), (1.73, -.44),
           (1.73, -.65), (1.79, -.71), (2.05, -.71)]
profile += [(0, -.71 + 1.42 * step / 14) for step in range(15)]
profile += [(2.05, .71), (1.94, .71), (1.92, .68), (1.89, .68), (1.87, .71),
            (1.79, .71), (1.73, .65), (1.73, .29), (1.67, .23), (1.17, .23),
            (1.11, .29), (1.11, .71), (1.07, .75), (1.01, .75), (1.01, .85),
            (.98, .88), (.76, .88), (.70, .82), (.70, -.80)]
teeth = 32
tooth = [(0, 2.12), (.10, 2.12), (.16, 2.14), (.24, 2.37), (.33, 2.52),
         (.67, 2.52), (.76, 2.37), (.84, 2.14), (.90, 2.12)]
steps = teeth * len(tooth)
verts, faces = [], []
for j, (radius, z) in enumerate(profile):
    for i in range(steps):
        phase, depth = tooth[i % len(tooth)]
        angle = math.tau * (i // len(tooth) + phase) / teeth + z * .202
        r = radius or depth
        verts.append((r * math.cos(angle), r * math.sin(angle), z))
        a = j * steps
        b = (j + 1) % len(profile) * steps
        k = (i + 1) % steps
        faces.append((a+i, a+k, b+k, b+i))
mesh = bpy.data.meshes.new('Rim')
mesh.from_pydata(verts, [], faces)
mesh.update()
gear = bpy.data.objects.new('Wheel', mesh)
scene.collection.objects.link(gear)
gear.data.materials.append(metal)
bpy.context.view_layer.objects.active = gear
for i in range(8):
    angle = math.tau * i / 8
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.182, depth=2.2,
        location=(1.416 * math.cos(angle), 1.416 * math.sin(angle), 0))
    tool = bpy.context.object
    bpy.context.view_layer.objects.active = gear
    cut = gear.modifiers.new('Bore', 'BOOLEAN')
    cut.object, cut.operation, cut.solver = tool, 'DIFFERENCE', 'EXACT'
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(tool, do_unlink=True)

bevel = gear.modifiers.new('Highlights', 'BEVEL')
bevel.width, bevel.segments, bevel.harden_normals = .012, 3, True
bevel.use_clamp_overlap = False
for polygon in gear.data.polygons:
    polygon.use_smooth = True
gear.modifiers.new('Normals', 'WEIGHTED_NORMAL')


def softbox(pos, w, h, power, color=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    lamp.data.shape = 'RECTANGLE'
    lamp.data.size, lamp.data.size_y = w, h
    lamp.data.energy, lamp.data.color = power, color


softbox((-4, 1, 6), 3, 7, 810)
softbox((2, 4, 4), 1, 8, 660, (.64, .70, 1))
softbox((5, 0, .8), 2, 6, 480)
softbox((-4, -3, .4), 1, 5, 600, (.32, .25, 1))
softbox((1, -6, 5), 1.5, 4, 240)
softbox((-2, 3, -4), 5, 3, 640, (.42, .32, 1))
bpy.ops.object.camera_add()
camera = scene.camera = bpy.context.object
camera.data.type, camera.data.ortho_scale = 'ORTHO', 5.55
for i, (pos, roll) in enumerate([((5, -8, 7.6), 32), ((0, -.001, 12), 0), ((-6, -8, 2.4), -15)]):
    camera.location = pos
    camera.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    camera.rotation_euler.rotate_axis('Z', math.radians(roll))
    scene.render.filepath = str(folder / f'gear-{i}.png')
    bpy.ops.render.render(write_still=True)
