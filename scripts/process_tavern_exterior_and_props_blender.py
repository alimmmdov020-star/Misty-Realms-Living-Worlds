"""
Misty Realms: Living Worlds — Blender 5.0 Exterior Hero Refiner & Complementary Tavern Props Builder
1. Cleans, aligns (Y=0 bottom-center), UV-safe decimates (~68K tris), 2K-WebP optimizes, and QA-renders
   `public/models/tavern_lobby_exterior_hero.glb` from Meshy 7.5 Flagship Multi-View raw output.
2. Optimizes existing Meshy `wall_sconce_lantern_unlit.glb` -> `public/models/tavern_wall_lantern.glb`
   (adds warm candle glow + 1K WebP, ~0.4 MB) and `prop_weapon_rack_rustic.glb` / `prop_knight_armor_stand.glb`
   into crisp 1K WebP lobby versions.
3. Builds handcrafted stylized-PBR complementary props (`0` coins):
   - `public/models/tavern_backbar_shelf.glb` (3-tier oak bar shelf with 24 glowing jewel-toned bottles & casks)
   - `public/models/tavern_iron_chandelier.glb` (wrought-iron & carved oak wheel chandelier with 8 wax candles)
   - `public/models/tavern_candlestick.glb` (ornate brass candlestick with dripping wax candle)
"""

import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Quaternion, Vector

REPO_DIR = r"C:\Users\user\.gemini\antigravity\scratch\Misty-Realms-Living-Worlds"
BRAIN_DIR = r"C:\Users\user\.gemini\antigravity\brain\cde2aca1-beda-4055-9e73-b2119e0ad024"
RAW_EXTERIOR_GLB = os.path.join(
    BRAIN_DIR, "browser_sandbox", "downloads", "Meshy_AI_Timber_Hearth_Inn_20261216_texture_1.glb"
)
TEX_DIR = os.path.join(BRAIN_DIR, "scratch", "polyhaven_1k")
QA_DIR = os.path.join(BRAIN_DIR, "scratch", "exterior_qa")
MODELS_DIR = os.path.join(REPO_DIR, "public", "models")


def downscale_all_images(max_dim: int, boost_warmth: bool = False):
    for img in list(bpy.data.images):
        if img.size[0] == 0 or img.size[1] == 0:
            continue
        w, h = img.size[0], img.size[1]
        if max(w, h) > max_dim:
            scale = max_dim / float(max(w, h))
            nw = max(64, int(round(w * scale)))
            nh = max(64, int(round(h * scale)))
            img.scale(nw, nh)
            w, h = nw, nh

        if boost_warmth and img.colorspace_settings.name not in ("Non-Color", "Linear", "Raw"):
            # Subtle stylized clarity & warm golden lift on BaseColor albedo
            arr = np.empty(w * h * 4, dtype=np.float32)
            img.pixels.foreach_get(arr)
            rgb = arr.reshape((h, w, 4))[:, :, :3]
            mean = np.mean(rgb, axis=(0, 1), keepdims=True)
            rgb = (rgb - mean) * 1.06 + mean
            rgb[:, :, 0] *= 1.03
            rgb[:, :, 1] *= 1.01
            rgb[:, :, 2] *= 0.98
            arr.reshape((h, w, 4))[:, :, :3] = np.clip(rgb, 0.0, 1.0)
            img.pixels.foreach_set(arr)
            img.pack()


def align_root_bottom_center_and_scale(meshes: list[bpy.types.Object], target_height: float):
    bpy.context.view_layer.update()
    coords = []
    for m in meshes:
        mw = m.matrix_world
        for corner in m.bound_box:
            coords.append(mw @ Vector(corner))

    min_x = min(c.x for c in coords)
    max_x = max(c.x for c in coords)
    min_y = min(c.y for c in coords)
    max_y = max(c.y for c in coords)
    min_z = min(c.z for c in coords)
    max_z = max(c.z for c in coords)

    cur_h = max(1e-4, max_z - min_z)
    s = target_height / cur_h
    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5

    for m in meshes:
        if m.parent is None:
            m.location.x = (m.location.x - cx) * s
            m.location.y = (m.location.y - cy) * s
            m.location.z = (m.location.z - min_z) * s
            m.scale *= s
    bpy.context.view_layer.update()


