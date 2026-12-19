import math
import os
import sys
import bpy
import bmesh

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_material(name, base_color, metallic=0.0, roughness=0.4, emission_color=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission_color is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

def create_lofted_hull(iron_mat):
    stations = [
        (-4.20, 0.03, 0.03,  0.00),
        (-3.60, 0.20, 0.22,  0.00),
        (-2.70, 0.44, 0.48,  0.02),
        (-1.60, 0.58, 0.62,  0.04),
        (-0.40, 0.64, 0.68,  0.05),
        ( 0.60, 0.63, 0.66,  0.05),
        ( 1.70, 0.55, 0.58,  0.04),
        ( 2.80, 0.38, 0.40,  0.02),
        ( 3.65, 0.18, 0.19,  0.00),
        ( 4.25, 0.04, 0.04, -0.02),
    ]
    segs = 48

    mesh = bpy.data.meshes.new("NautilusHullMesh")
    obj = bpy.data.objects.new("NautilusHull", mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    rings = []

    for y, rx, rz, z_shift in stations:
        ring = []
        for i in range(segs):
            ang = (i / segs) * math.tau
            x = math.cos(ang) * rx
            z = math.sin(ang) * rz
            if z > rx * 0.55:
                z = rx * 0.55 + (z - rx * 0.55) * 0.35
            if z < -rz * 0.65:
                z = -rz * 0.65 + (z + rz * 0.65) * 0.45
            ring.append(bm.verts.new((x, y, z + z_shift)))
        rings.append(ring)

    for r_idx in range(len(rings) - 1):
        r0 = rings[r_idx]
        r1 = rings[r_idx + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    for poly in mesh.polygons:
        poly.use_smooth = True

    obj.data.materials.append(iron_mat)
    return obj

def add_bow_spur(iron_mat):
    bpy.ops.mesh.primitive_cone_add(
        vertices=4,
        radius1=0.14,
        radius2=0.01,
        depth=1.35,
        location=(0.0, 4.78, -0.02),
    )
    ram = bpy.context.active_object
    ram.name = "BowSpur"
    ram.rotation_euler = (math.radians(90), 0.0, math.radians(45))
    ram.scale = (1.15, 0.72, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    ram.data.materials.append(iron_mat)

def add_wheelhouse_and_beacon(iron_mat, brass_mat, lantern_mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 1.55, 0.56))
    wh = bpy.context.active_object
    wh.name = "Wheelhouse"
    wh.scale = (0.38, 0.92, 0.24)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    wh.data.materials.append(iron_mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.16, depth=0.14, location=(0.0, 1.48, 0.72))
    cupola = bpy.context.active_object
    cupola.name = "WheelhouseCupola"
    cupola.data.materials.append(brass_mat)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.075, location=(0.0, 2.08, 0.58))
    lens = bpy.context.active_object
    lens.name = "RuhmkorffBeacon"
    lens.data.materials.append(lantern_mat)

def add_dorsal_ridge_and_fins(iron_mat, brass_mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.35, 0.52))
    ridge = bpy.context.active_object
    ridge.name = "DorsalRidge"
    ridge.scale = (0.22, 3.3, 0.08)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ridge.data.materials.append(iron_mat)

    for side, label in ((-1, "Left"), (1, "Right")):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.86, -2.15, -0.02))
        fin = bpy.context.active_object
        fin.name = f"DiveFin_{label}"
        fin.scale = (0.68, 0.36, 0.04)
        fin.rotation_euler = (0.0, math.radians(-side * 10), math.radians(side * 16))
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        fin.data.materials.append(iron_mat)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -4.15, 0.0))
    rudder = bpy.context.active_object
    rudder.name = "SternRudder"
    rudder.scale = (0.05, 0.55, 0.78)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    rudder.data.materials.append(brass_mat)

def add_saloon_viewports(brass_mat, saloon_mat):
    y_positions = (-0.95, -0.35, 0.25, 0.85)
    for side in (-1, 1):
        for idx, y in enumerate(y_positions):
            x_pos = side * 0.56
            z_pos = 0.06

            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.11, depth=0.06, location=(x_pos, y, z_pos))
            frame = bpy.context.active_object
            frame.name = f"PortFrame_{side}_{idx}"
            frame.rotation_euler = (0.0, math.radians(90), 0.0)
            frame.data.materials.append(brass_mat)

            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.085, location=(side * 0.58, y, z_pos))
            glass = bpy.context.active_object
            glass.name = f"PortGlass_{side}_{idx}"
            glass.scale = (0.35, 1.0, 1.0)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            glass.data.materials.append(saloon_mat)

def add_propeller(brass_mat):
    hub_y = -4.55
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.08, depth=0.26, location=(0.0, hub_y, 0.0))
    hub = bpy.context.active_object
    hub.name = "PropellerHub"
    hub.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    hub.data.materials.append(brass_mat)

    for i in range(4):
        angle = (i / 4.0) * math.tau
        bx = math.cos(angle) * 0.22
        bz = math.sin(angle) * 0.22
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, hub_y - 0.08, bz))
        blade = bpy.context.active_object
        blade.name = f"PropBlade_{i}"
        blade.scale = (0.08, 0.025, 0.30)
        blade.rotation_euler = (0.0, angle, math.radians(24))
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        blade.data.materials.append(brass_mat)

def main():
    out_path = sys.argv[-1] if "--" in sys.argv else "assets/nautilus.glb"
    out_abs = os.path.abspath(out_path)
    os.makedirs(os.path.dirname(out_abs), exist_ok=True)

    clear_scene()

    iron_mat = make_material("RivetedIron", (0.12, 0.16, 0.19), metallic=0.85, roughness=0.38)
    brass_mat = make_material("BrassTrim", (0.72, 0.55, 0.26), metallic=0.92, roughness=0.26)
    saloon_mat = make_material("SaloonAmber", (1.0, 0.76, 0.38), emission_color=(1.0, 0.58, 0.16), emission_strength=2.2)
    lantern_mat = make_material("RuhmkorffGlow", (0.76, 0.96, 1.0), emission_color=(0.35, 0.82, 1.0), emission_strength=3.2)

    create_lofted_hull(iron_mat)
    add_bow_spur(iron_mat)
    add_wheelhouse_and_beacon(iron_mat, brass_mat, lantern_mat)
    add_dorsal_ridge_and_fins(iron_mat, brass_mat)
    add_saloon_viewports(brass_mat, saloon_mat)
    add_propeller(brass_mat)

    bpy.ops.export_scene.gltf(
        filepath=out_abs,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )

if __name__ == "__main__":
    main()
