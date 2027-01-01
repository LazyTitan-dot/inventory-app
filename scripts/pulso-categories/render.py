"""Original miniature appliances for the Pulso inventory.

From the project root with Blender 4.3, render all icons or name individual ones:
blender --factory-startup -b -t 2 --python-exit-code 1 -P scripts/pulso-categories/render.py -- [tv phone]
The browser uses only the finished transparent WebPs. No models or textures are downloaded.
"""
import argparse
from math import cos, pi, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

cli = argparse.ArgumentParser()
cli.add_argument("icons", nargs="*")
cli.add_argument("--samples", default=64, type=int)
cli.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[2] / "public/assets/pulso/categories")
args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
args.out.mkdir(exist_ok=True, parents=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = args.samples
scene.cycles.max_bounces = 4
scene.cycles.sample_clamp_indirect = 3
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = False
scene.render.resolution_x, scene.render.resolution_y = 320, 256
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 92
scene.view_settings.view_transform = "Khronos PBR Neutral"
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (0.21, 0.31, 0.51)
camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Lens"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"


def light(location, color, power, width, height):
    data = bpy.data.lights.new("Softbox", "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", width, height
    data.energy, data.color = power, color
    panel = bpy.data.objects.new(data.name, data)
    panel.location = location
    panel.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(panel)


light((-3.6, -3, 5), (1, .97, .92), 465, 2.9, 4.8)
light((2, 2, 4), (.57, .87, 1), 610, 3.5, 1)
light((4, .3, .7), (.23, .5, 1), 103, .7, 3)
light((-.3, -4, 1), (.74, .9, 1), 72, 4.7, .85)
light((-4, 1, .8), (.25, .87, 1), 170, 1.2, 3.5)

models = []
face = (pi / 2, 0, 0)


def rgb(hexcode):
    def linear(v):
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(linear(int(hexcode[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)


def paint(hexcode, metal=0, rough=.24, glow=0):
    m = bpy.data.materials.new(hexcode)
    m.use_nodes = True
    inputs = m.node_tree.nodes["Principled BSDF"].inputs
    inputs["Base Color"].default_value = rgb(hexcode)
    inputs["Metallic"].default_value = metal
    inputs["Roughness"].default_value = rough
    inputs["Coat Weight"].default_value = .25
    if glow:
        inputs["Emission Color"].default_value = rgb(hexcode)
        inputs["Emission Strength"].default_value = glow
    return m


pearl = paint("e7f4ff", .24)
silver = paint("b9cde4", .76)
steel = paint("7e97b4", .78)
chrome = paint("d5e6f6", .96, .15)
graphite = paint("344362", .66)
navy = paint("101f37", .46)
glass = paint("07122a", .37, .12)
blue = paint("2671f9", .46)
ice = paint("7ae9ff", .37)
aqua = paint("13c1d6", .38)
purple = paint("9e66fb", .4)
coral = paint("ff5b31", .3)
amber = paint("ff970e", .12)
sugar = paint("fff3d9", .22)
led = paint("36eaff", .22, .16, 1.3)
warm = paint("ff6818", .24, .15, 1.6)


def finish(obj, material, edge, rotation):
    obj.rotation_euler = rotation
    obj.data.materials.append(material)
    if edge:
        mod = obj.modifiers.new("Rolled edge", "BEVEL")
        mod.width, mod.segments, mod.harden_normals = edge, 6, True
        obj.modifiers.new("Face highlights", "WEIGHTED_NORMAL")
    models.append(obj)
    return obj


def box(x, y, z, w, d, h, m, edge=.025, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    obj = bpy.context.object
    for v in obj.data.vertices:
        v.co.x *= w
        v.co.y *= d
        v.co.z *= h
    return finish(obj, m, min(edge, .49 * min(w, d, h)), rot)


def disk(x, y, z, radius, depth, m, edge=.015, rot=face):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=radius, depth=depth, location=(x, y, z))
    obj = bpy.context.object
    for poly in obj.data.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    return finish(obj, m, min(edge, depth * .48), rot)


def bulb(x, y, z, w, d, h, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=(x, y, z))
    obj = bpy.context.object
    obj.scale = w, d, h
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return finish(obj, m, 0, (0, 0, 0))


def wire(points, radius, m):
    c = bpy.data.curves.new("Bar", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", radius, 4
    c.use_fill_caps = True
    s = c.splines.new("POLY")
    s.points.add(len(points)-1)
    for p, xyz in zip(s.points, points):
        p.co = (*xyz, 1)
    obj = bpy.data.objects.new(c.name, c)
    scene.collection.objects.link(obj)
    return finish(obj, m, 0, (0, 0, 0))


def screen(colors):
    # A luminous, folded color field driven by object-local UVW coordinates.
    mat = paint("04071b", .5, .16, 1.16)
    tree = mat.node_tree
    split = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(tree.nodes.new("ShaderNodeTexCoord").outputs["Generated"], split.inputs[0])
    x, _, z = split.outputs

    def term(op, a, b=0):
        node = tree.nodes.new("ShaderNodeMath")
        node.operation = op
        tree.links.new(a, node.inputs[0])
        if isinstance(b, (float, int)):
            node.inputs[1].default_value = b
        else:
            tree.links.new(b, node.inputs[1])
        return node.outputs[0]

    wave = term("SINE", term("MULTIPLY", term("ADD", x, term("MULTIPLY", z, .38)), 5.55))
    curve = term("ADD", term("MULTIPLY", wave, .22), term("MULTIPLY", z, .75))
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    tree.links.new(term("ADD", curve, .12), ramp.inputs[0])
    ramp.color_ramp.interpolation = "EASE"
    els = ramp.color_ramp.elements
    els.remove(els[1])
    for n, (position, value) in enumerate(colors):
        point = els.new(position) if n else els[0]
        point.color = rgb(value)
    tree.links.new(ramp.outputs[0], tree.nodes["Principled BSDF"].inputs["Emission Color"])
    return mat


def feet(width, depth, base, material=navy):
    for x in (-1, 1):
        for y in (-1, 1):
            box(x*width, y*depth, base, .17, .17, .14, material, .045)


def indicators(x, y, z, width=.22):
    box(x, y, z, width + .12, .05, .13, glass)
    for i in range(3):
        box(x + (i - 1)*width*.34, y - .03, z, .04, .012, .05, led)


def tv():
    wave = screen([(0, "130f84"), (.22, "007cff"), (.39, "36ffed"), (.45, "25bbff"),
                   (.58, "381cb2"), (.64, "9a2dbe"), (.71, "ff41a6"), (.78, "ffc569"), (1, "eb3571")])
    box(0, .06, .13, 2.3, .22, 1.31, graphite, .09)
    box(0, -.045, .13, 2.88, .12, 1.74, chrome, .055)
    box(0, -.095, .13, 2.86, .07, 1.715, navy, .032)
    box(0, -.134, .15, 2.755, .018, 1.565, wave, .009)
    box(0, -.145, -.686, .14, .015, .018, pearl)
    for x in (-1, 1):
        wire([(x*.89, .04, -.62), (x*1.1, -.24, -.98)], .042, graphite)
        wire([(x*.89, .04, -.62), (x*1.1, .29, -.98)], .042, graphite)
        box(x*1.1, .025, -.973, .14, .64, .068, chrome)


def refrigerator():
    feet(.62, .48, -1.23)
    box(0, .05, 0, 1.54, 1.29, 2.47, graphite, .1)
    box(0, -.58, 0, 1.54, .11, 2.43, navy, .05)
    for i in (-1, 1):
        box(.394*i, -.657, .484, .763, .19, 1.51, silver, .055)
        box(.122*i, -.80, .364, .064, .092, .93, chrome, .023)
        for z in (.78, -.05):
            box(.122*i, -.768, z, .057, .1, .063, graphite)
    for z in (-.53, -1.021):
        box(0, -.653, z, 1.54, .19, .476, pearl, .055)
        box(0, -.755, z+.126, 1.25, .081, .068, chrome)
    box(-.464, -.762, .49, .426, .067, .57, graphite, .03)
    box(-.464, -.79, .49, .364, .045, .51, glass)
    box(-.464, -.81, .635, .3, .01, .023, led)
    box(-.464, -.812, .392, .14, .025, .202, steel)
    box(-.464, -.821, .264, .364, .079, .044, chrome)


def laundry(dry):
    trim = coral if dry else aqua
    feet(.61, .53, -.912)
    box(0, .05, 0, 1.59, 1.38, 1.84, silver if dry else blue, .1)
    box(0, -.627, -.104, 1.588, .234, 1.591, sugar if dry else ice, .083)
    box(0, .01, .862, 1.64, 1.55, .21, paint("ff995f", .31) if dry else pearl, .075)
    box(0, -.718, .689, 1.54, .123, .283, navy, .052)
    box(-.487, -.778, .68, .386, .05, .165, graphite)
    disk(-.058, -.805, .69, .147, .099, chrome)
    disk(-.058, -.852, .69, .12, .047, trim)
    box(-.058, -.879, .76, .02, .015, .064, pearl)
    indicators(.433, -.79, .685, .304)
    for depth, radius, material in [(.744, .622, graphite), (.79, .584, trim), (.83, .533, chrome), (.86, .491, navy)]:
        disk(0, -depth, -.126, radius, .094, material, .045)
    bulb(0, -.897, -.126, .419, .092, .419, glass)
    if dry:
        for x in (-.147, 0, .147):
            wire([(x+.029*sin(i*.58), -.993, -.292+.023*i) for i in range(15)], .024, warm)
    else:
        for row in range(2):
            wire([(-.25+i*.025, -.991, -.233+.135*row+.049*sin(i*.53)) for i in range(21)], .025, led)
    if not dry:
        box(.536, -.751, -.74, .295, .026, .151, pearl)

def phone():
    def shell(x, y, w, d, h, radius, m):
        # A rounded rectangle with a larger corner radius than its thickness.
        u, v = w*.5 - radius, h*.5 - radius
        loop = [(x + a*u + radius*cos((j + i/10)*pi/2), b*v + radius*sin((j + i/10)*pi/2))
                for j, (a, b) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]) for i in range(11)]
        n = len(loop)
        vertices = [(x, depth, z) for depth in [y-d/2, y+d/2] for x, z in loop]
        faces = [list(range(n)), list(reversed(range(n, 2*n)))]
        faces += [(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)]
        mesh = bpy.data.meshes.new("Case")
        mesh.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new("Phone", mesh)
        scene.collection.objects.link(obj)
        finish(obj, m, min(.024, d*.34), (0, 0, 0))

    panel = screen([(0, "4215bc"), (.21, "b01fe8"), (.32, "ff4e64"), (.44, "ffae4b"),
                    (.5, "ffc982"), (.57, "ff4179"), (.82, "6319d3"), (1, "3362ff")])
    shell(-.51, .27, 1.2, .184, 2.32, .19, purple)
    box(-.85, .16, .764, .46, .128, .69, graphite, .055)
    for z in (.921, .618):
        disk(-.861, .071, z, .154, .088, chrome)
        disk(-.861, .023, z, .125, .048, glass)
        bulb(-.861, .001, z, .08, .021, .08, paint("233f70", .77, .075))
        bulb(-.887, -.021, z+.027, .023, .006, .023, led)
    disk(-.491, .163, .87, .068, .066, sugar)
    shell(.374, -.12, 1.28, .203, 2.46, .193, chrome)
    shell(.374, -.221, 1.248, .065, 2.425, .182, glass)
    shell(.374, -.255, 1.154, .013, 2.337, .148, panel)
    disk(.374, -.264, 1.075, .054, .012, glass)
    box(.374, -.272, -1.063, .405, .015, .026, pearl)
    box(1.018, -.132, .327, .041, .073, .37, steel)
    box(1.018, -.132, .716, .041, .073, .178, steel)


def microwave():
    feet(.992, .516, -.694)
    box(0, 0, 0, 2.65, 1.45, 1.358, silver, .14)
    box(0, -.71, 0, 2.62, .174, 1.316, navy, .083)
    box(-.287, -.807, .006, 2.009, .09, 1.259, graphite, .044)
    box(-.349, -.852, 0, 1.679, .063, 1.024, glass)
    box(-.349, -.889, .025, 1.424, .025, .73, paint("243758", .47, .18))
    # Bright dinner plate under a serving dome.
    dome = bulb(-.34, -.922, -.119, .424, .048, .347, silver)
    for v in dome.data.vertices:
        v.co.z = max(v.co.z, 0)
    bulb(-.34, -.93, -.118, .556, .047, .042, sugar)
    disk(-.34, -.919, .239, .058, .042, chrome)
    box(.616, -.916, .003, .082, .127, .929, chrome, .04)
    box(1.009, -.808, -.016, .478, .054, 1.219, steel)
    box(1.009, -.841, .375, .398, .038, .225, glass)
    for i in range(3):
        box(.911 + i*.094, -.861, .37, .052, .012, .096, led, .006)
        for j in range(3):
            box(.882+i*.126, -.851, .157-.105*j, .083, .027, .045, silver)
    disk(1.013, -.864, -.324, .159, .12, chrome)
    disk(1.013, -.925, -.324, .126, .034, blue)
    box(1.012, -.948, -.247, .025, .017, .066, pearl)
    for i in range(7):
        box(1.324, -.28+.083*i, .235, .016, .027, .355, graphite)


def stove():
    feet(.735, .556, -.975)
    box(0, 0, -.016, 1.86, 1.53, 1.929, steel, .085)
    box(0, 0, .922, 1.892, 1.569, .173, chrome, .075)
    box(0, 0, 1.013, 1.715, 1.404, .073, navy)
    for x in (-.444, .444):
        for y in (-.351, .351):
            disk(x, y, 1.07, .303, .062, graphite, rot=(0, 0, 0))
            disk(x, y, 1.107, .235, .057, warm, rot=(0, 0, 0))
            disk(x, y, 1.128, .176, .059, glass, rot=(0, 0, 0))
            for i in range(4):
                a = pi*.5*i
                box(x+.268*cos(a), y+.268*sin(a), 1.139, .175, .06, .066, steel, .016, (0, 0, a))
    box(0, -.777, .654, 1.855, .166, .361, silver, .055)
    for x in (-.73, -.391, .391, .73):
        disk(x, -.87, .67, .13, .111, graphite)
        disk(x, -.919, .67, .108, .072, chrome)
        box(x, -.957, .737, .028, .012, .071, navy)
    indicators(0, -.858, .66, .239)
    box(0, -.778, -.199, 1.846, .211, 1.277, navy, .077)
    box(0, -.882, -.237, 1.617, .082, .906, glass, .04)
    box(0, -.92, -.273, 1.32, .029, .602, paint("602923", .45, .18))
    for z in (-.412, -.204):
        box(0, -.948, z, 1.278, .05, .028, amber)
    box(0, -.951, .332, 1.691, .133, .096, chrome, .041)
    box(0, -.767, -.903, 1.684, .154, .127, silver, .052)


def dishwasher():
    feet(.72, .487, -.991)
    box(0, .233, -.007, 1.882, 1.235, 1.97, silver, .082)
    box(0, .13, .924, 1.933, 1.506, .189, pearl, .075)
    box(0, -.413, .045, 1.743, .089, 1.593, graphite, .041)
    box(0, -.468, .073, 1.57, .042, 1.424, navy)
    for x in (-.869, .869):
        box(x, -.465, -.044, .127, .366, 1.572, chrome, .036)
    # An extended rack, with ceramic dishes tilted along their side.
    box(0, -.706, .066, 1.653, .762, .088, steel)
    for i, color in enumerate([aqua, pearl, pearl, blue, pearl, pearl, aqua]):
        disk(-.66+.202*i, -.764, .37, .383, .075, color, .037, (0, 1.35, 0))
    wire([(-.803, -.462, .34), (-.803, -1.154, .34), (.803, -1.154, .34), (.803, -.462, .34)], .029, chrome)
    for i in range(11):
        box(-.785+.156*i, -1.154, .184, .027, .027, .34, silver)
    slope = .425
    box(0, -.947, -.522, 1.883, .212, 1.128, silver, .05, (slope, 0, 0))
    box(0, -1.212, -.162, 1.781, .078, .233, graphite, .035, (slope, 0, 0))
    box(-.322, -1.256, -.187, .779, .026, .052, chrome)
    for x in (.44, .55, .66):
        disk(x, -1.254, -.183, .03, .036, led)


def air_conditioner():
    box(0, .085, .308, 3.15, .795, 1.054, silver, .154)
    box(0, -.22, .385, 3.096, .462, .93, pearl, .174)
    box(0, -.235, -.036, 2.863, .312, .403, navy, .097)
    for i in range(14):
        box(-1.275+.194*i, -.4, -.092, .038, .106, .193, steel, .012)
    for z in (-.169, -.04):
        box(0, -.455, z, 2.743, .116, .045, ice, .02, (.322, 0, 0))
    box(0, -.453, .092, 2.791, .023, .025, led)
    indicators(1.063, -.453, .461)
    # Tapering cold-air ribbons curving outward from the vent.
    for i in range(3):
        vertices = []
        for j in range(37):
            t = j / 36
            center = (i-1) * (.665 + .177*t) - .164*t
            width = .167 * sin(pi * (.109+.891*t))**.62
            for a in (-1, 0, 1):
                vertices.append((center + a*width, -.379 - 1.327*t*t,
                                 -.115 - (1.063-.173*abs(i-1))*(1-(1-t)**2) + .111*t*t - .038*abs(a)))
        mesh = bpy.data.meshes.new("Breeze")
        faces = [(j, j+3, j+4, j+1) for j in range(108) if j % 3 != 2]
        mesh.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new("Cool air", mesh)
        scene.collection.objects.link(obj)
        finish(obj, led if i==1 else aqua, 0, (0, 0, 0))


def freezer():
    feet(.881, .38, -.882)
    box(0, .01, -.224, 2.391, 1.331, 1.383, pearl, .103)
    box(0, .01, .427, 2.387, 1.313, .153, silver, .067)
    box(0, .022, .49, 2.124, 1.137, .062, aqua)
    box(0, .12, .529, 1.955, .962, .035, led)
    box(0, -.165, .548, 2.147, .137, .086, silver)
    box(0, .066, .969, 2.45, 1.359, .182, ice, .069, (-.686, 0, 0))
    box(0, .014, .9, 2.118, 1.087, .167, pearl, .064, (-.686, 0, 0))
    box(0, -.473, 1.462, .684, .14, .091, chrome, .038, (-.686, 0, 0))
    for i in range(6):
        a = i*pi/3
        dx, dz = cos(a), sin(a)
        wire([(0, -.666, -.212), (.4*dx, -.666, -.212+.4*dz)], .031, blue)
        for s in (-1, 1):
            wire([(.226*dx, -.666, -.212+.226*dz),
                  (.339*dx+s*.12*dz, -.666, -.212+.339*dz-s*.12*dx)], .024, aqua)
    indicators(.831, -.664, -.656)



def other():
    kraft = paint("fda32d", .06, .38)
    tape = paint("ffe2a2", .11, .33)
    for i in (-1, 1):
        box(i*.926, 0, -.444, .079, 1.625, 1.275, kraft)
        box(0, i*.822, -.444, 1.926, .109, 1.275, kraft)
        box(i*1.189, 0, .364, .661, 1.649, .084, amber, .029, (0, -i*.565, 0))
        box(0, i*1.121, .364, 1.882, .702, .084, kraft, .029, (i*.565, 0, 0))
    box(-.034, -.88, -.443, .283, .02, 1.259, tape)
    box(-.034, -1.122, .386, .283, .706, .085, tape, .021, (-.565, 0, 0))
    box(-.529, -.898, -.678, .582, .049, .366, sugar)
    for i, width in enumerate([2, 1, 3, 1, 2, 2, 1, 1, 2]):
        box(-.746 + .053*i, -.926, -.683, .013*width, .009, .23, navy)
    for y in (-.223, .101):
        box(.969, y, -.727, .016, .064, .396, graphite)
        wire([(.972, y-.119, -.701), (.972, y, -.492), (.972, y+.119, -.701)], .033, graphite)
    box(.969, -.059, -.961, .019, .695, .052, graphite)
    box(.342, -.118, .553, .952, .952, 1.034, aqua, .124, (.087, .18, .236))
    box(-.479, .1, .461, .774, .764, .886, purple, .14, (.059, -.221, -.142))
    bulb(-.218, -.038, 1.141, .269, .269, .269, coral)


def blender():
    up = (0, 0, 0)
    disk(0, 0, -1.073, .615, .16, navy, .057, up)
    disk(0, 0, -.812, .651, .582, coral, .107, up)
    disk(0, 0, -.534, .622, .103, chrome, .042, up)
    disk(0, 0, -.45, .473, .14, graphite, .03, up)
    disk(0, -.647, -.836, .186, .078, chrome)
    disk(0, -.698, -.836, .138, .056, navy)
    box(0, -.728, -.753, .026, .013, .068, led)
    # Fluted pitcher and liquid band.
    for z, r1, r2, depth, m in [(-.352, .411, .426, .114, ice), (.079, .426, .554, .763, amber),
                                (.484, .554, .566, .061, sugar), (.726, .563, .652, .427, ice)]:
        bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=r1, radius2=r2, depth=depth, location=(0, 0, z))
        finish(bpy.context.object, m, .02, up)
    wire([(-.266, -.309, -.291), (-.397, -.485, .905)], .036, pearl)
    for i in range(5):
        box(.085, -.441-.021*i, -.098+.152*i, .214 if i % 2 == 0 else .108, .036, .03, pearl)
    wire([(.413, 0, -.222), (.899, 0, -.026), (1.027, 0, .666), (.576, 0, .698)], .088, silver)
    disk(0, 0, .962, .704, .109, navy, .041, up)
    disk(0, 0, 1.039, .629, .138, coral, .054, up)
    disk(0, 0, 1.153, .224, .159, chrome, .033, up)


def toaster():
    feet(.777, .421, -.693)
    box(0, 0, -.588, 2.124, 1.305, .212, chrome, .092)
    box(0, 0, -.079, 2.185, 1.388, 1.16, coral, .226)
    box(0, 0, .451, 1.942, 1.182, .153, silver, .073)
    for y, h in [(.241, .886), (-.241, .664)]:
        box(0, y, .529, 1.677, .333, .133, navy, .066)
        box(0, y, h-.137, 1.206, .226, .568, amber, .096)
        box(0, y-.068, h-.137, 1.115, .161, .51, paint("f9cb78"), .075)
        bulb(0, y, h+.112, .677, .125, .208, amber)
        bulb(0, y-.058, h+.108, .617, .106, .166, paint("f9cb78"))
    box(1.097, 0, -.025, .022, .073, .712, graphite)
    box(1.164, 0, .146, .301, .369, .124, chrome, .052)
    disk(.562, -.681, -.141, .199, .111, silver)
    disk(.562, -.742, -.141, .138, .073, navy)
    box(.562, -.786, -.065, .027, .014, .074, led)
    for x in (-.615, -.385, -.155):
        disk(x, -.702, -.16, .071, .047, sugar)


builders = {
    "other": other, "blender": blender, "small_appliance": toaster,
    "phone": phone, "microwave": microwave, "stove": stove,
    "dishwasher": dishwasher, "air_conditioner": air_conditioner, "freezer": freezer,
    "tv": tv, "refrigerator": refrigerator,
    "washing_machine": lambda: laundry(False), "dryer": lambda: laundry(True),
}


def render(key):
    builders[key]()
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    lift = {"tv": 14, "refrigerator": 17, "stove": 27, "phone": 11, "air_conditioner": 15, "microwave": 17}.get(key, 21)
    elevation, azimuth = radians(lift), radians(26)
    eye = Vector((sin(azimuth)*cos(elevation), -cos(azimuth)*cos(elevation), sin(elevation)))
    rotation = (-eye).to_track_quat("-Z", "Y")
    project = rotation.inverted()
    projected = []
    for obj in models:
        item = obj.evaluated_get(deps)
        mesh = item.to_mesh()
        projected.extend(project @ (item.matrix_world @ v.co) for v in mesh.vertices)
        item.to_mesh_clear()
    xs, ys, _ = zip(*projected)
    center = rotation @ Vector(((max(xs)+min(xs))*.5, (max(ys)+min(ys))*.5, 0))
    camera.data.ortho_scale = max(max(xs) - min(xs), (max(ys) - min(ys))*1.25) / .94
    camera.rotation_euler = rotation.to_euler()
    camera.location = center + 10*eye
    scene.render.filepath = str(args.out.resolve() / (key + ".webp"))
    bpy.ops.render.render(write_still=True)
    for obj in models:
        bpy.data.objects.remove(obj, do_unlink=True)
    models.clear()


for icon in args.icons or builders:
    render(icon)
