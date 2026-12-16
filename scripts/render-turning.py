"""Original cutaway-free illustration for the scroll control. No machine tool program."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 5
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 1000, 478
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Cool studio')
scene.world.color = (.042, .054, .061)
scene.view_settings.look = 'AgX - Medium High Contrast'
folder = Path.cwd() / '.local/preview-source/turning'
folder.mkdir(exist_ok=True)


def metal(name, rgb, rough=.26, rings=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Metallic'].default_value = .95
    bsdf.inputs['Roughness'].default_value = rough
    if rings:
        wave = nodes.new('ShaderNodeTexWave')
        wave.wave_type = 'BANDS'
        wave.bands_direction = 'X'
        wave.inputs['Scale'].default_value = 31
        tex = nodes.new('ShaderNodeTexCoord')
        links.new(tex.outputs['Object'], wave.inputs['Vector'])
        scale = nodes.new('ShaderNodeMapRange')
        scale.inputs['To Min'].default_value = rough - .05
        scale.inputs['To Max'].default_value = rough + .08
        links.new(wave.outputs['Fac'], scale.inputs[0])
        links.new(scale.outputs[0], bsdf.inputs['Roughness'])
    return m


satin = metal('Stock', (.41, .47, .5), .36, True)
bright = metal('Finish', (.76, .79, .84), .18, True)
dark = metal('Gunmetal', (.12, .15, .16), .31)
jaw = metal('Clamp', (.36, .38, .4), .31)
tip = metal('Insert', (.97, .55, .078), .235)
flat = metal('Carbide', (.22, .23, .22), .32)


def block(name, pos, dimensions, mat, radius=.025, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.name, obj.dimensions = name, dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.parent = parent
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new('Edges', 'BEVEL')
    bevel.width, bevel.segments = radius, 3
    obj.modifiers.new('Normals', 'WEIGHTED_NORMAL')
    return obj


def lathe(name, profile, mat, border=100):
    verts, faces = [], []
    count = 192
    for j, (x, r) in enumerate(profile):
        for i in range(count):
            angle = i * math.tau / count
            verts.append((x, r * math.cos(angle), r * math.sin(angle)))
            if j:
                a, b = (j-1)*count, j*count
                k = (i+1) % count
                faces.append((a+i, a+k, b+k, b+i))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.materials.append(bright)
    mesh.update()
    for poly in mesh.polygons:
        if poly.index // count < border:
            poly.material_index = 1
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


bpy.ops.object.empty_add()
chuck = bpy.context.object
lathe('Chuck', [(2.48, .01), (2.48, 1.45), (2.51, 1.48), (2.51, 1.57), (2.48, 1.60),
                (2.48, 2.06), (2.54, 2.12), (2.66, 2.12), (2.67, 2.09), (2.7, 2.09),
                (2.71, 2.12), (4.8, 2.12)], dark, 0)
for i in range(3):
    bpy.ops.object.empty_add()
    mount = bpy.context.object
    mount.parent = chuck
    mount.rotation_euler.x = i * math.tau / 3
    block('Jaw', (2.27, 0, 1.44), (.6, .58, 1.0), jaw, .036, mount)
    block('Nose', (1.94, 0, 1.13), (.26, .56, .38), flat, .02, mount)
    for k in range(6):
        block('Grip', (2.07, 0, 1.426 + k*.078), (.23, .56, .04), dark, .008, mount)

bpy.ops.object.empty_add()
holder = bpy.context.object
block('Tool holder', (-.12, -.10, 1.01), (.48, .66, 1.56), dark, .046, holder)
block('Insert seat', (-.085, -.15, .345), (.46, .51, .38), flat, .028, holder)
insert = block('Cutting insert', (-.12, -.29, .208), (.31, .26, .31), tip, .022, holder)
insert.rotation_euler.y = -.61
bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=.067, depth=.028, location=(-.143, -.43, .23),
                                  rotation=(math.pi/2, 0, 0))
screw = bpy.context.object
screw.parent = holder
screw.data.materials.append(dark)


def light(pos, width, height, power, color=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=pos)
    obj = bpy.context.object
    obj.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    obj.data.shape = 'RECTANGLE'
    obj.data.size, obj.data.size_y = width, height
    obj.data.energy, obj.data.color = power, color


light((-3, -3, 5), 10, 1.2, 720)
light((0, -6, .4), 9, 1.1, 590)
light((-2, 3, 4), 8, 2, 940, (.74, .88, 1))
light((0, 1, -3), 9, 1.4, 460, (.48, .68, .84))
light((-5, 1, .6), 1.2, 6, 235)
light((3, -4, 3), 1, 4, 250)
bpy.ops.object.camera_add(location=(-5.6, -16, 5.2))
camera = scene.camera = bpy.context.object
camera.data.type, camera.data.ortho_scale = 'ORTHO', 7.65
camera.rotation_euler = (Vector((.02, 0, .23)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
# A continuous illustrative profile. X increases from the free end toward the chuck.
profile = [(-2.87,.42),(-2.81,.48),(-1.68,.48),(-1.64,.52),(-1.64,.68),(-1.59,.73),
           (-.56,.73),(-.535,.70),(-.535,.64),(-.34,.64),(-.34,.70),(-.31,.73),
           (.61,.73),(.65,.77),(.65,.89),(.70,.94),(2.55,.94)]


def swarf(x, z, frame):
    verts, faces = [], []
    for i in range(86):
        t = i / 85
        a = 14*t + .15*math.sin(frame*.5)
        for side in (-1, 1):
            verts.append((x-.035-1.10*t, -.16-.18*math.sin(a)-.36*t+side*.046,
                          z+.03+.58*t+.17*(1-math.cos(a))+side*.025*math.cos(a)))
        j = i*2
        if j:
            faces.append((j-2, j-1, j+1, j))
    mesh = bpy.data.meshes.new('Curl')
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(bright)
    obj = bpy.data.objects.new('Chip', mesh)
    scene.collection.objects.link(obj)
    obj.modifiers.new('Ribbon', 'SOLIDIFY').thickness = .009
    return obj


for frame in ([0, 12, 26, 40] if '--proof' in sys.argv else range(41)):
    x = -2.87 + max(0, min(1, (frame-3)/33))*3.57
    points = [(-2.87, .0001)]
    if frame <= 2:
        points += [(-2.87, .90), (-2.83, .94), (2.55, .94)]
        border, z = 0, .94 + .12*(3-frame)
    else:
        points.extend(p for p in profile if p[0] <= x)
        x0, z0 = points[-1]
        x1, z1 = next(p for p in profile if p[0] > x)
        z = z0+(z1-z0)*(x-x0)/(x1-x0)
        if x > x0+.0001:
            points.append((x, z))
        border = len(points)-1
        if z < .939:
            points.append((x+.005, .94))
        points.append((2.55, .94))
    part = lathe('Workpiece', points, satin, border)
    holder.location = (x-.012, 0, z+max(0,frame-36)*.21)
    chuck.rotation_euler.x = frame*.31
    chip = swarf(x, z, frame) if 4 <= frame < 36 else None
    scene.render.filepath = str(folder / f'{frame:02}.png')
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(part, do_unlink=True)
    if chip:
        bpy.data.objects.remove(chip, do_unlink=True)