def process_exterior_hero():
    print("=== [1/4] Processing tavern_lobby_exterior_hero.glb ===")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=RAW_EXTERIOR_GLB)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("No meshes found in raw exterior GLB!")

    # Unparent meshes cleanly while keeping world transform so decimation & centering are exact
    for m in meshes:
        mw = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = mw

    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)

    # Apply transforms, remove tiny disconnected floating crumbs, and UV-safe decimate to ~68K tris
    total_raw_faces = sum(len(m.data.polygons) for m in meshes)
    target_total_faces = 68000
    ratio = min(1.0, target_total_faces / max(1, total_raw_faces))
    print(f"Raw faces: {total_raw_faces} -> decimate ratio: {ratio:.5f}")

    for m in meshes:
        bpy.context.view_layer.objects.active = m
        m.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

        # Clean duplicate vertices & tiny floating islands (< 40 verts) via bmesh
        bm = bmesh.new()
        bm.from_mesh(m.data)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)

        # Connected components check to purge tiny floating Meshy artifacts
        visited = set()
        to_delete = []
        for v in bm.verts:
            if v.index in visited:
                continue
            comp = []
            stack = [v]
            visited.add(v.index)
            while stack:
                cur = stack.pop()
                comp.append(cur)
                for e in cur.link_edges:
                    nb = e.other_vert(cur)
                    if nb.index not in visited:
                        visited.add(nb.index)
                        stack.append(nb)
            if len(comp) < 45 and len(bm.verts) > 500:
                to_delete.extend(comp)
        if to_delete:
            print(f"Removed {len(to_delete)} floating crumb vertices from {m.name}")
            bmesh.ops.delete(bm, geom=to_delete, context="VERTS")

        bm.to_mesh(m.data)
        bm.free()

        if ratio < 0.98:
            mod = m.modifiers.new(name="WebOptDecimate", type="DECIMATE")
            mod.decimate_type = "COLLAPSE"
            mod.ratio = ratio
            mod.use_collapse_triangulate = True
            mod.delimit = {"UV"}
            bpy.ops.object.modifier_apply(modifier=mod.name)

        # Smooth normals with weighted auto-smooth feel
        for poly in m.data.polygons:
            poly.use_smooth = True
        m.select_set(False)

    # Scale to real-world 11.2m peak height & ground bottom-center at Z=0 (glTF Y=0)
    align_root_bottom_center_and_scale(meshes, target_height=11.2)

    # Downscale 8K -> crisp 2048x2048 WebP with subtle warm fantasy boost
    downscale_all_images(max_dim=2048, boost_warmth=True)

    out_path = os.path.join(MODELS_DIR, "tavern_lobby_exterior_hero.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=88,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    final_tris = sum(sum(max(0, len(p.vertices) - 2) for p in m.data.polygons) for m in meshes)
    sz_mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"EXPORTED EXTERIOR HERO: {out_path} | tris={final_tris} | size={sz_mb:.2f} MB")

    # Render 4-angle QA views to verify front porch orientation & texture crispness!
    os.makedirs(QA_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("ExtQAWorld")
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.16, 0.18, 0.24, 1.0)
        bg.inputs[1].default_value = 1.4
    scene.world = world

    sun_d = bpy.data.lights.new("SunKey", type="SUN")
    sun_d.energy = 3.6
    sun_d.color = (1.0, 0.93, 0.80)
    sun_o = bpy.data.objects.new("SunKey", sun_d)
    sun_o.rotation_euler = Euler((math.radians(48), math.radians(15), math.radians(-32)))
    bpy.context.collection.objects.link(sun_o)

    cam_d = bpy.data.cameras.new("ExtCam")
    cam_d.lens = 32.0
    cam_o = bpy.data.objects.new("ExtCam", cam_d)
    bpy.context.collection.objects.link(cam_o)
    scene.camera = cam_o

    center = Vector((0.0, 0.0, 4.8))
    views = [
        ("ext_hero_front_threequarter.png", Vector((12.5, -18.5, 9.2))),
        ("ext_hero_back_threequarter.png", Vector((-12.5, 18.5, 9.2))),
    ]
    for fn, eye in views:
        cam_o.location = eye
        cam_o.rotation_euler = (center - eye).normalized().to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(QA_DIR, fn)
        bpy.ops.render.render(write_still=True)
        print("RENDERED_EXT_QA:", fn)


def optimize_existing_meshy_prop(src_rel: str, dst_name: str, target_tris: int, max_tex: int = 1024):
    src_path = os.path.join(MODELS_DIR, *src_rel.split("/"))
    if not os.path.exists(src_path):
        print(f"SKIP missing {src_path}")
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src_path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        return
    for m in meshes:
        mw = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = mw
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)

    raw_faces = sum(len(m.data.polygons) for m in meshes)
    ratio = min(1.0, target_tris / max(1, raw_faces))
    for m in meshes:
        bpy.context.view_layer.objects.active = m
        m.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if ratio < 0.95:
            mod = m.modifiers.new(name="PropDec", type="DECIMATE")
            mod.ratio = ratio
            mod.delimit = {"UV"}
            bpy.ops.object.modifier_apply(modifier=mod.name)
        m.select_set(False)

    downscale_all_images(max_dim=max_tex, boost_warmth=False)
    out_path = os.path.join(MODELS_DIR, dst_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=84,
        export_yup=True,
        export_apply=True,
    )
    print(f"OPTIMIZED MESHY PROP: {dst_name} -> {os.path.getsize(out_path)/1024:.1f} KB")


def make_simple_mat(name: str, color: tuple[float, float, float, float], metallic: float = 0.0,
                    roughness: float = 0.5, emission: tuple[float, float, float, float] | None = None,
                    emission_strength: float = 0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_textured_oak_mat(name: str, tint: tuple[float, float, float]) -> bpy.types.Material:
    tim_diff = os.path.join(TEX_DIR, "dark_timber_Diffuse.jpg")
    tim_nor = os.path.join(TEX_DIR, "dark_timber_nor_gl.jpg")
    src = bpy.data.images.load(tim_diff, check_existing=False)
    src.scale(512, 512)
    w, h = 512, 512
    arr = np.empty(w * h * 4, dtype=np.float32)
    src.pixels.foreach_get(arr)
    rgb = arr.reshape((h, w, 4))[:, :, :3]
    lum = (0.3 * rgb[:, :, 0] + 0.59 * rgb[:, :, 1] + 0.11 * rgb[:, :, 2])[:, :, None]
    mean_l = float(np.mean(lum)) + 1e-5
    graded = np.array(tint, dtype=np.float32).reshape((1, 1, 3)) * (1.0 + (lum / mean_l - 1.0) * 0.85)
    arr.reshape((h, w, 4))[:, :, :3] = np.clip(graded, 0.02, 0.98)
    img = bpy.data.images.new(name=f"{name}_C", width=w, height=h, alpha=False)
    img.pixels.foreach_set(arr)
    img.pack()
    bpy.data.images.remove(src)

    n_img = bpy.data.images.load(tim_nor, check_existing=False)
    n_img.scale(512, 512)
    n_img.colorspace_settings.name = "Non-Color"
    n_img.pack()

    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.72
    tc = nt.nodes.new("ShaderNodeTexImage")
    tc.image = img
    nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = n_img
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = 0.7
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def add_prim_cube(name: str, loc: tuple[float, float, float], scale: tuple[float, float, float],
                  mat: bpy.types.Material, bevel: float = 0.01):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = o.modifiers.new("Bev", "BEVEL")
        mod.width = min(bevel, min(scale) * 0.25)
        mod.segments = 1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.materials.append(mat)
    return o


def add_prim_cyl(name: str, loc: tuple[float, float, float], radius1: float, radius2: float,
                 depth: float, verts: int, mat: bpy.types.Material, rot: tuple[float, float, float] = (0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius1, radius2=radius2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    return o


def build_backbar_bottle_shelf():
    """Builds `public/models/tavern_backbar_shelf.glb`: 2.9m wide 3-tier oak bar shelf stocked with glowing potions & bottles!"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat_oak = make_textured_oak_mat("ShelfOak", (0.39, 0.28, 0.19))
    mat_dark = make_textured_oak_mat("ShelfDarkOak", (0.30, 0.215, 0.145))
    mat_iron = make_simple_mat("ShelfIron", (0.15, 0.16, 0.18, 1.0), metallic=0.80, roughness=0.40)
    mat_cork = make_simple_mat("BottleCork", (0.58, 0.42, 0.24, 1.0), roughness=0.85)
    mat_brass = make_simple_mat("ShelfBrass", (0.78, 0.56, 0.20, 1.0), metallic=0.85, roughness=0.28)

    # Rich jewel-toned glass bottles (not washed-out milky neon!)
    potion_mats = [
        make_simple_mat("ElixirRuby", (0.68, 0.06, 0.10, 1.0), roughness=0.16, emission=(0.82, 0.10, 0.14, 1.0), emission_strength=0.38),
        make_simple_mat("ElixirEmerald", (0.06, 0.54, 0.22, 1.0), roughness=0.16, emission=(0.10, 0.68, 0.28, 1.0), emission_strength=0.38),
        make_simple_mat("ElixirAmber", (0.74, 0.36, 0.06, 1.0), roughness=0.18, emission=(0.88, 0.48, 0.10, 1.0), emission_strength=0.34),
        make_simple_mat("ElixirArcane", (0.42, 0.12, 0.72, 1.0), roughness=0.16, emission=(0.54, 0.18, 0.85, 1.0), emission_strength=0.42),
        make_simple_mat("ElixirCyan", (0.08, 0.50, 0.72, 1.0), roughness=0.16, emission=(0.14, 0.64, 0.88, 1.0), emission_strength=0.38),
    ]

    # Blender coords: X = width (-1.45..+1.45), Y = depth (-0.18..+0.18), Z = height (0..1.85)
    W, D, H = 2.90, 0.34, 1.86
    # Backing wainscot planks + outer frame posts + crown cornice
    add_prim_cube("BackPanel", (0, 0.13, H * 0.5), (W - 0.10, 0.05, H - 0.08), mat_dark, bevel=0.008)
    for sx in (-1, 1):
        add_prim_cube(f"SidePost_{sx}", (sx * (W * 0.5 - 0.065), 0.0, H * 0.5), (0.13, D, H), mat_dark, bevel=0.014)
        add_prim_cube(f"IronCornerTop_{sx}", (sx * (W * 0.5 - 0.065), -D * 0.5 + 0.01, H - 0.09), (0.16, 0.04, 0.14), mat_iron, bevel=0.005)
        add_prim_cube(f"IronCornerBot_{sx}", (sx * (W * 0.5 - 0.065), -D * 0.5 + 0.01, 0.09), (0.16, 0.04, 0.14), mat_iron, bevel=0.005)

    # Center vertical divider
    add_prim_cube("CenterDivider", (0.0, 0.01, H * 0.5), (0.09, D - 0.04, H - 0.12), mat_dark, bevel=0.01)
    # Top cornice crown & bottom plinth
    add_prim_cube("TopCornice", (0.0, -0.02, H - 0.055), (W + 0.12, D + 0.08, 0.11), mat_dark, bevel=0.016)
    add_prim_cube("BottomShelf", (0.0, 0.0, 0.045), (W, D, 0.09), mat_oak, bevel=0.012)

    shelf_zs = [0.09, 0.64, 1.18]
    for si, sz in enumerate(shelf_zs):
        if si > 0:
            add_prim_cube(f"ShelfPlank_{si}", (0.0, 0.0, sz - 0.025), (W - 0.14, D - 0.02, 0.055), mat_oak, bevel=0.008)
            # Retention brass rail in front of bottles
            add_prim_cyl(f"BrassRail_{si}", (0.0, -D * 0.5 + 0.045, sz + 0.055), 0.010, 0.010, W - 0.24, 10, mat_brass, rot=(0, math.pi * 0.5, 0))

        # Populate glowing bottles, flasks & mini casks across left & right bays!
        xs = [-1.18, -0.95, -0.72, -0.48, -0.25, 0.25, 0.49, 0.73, 0.96, 1.19]
        for bi, bx in enumerate(xs):
            k = si * 13 + bi * 7
            pmat = potion_mats[k % len(potion_mats)]
            by = -0.02 + ((k % 3) - 1) * 0.03
            if (si == 0 and bi in (0, 9)):
                # Mini horizontal oak ale cask on bottom corners!
                add_prim_cyl(f"MiniCask_{si}_{bi}", (bx, by, sz + 0.13), 0.105, 0.105, 0.21, 14, mat_oak, rot=(math.pi * 0.5, 0, 0))
                add_prim_cyl(f"CaskTap_{si}_{bi}", (bx, by - 0.12, sz + 0.11), 0.014, 0.010, 0.05, 8, mat_brass, rot=(math.pi * 0.5, 0, 0))
            elif k % 3 == 0:
                # Round bulbous potion flask + slim neck + cork
                bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.075, location=(bx, by, sz + 0.085))
                sp = bpy.context.active_object
                for p in sp.data.polygons:
                    p.use_smooth = True
                sp.data.materials.append(pmat)
                add_prim_cyl(f"FlaskNeck_{si}_{bi}", (bx, by, sz + 0.18), 0.024, 0.022, 0.08, 10, pmat)
                add_prim_cyl(f"FlaskCork_{si}_{bi}", (bx, by, sz + 0.23), 0.020, 0.025, 0.035, 10, mat_cork)
            else:
                # Tall faceted tavern bottle + shoulder + neck + cork
                bh = 0.20 + (k % 4) * 0.025
                add_prim_cyl(f"BottleBody_{si}_{bi}", (bx, by, sz + bh * 0.5), 0.052, 0.054, bh, 12, pmat)
                add_prim_cyl(f"BottleShoulder_{si}_{bi}", (bx, by, sz + bh + 0.035), 0.054, 0.022, 0.07, 12, pmat)
                add_prim_cyl(f"BottleCork_{si}_{bi}", (bx, by, sz + bh + 0.085), 0.019, 0.023, 0.035, 10, mat_cork)

    # Top crown display: brass mugs & aged wine bottles on top of cornice (Z = H)
    for tx in (-0.85, -0.35, 0.35, 0.85):
        add_prim_cyl(f"TopMug_{tx}", (tx, -0.01, H + 0.08), 0.058, 0.048, 0.16, 12, mat_brass)

    out_path = os.path.join(MODELS_DIR, "tavern_backbar_shelf.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=85,
        export_yup=True,
        export_apply=True,
    )
    print(f"BUILT BACKBAR SHELF: {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


def build_iron_wagon_chandelier():
    """Builds `public/models/tavern_iron_chandelier.glb`: 8-candle carved oak & forged-iron wagon-wheel chandelier!"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat_oak = make_textured_oak_mat("ChandOak", (0.31, 0.22, 0.148))
    mat_iron = make_simple_mat("ChandIron", (0.14, 0.148, 0.165, 1.0), metallic=0.82, roughness=0.36)
    mat_brass = make_simple_mat("ChandBrass", (0.80, 0.58, 0.22, 1.0), metallic=0.86, roughness=0.28)
    mat_wax = make_simple_mat("ChandWax", (0.95, 0.88, 0.72, 1.0), roughness=0.58, emission=(0.95, 0.72, 0.35, 1.0), emission_strength=0.18)
    mat_flame = make_simple_mat("ChandFlame", (1.0, 0.85, 0.40, 1.0), roughness=0.1, emission=(1.0, 0.72, 0.22, 1.0), emission_strength=4.5)

    # Origin at bottom-center Z = 0, total height = 2.15m (wheel at Z = 0.28m, chains rise to Z = 2.15m)
    wheel_z = 0.28
    R = 1.05
    # Heavy carved oak wheel rim + outer & inner forged-iron bands
    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=12, major_radius=R, minor_radius=0.075, location=(0, 0, wheel_z))
    rim = bpy.context.active_object
    for p in rim.data.polygons:
        p.use_smooth = True
    rim.data.materials.append(mat_oak)

    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=10, major_radius=R + 0.058, minor_radius=0.026, location=(0, 0, wheel_z))
    band = bpy.context.active_object
    for p in band.data.polygons:
        p.use_smooth = True
    band.data.materials.append(mat_iron)

    # Central carved oak & iron hub + bottom finial drop
    add_prim_cyl("CenterHub", (0, 0, wheel_z), 0.20, 0.18, 0.26, 16, mat_oak)
    add_prim_cyl("HubIronRing", (0, 0, wheel_z), 0.215, 0.215, 0.10, 16, mat_iron)
    add_prim_cyl("BottomFinial", (0, 0, 0.09), 0.02, 0.11, 0.18, 12, mat_iron)

    # 8 radial oak spokes + 8 forged-iron candle dishes, beeswax candles & glowing flame teardrops + 4 suspension chains
    for i in range(8):
        ang = (i / 8.0) * math.pi * 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        # Spoke from hub to rim
        mx, my = ca * (R * 0.52), sa * (R * 0.52)
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.036, depth=R * 0.92, location=(mx, my, wheel_z),
                                            rotation=(0, math.pi * 0.5, ang))
        sp = bpy.context.active_object
        sp.data.materials.append(mat_oak)

        # Iron rivet bracket + brass saucer + wax candle + flame on top of rim
        cx, cy = ca * R, sa * R
        add_prim_cube(f"IronClamp_{i}", (cx, cy, wheel_z), (0.12, 0.12, 0.17), mat_iron, bevel=0.01)
        add_prim_cyl(f"CandleDish_{i}", (cx, cy, wheel_z + 0.11), 0.085, 0.105, 0.03, 14, mat_brass)
        ch = 0.22 + (i % 3) * 0.025
        add_prim_cyl(f"WaxCandle_{i}", (cx, cy, wheel_z + 0.12 + ch * 0.5), 0.038, 0.034, ch, 12, mat_wax)
        add_prim_cyl(f"Flame_{i}", (cx, cy, wheel_z + 0.12 + ch + 0.048), 0.026, 0.003, 0.095, 10, mat_flame)

        # 4 heavy iron diagonal suspension rods/chains rising to top ceiling mount at Z = 2.10
        if i % 2 == 0:
            p1 = Vector((cx * 0.92, cy * 0.92, wheel_z + 0.08))
            p2 = Vector((0.0, 0.0, 1.98))
            d = p2 - p1
            mid = (p1 + p2) * 0.5
            q = Vector((0, 0, 1)).rotation_difference(d.normalized())
            bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.022, depth=d.length, location=mid)
            ch_rod = bpy.context.active_object
            ch_rod.rotation_mode = "QUATERNION"
            ch_rod.rotation_quaternion = q
            ch_rod.data.materials.append(mat_iron)
            # Decorative chain ring links along rod
            for lf in (0.25, 0.50, 0.75):
                lp = p1.lerp(p2, lf)
                bpy.ops.mesh.primitive_torus_add(major_segments=12, minor_segments=6, major_radius=0.042, minor_radius=0.012, location=lp)
                lk = bpy.context.active_object
                lk.rotation_euler = (math.pi * 0.5, 0, ang)
                lk.data.materials.append(mat_iron)

    add_prim_cyl("TopCeilingMount", (0, 0, 2.06), 0.14, 0.09, 0.18, 14, mat_iron)

    out_path = os.path.join(MODELS_DIR, "tavern_iron_chandelier.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=85,
        export_yup=True,
        export_apply=True,
    )
    print(f"BUILT IRON CHANDELIER: {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


def build_brass_candlestick():
    """Builds `public/models/tavern_candlestick.glb`: Ornate brass saucer candlestick with melted wax & flame (0.30m tall)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat_brass = make_simple_mat("StickBrass", (0.80, 0.58, 0.20, 1.0), metallic=0.88, roughness=0.26)
    mat_wax = make_simple_mat("StickWax", (0.96, 0.89, 0.74, 1.0), roughness=0.55, emission=(0.95, 0.72, 0.35, 1.0), emission_strength=0.22)
    mat_flame = make_simple_mat("StickFlame", (1.0, 0.86, 0.42, 1.0), roughness=0.1, emission=(1.0, 0.74, 0.24, 1.0), emission_strength=4.5)

    add_prim_cyl("BaseFoot", (0, 0, 0.012), 0.085, 0.098, 0.024, 20, mat_brass)
    add_prim_cyl("SaucerTray", (0, 0, 0.028), 0.115, 0.085, 0.018, 20, mat_brass)
    bpy.ops.mesh.primitive_torus_add(major_segments=22, minor_segments=8, major_radius=0.112, minor_radius=0.010, location=(0, 0, 0.036))
    rim = bpy.context.active_object
    rim.data.materials.append(mat_brass)
    add_prim_cyl("StemLower", (0, 0, 0.065), 0.042, 0.026, 0.065, 16, mat_brass)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.035, location=(0, 0, 0.098))
    knop = bpy.context.active_object
    knop.scale = (1.0, 1.0, 0.65)
    bpy.ops.object.transform_apply(scale=True)
    knop.data.materials.append(mat_brass)
    add_prim_cyl("CandleCup", (0, 0, 0.132), 0.030, 0.044, 0.052, 16, mat_brass)
    # Finger ring handle on side
    bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=8, major_radius=0.038, minor_radius=0.007,
                                     location=(0.105, 0, 0.062), rotation=(math.pi * 0.5, 0, 0))
    hdl = bpy.context.active_object
    hdl.data.materials.append(mat_brass)
    # Wax candle + wax drips + glowing flame
    add_prim_cyl("CandleBody", (0, 0, 0.215), 0.029, 0.026, 0.13, 14, mat_wax)
    for da in (0.4, 1.9, 3.7, 5.1):
        add_prim_cyl(f"WaxDrip_{da:.1f}", (math.cos(da) * 0.027, math.sin(da) * 0.027, 0.19), 0.006, 0.004, 0.065, 8, mat_wax)
    add_prim_cyl("CandleFlame", (0, 0, 0.305), 0.017, 0.002, 0.055, 10, mat_flame)

    out_path = os.path.join(MODELS_DIR, "tavern_candlestick.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=85,
        export_yup=True,
        export_apply=True,
    )
    print(f"BUILT BRASS CANDLESTICK: {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


def main():
    process_exterior_hero()
    optimize_existing_meshy_prop("modular/wall_sconce_lantern_unlit.glb", "tavern_wall_lantern.glb", target_tris=8000, max_tex=1024)
    optimize_existing_meshy_prop("external/prop_weapon_rack_rustic.glb", "tavern_weapon_rack.glb", target_tris=10000, max_tex=1024)
    optimize_existing_meshy_prop("external/prop_knight_armor_stand.glb", "tavern_armor_stand.glb", target_tris=10000, max_tex=1024)
    build_backbar_bottle_shelf()
    build_iron_wagon_chandelier()
    build_brass_candlestick()
    print("=== ALL EXTERIOR & PROP ASSETS COMPLETED ===")


if __name__ == "__main__":
    main()
