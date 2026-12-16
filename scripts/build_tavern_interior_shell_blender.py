"""
Misty Realms: Living Worlds — Blender 5.0 Master Interior Tavern Shell Builder (v3 — Reference & Meshy Harmonized)
Generates `public/models/tavern_lobby_interior_shell.glb`:
- Exact color & tone match with our Meshy furniture (`tavern_table_round.glb`, `tavern_chair.glb`,
  `tavern_bar_counter.glb`, `tavern_fireplace.glb`) and `blueprint_tavern_interior_furnished.jpg`.
- Fixes all architectural alignment issues:
  * Warm medium honey-oak & walnut-tan timber (zero harsh black/dark-red cast).
  * Soft warm grey-taupe cobblestone wainscot & 2F frieze matching `tavern_fireplace.glb`.
  * Warm frosted amber-cream leaded windows with 3D mullions & diamond cames; ZERO timber braces clipping windows.
  * Lit, dressed WC & Kitchen vestibule alcoves behind back wall (no flat black rectangles).
  * Full continuous right-wall 2F stone frieze + enclosed plaster-and-timber staircase spandrel.
  * 100% empty of movable furniture & NPCs; 1:1 floor Y = 0.000 alignment.
"""

import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Quaternion, Vector

REPO_DIR = r"C:\Users\user\.gemini\antigravity\scratch\Misty-Realms-Living-Worlds"
TEX_DIR = r"C:\Users\user\.gemini\antigravity\brain\cde2aca1-beda-4055-9e73-b2119e0ad024\scratch\polyhaven_1k"
OUT_GLB = os.path.join(REPO_DIR, "public", "models", "tavern_lobby_interior_shell.glb")


def b_pos(tx: float, ty: float, tz: float) -> Vector:
    return Vector((tx, -tz, ty))


def b_size(sx: float, sy: float, sz: float) -> tuple[float, float, float]:
    return (sx, sz, sy)


def load_graded_albedo(
    name: str,
    src_path: str,
    target_mean_rgb: tuple[float, float, float],
    contrast: float = 0.72,
    add_warm_mottle: float = 0.0,
) -> bpy.types.Image:
    """Normalizes texture directly into Meshy stylized hand-painted PBR tonal range."""
    src = bpy.data.images.load(src_path, check_existing=False)
    w, h = src.size[0], src.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    src.pixels.foreach_get(arr)
    arr = arr.reshape((h, w, 4))

    rgb = arr[:, :, :3].copy()
    lum = (0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2])[:, :, None]
    mean_lum = float(np.mean(lum)) + 1e-5
    norm_detail = np.clip((lum / mean_lum - 1.0) * contrast, -0.35, 0.35)

    orig_mean = np.mean(rgb, axis=(0, 1), keepdims=True) + 1e-5
    chroma = np.clip(rgb / orig_mean, 0.84, 1.16)

    t_rgb = np.array(target_mean_rgb, dtype=np.float32).reshape((1, 1, 3))
    graded = t_rgb * (1.0 + norm_detail) * (0.82 + 0.18 * chroma)

    if add_warm_mottle > 0.0:
        yy = np.linspace(0, 2 * math.pi, h, endpoint=False)[:, None]
        xx = np.linspace(0, 2 * math.pi, w, endpoint=False)[None, :]
        mottle = (
            np.sin(xx * 2.0 + 0.4) * np.cos(yy * 2.0 - 0.3) * 0.5
            + np.sin(xx * 5.0 - yy * 3.0) * 0.3
            + np.cos(xx * 9.0 + yy * 7.0) * 0.2
        )
        graded += (mottle[:, :, None] * add_warm_mottle) * np.array([1.0, 0.90, 0.72], dtype=np.float32)

    arr[:, :, :3] = np.clip(graded, 0.04, 0.96)
    arr[:, :, 3] = 1.0

    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False)
    img.pixels.foreach_set(arr.ravel())
    img.pack()
    bpy.data.images.remove(src)
    return img


def load_data_image(name: str, src_path: str) -> bpy.types.Image:
    img = bpy.data.images.load(src_path, check_existing=False)
    img.name = name
    img.colorspace_settings.name = "Non-Color"
    img.pack()
    return img


def make_pbr_material(
    name: str,
    albedo_img: bpy.types.Image | None,
    normal_img: bpy.types.Image | None,
    rough_img: bpy.types.Image | None,
    fallback_color: tuple[float, float, float, float] = (0.5, 0.4, 0.3, 1.0),
    metallic: float = 0.0,
    roughness_base: float = 0.78,
    normal_strength: float = 0.55,
    emission_color: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (100, 0)
    bsdf.inputs["Base Color"].default_value = fallback_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness_base
    if emission_color is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission_color
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if albedo_img is not None:
        tex_c = nt.nodes.new("ShaderNodeTexImage")
        tex_c.image = albedo_img
        tex_c.location = (-380, 220)
        nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])

    if rough_img is not None:
        tex_r = nt.nodes.new("ShaderNodeTexImage")
        tex_r.image = rough_img
        tex_r.location = (-560, -20)
        map_r = nt.nodes.new("ShaderNodeMapRange")
        map_r.location = (-220, -20)
        map_r.inputs["From Min"].default_value = 0.0
        map_r.inputs["From Max"].default_value = 1.0
        map_r.inputs["To Min"].default_value = max(0.48, roughness_base - 0.12)
        map_r.inputs["To Max"].default_value = min(0.95, roughness_base + 0.14)
        nt.links.new(tex_r.outputs["Color"], map_r.inputs["Value"])
        nt.links.new(map_r.outputs["Result"], bsdf.inputs["Roughness"])

    if normal_img is not None:
        tex_n = nt.nodes.new("ShaderNodeTexImage")
        tex_n.image = normal_img
        tex_n.location = (-560, -280)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.location = (-220, -280)
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_materials() -> dict[str, bpy.types.Material]:
    tim_diff = os.path.join(TEX_DIR, "dark_timber_Diffuse.jpg")
    tim_nor = os.path.join(TEX_DIR, "dark_timber_nor_gl.jpg")
    tim_rgh = os.path.join(TEX_DIR, "dark_timber_Rough.jpg")

    stn_diff = os.path.join(TEX_DIR, "stone_wall_Diffuse.jpg")
    stn_nor = os.path.join(TEX_DIR, "stone_wall_nor_gl.jpg")
    stn_rgh = os.path.join(TEX_DIR, "stone_wall_Rough.jpg")

    pls_diff = os.path.join(TEX_DIR, "cream_plaster_Diffuse.jpg")
    pls_nor = os.path.join(TEX_DIR, "cream_plaster_nor_gl.jpg")
    pls_rgh = os.path.join(TEX_DIR, "cream_plaster_Rough.jpg")

    # Directly calibrated to Meshy's `tavern_table_round.glb`, `tavern_chair.glb`, `tavern_bar_counter.glb`
    # and `tavern_fireplace.glb` sampled linear values!
    img_oak_floor = load_graded_albedo("Tav_OakFloor_C", tim_diff, (0.39, 0.285, 0.195), contrast=0.68, add_warm_mottle=0.02)
    img_oak_join = load_graded_albedo("Tav_OakJoin_C", tim_diff, (0.41, 0.305, 0.210), contrast=0.62, add_warm_mottle=0.015)
    img_tim_c = load_graded_albedo("Tav_WarmTimber_C", tim_diff, (0.31, 0.220, 0.148), contrast=0.64, add_warm_mottle=0.015)
    img_tim_n = load_data_image("Tav_Wood_N", tim_nor)
    img_tim_r = load_data_image("Tav_Wood_R", tim_rgh)

    # Directly calibrated to Meshy's `tavern_fireplace.glb` soft warm taupe cobblestone (`mean=[0.369, 0.335, 0.288]`)
    img_stn_c = load_graded_albedo("Tav_CobbleStone_C", stn_diff, (0.40, 0.368, 0.320), contrast=0.52, add_warm_mottle=0.02)
    img_mortar_c = load_graded_albedo("Tav_StoneMortar_C", stn_diff, (0.23, 0.208, 0.180), contrast=0.40)
    img_stn_n = load_data_image("Tav_Stone_N", stn_nor)
    img_stn_r = load_data_image("Tav_Stone_R", stn_rgh)

    # Bright warm ivory-parchment tavern plaster matching `blueprint_tavern_interior_furnished.jpg`
    img_pls_c = load_graded_albedo("Tav_CreamPlaster_C", pls_diff, (0.71, 0.615, 0.465), contrast=0.82, add_warm_mottle=0.032)
    img_pls_n = load_data_image("Tav_Plaster_N", pls_nor)
    img_pls_r = load_data_image("Tav_Plaster_R", pls_rgh)

    return {
        "floor": make_pbr_material("Mat_TavernOakFloor", img_oak_floor, img_tim_n, img_tim_r, roughness_base=0.76, normal_strength=0.45),
        "oak": make_pbr_material("Mat_TavernOakJoinery", img_oak_join, img_tim_n, img_tim_r, roughness_base=0.76, normal_strength=0.42),
        "timber": make_pbr_material("Mat_TavernWarmTimber", img_tim_c, img_tim_n, img_tim_r, roughness_base=0.78, normal_strength=0.52),
        "stone": make_pbr_material("Mat_TavernStoneWainscot", img_stn_c, img_stn_n, img_stn_r, roughness_base=0.86, normal_strength=0.58),
        "mortar": make_pbr_material("Mat_TavernStoneMortar", img_mortar_c, img_stn_n, img_stn_r, roughness_base=0.92, normal_strength=0.45),
        "plaster": make_pbr_material("Mat_TavernWarmPlaster", img_pls_c, img_pls_n, img_pls_r, roughness_base=0.90, normal_strength=0.55),
        "iron": make_pbr_material(
            "Mat_TavernForgedIron",
            None,
            img_pls_n,
            None,
            fallback_color=(0.155, 0.162, 0.178, 1.0),
            metallic=0.78,
            roughness_base=0.42,
            normal_strength=0.28,
        ),
        "glass": make_pbr_material(
            "Mat_TavernLeadedGlass",
            None,
            img_pls_n,
            None,
            fallback_color=(0.94, 0.84, 0.64, 1.0),
            metallic=0.02,
            roughness_base=0.35,
            normal_strength=0.18,
            emission_color=(1.0, 0.86, 0.56, 1.0),
            emission_strength=0.48,
        ),
        "alcove_warm": make_pbr_material(
            "Mat_TavernAlcoveWarm",
            img_pls_c,
            img_pls_n,
            img_pls_r,
            roughness_base=0.88,
            normal_strength=0.4,
            emission_color=(0.82, 0.58, 0.30, 1.0),
            emission_strength=0.22,
        ),
    }


def assign_local_box_uvs(bm: bmesh.types.BMesh, grain_along_longest: bool, scale: float, uv_seed: float = 0.0):
    uv_layer = bm.loops.layers.uv.verify()
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    dx = max(xs) - min(xs)
    dy = max(ys) - min(ys)
    dz = max(zs) - min(zs)

    if dx >= dy and dx >= dz:
        dom = 0
    elif dy >= dx and dy >= dz:
        dom = 1
    else:
        dom = 2

    off_u = (uv_seed * 0.371) % 1.0
    off_v = (uv_seed * 0.619) % 1.0

    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if grain_along_longest:
                along_sc = scale * 1.7
                if dom == 0:
                    across = co.y if az >= ay else co.z
                    u, v = across / scale, co.x / along_sc
                elif dom == 1:
                    across = co.x if az >= ax else co.z
                    u, v = across / scale, co.y / along_sc
                else:
                    across = co.x if ay >= ax else co.y
                    u, v = across / scale, co.z / along_sc
            else:
                if az >= ax and az >= ay:
                    u, v = co.x / scale, co.y / scale
                elif ax >= ay:
                    u, v = co.y / scale, co.z / scale
                else:
                    u, v = co.x / scale, co.z / scale
            loop[uv_layer].uv = (u + off_u, v + off_v)


class MaterialMeshCollector:
    def __init__(self, materials: dict[str, bpy.types.Material]):
        self.materials = materials
        self.bmeshes: dict[str, bmesh.types.BMesh] = {k: bmesh.new() for k in materials}
        self.piece_counter = 0
        self.uv_scales: dict[str, float] = {
            "floor": 2.6,
            "oak": 2.2,
            "timber": 2.4,
            "stone": 2.2,
            "mortar": 2.2,
            "plaster": 3.0,
            "iron": 1.4,
            "glass": 1.0,
            "alcove_warm": 2.4,
        }
        self.wood_mats = {"floor", "oak", "timber"}

    def add_box(
        self,
        mat_key: str,
        tx: float,
        ty: float,
        tz: float,
        sx: float,
        sy: float,
        sz: float,
        bevel: float = 0.0,
        rot_three: tuple[float, float, float] = (0.0, 0.0, 0.0),
        uv_seed: float | None = None,
    ):
        if sx <= 0.0005 or sy <= 0.0005 or sz <= 0.0005:
            return
        self.piece_counter += 1
        seed = self.piece_counter if uv_seed is None else uv_seed

        tmp = bmesh.new()
        bmesh.ops.create_cube(tmp, size=1.0)
        bmesh.ops.scale(tmp, vec=b_size(sx, sy, sz), verts=tmp.verts)

        if bevel > 0.0005:
            max_b = min(sx, sy, sz) * 0.28
            bmesh.ops.bevel(
                tmp,
                geom=list(tmp.edges),
                offset=min(bevel, max_b),
                segments=1,
                profile=0.5,
                affect="EDGES",
            )

        is_wood = mat_key in self.wood_mats
        assign_local_box_uvs(
            tmp,
            grain_along_longest=is_wood,
            scale=self.uv_scales.get(mat_key, 2.2),
            uv_seed=seed if is_wood else 0.0,
        )

        rx, ry, rz = rot_three
        if abs(rx) > 1e-6 or abs(ry) > 1e-6 or abs(rz) > 1e-6:
            q = (
                Quaternion(Vector((0, 0, 1)), ry)
                @ Quaternion(Vector((0, -1, 0)), rz)
                @ Quaternion(Vector((1, 0, 0)), rx)
            )
            bmesh.ops.rotate(tmp, cent=(0, 0, 0), matrix=q.to_matrix(), verts=tmp.verts)

        bmesh.ops.translate(tmp, vec=b_pos(tx, ty, tz), verts=tmp.verts)
        if not is_wood:
            uv_layer = tmp.loops.layers.uv.verify()
            sc = self.uv_scales.get(mat_key, 2.4)
            for f in tmp.faces:
                n = f.normal
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                for loop in f.loops:
                    co = loop.vert.co
                    if az >= ax and az >= ay:
                        loop[uv_layer].uv = (co.x / sc, co.y / sc)
                    elif ax >= ay:
                        loop[uv_layer].uv = (co.y / sc, co.z / sc)
                    else:
                        loop[uv_layer].uv = (co.x / sc, co.z / sc)

        self._append_bmesh(self.bmeshes[mat_key], tmp)
        tmp.free()

    def add_wall_x(self, mat_key: str, x1: float, x2: float, z: float, y1: float, y2: float, thickness: float = 0.3, bevel: float = 0.005):
        if x2 <= x1 + 0.001 or y2 <= y1 + 0.001:
            return
        self.add_box(mat_key, (x1 + x2) * 0.5, (y1 + y2) * 0.5, z, x2 - x1, y2 - y1, thickness, bevel=bevel)

    def add_wall_z(self, mat_key: str, x: float, z1: float, z2: float, y1: float, y2: float, thickness: float = 0.3, bevel: float = 0.005):
        if z2 <= z1 + 0.001 or y2 <= y1 + 0.001:
            return
        self.add_box(mat_key, x, (y1 + y2) * 0.5, (z1 + z2) * 0.5, thickness, y2 - y1, z2 - z1, bevel=bevel)

    def add_beam(
        self,
        mat_key: str,
        p1_three: tuple[float, float, float],
        p2_three: tuple[float, float, float],
        width: float,
        depth: float | None = None,
        bevel: float = 0.015,
    ):
        if depth is None:
            depth = width
        v1 = b_pos(*p1_three)
        v2 = b_pos(*p2_three)
        delta = v2 - v1
        length = delta.length
        if length <= 0.002:
            return
        self.piece_counter += 1
        mid = (v1 + v2) * 0.5
        quat = Vector((0, 0, 1)).rotation_difference(delta.normalized())

        tmp = bmesh.new()
        bmesh.ops.create_cube(tmp, size=1.0)
        bmesh.ops.scale(tmp, vec=(width, depth, length), verts=tmp.verts)
        if bevel > 0.0005:
            bmesh.ops.bevel(tmp, geom=list(tmp.edges), offset=min(bevel, min(width, depth) * 0.26), segments=1, affect="EDGES")

        assign_local_box_uvs(
            tmp,
            grain_along_longest=(mat_key in self.wood_mats),
            scale=self.uv_scales.get(mat_key, 2.2),
            uv_seed=self.piece_counter,
        )

        bmesh.ops.rotate(tmp, cent=(0, 0, 0), matrix=quat.to_matrix(), verts=tmp.verts)
        bmesh.ops.translate(tmp, vec=mid, verts=tmp.verts)
        self._append_bmesh(self.bmeshes[mat_key], tmp)
        tmp.free()

    def add_curved_arch_brace(
        self,
        mat_key: str,
        p_start: tuple[float, float, float],
        p_ctrl: tuple[float, float, float],
        p_end: tuple[float, float, float],
        width: float = 0.18,
        depth: float = 0.20,
        segments: int = 6,
    ):
        s = Vector(p_start)
        c = Vector(p_ctrl)
        e = Vector(p_end)
        pts = []
        for i in range(segments + 1):
            t = i / segments
            u = 1.0 - t
            pt = (u * u) * s + (2 * u * t) * c + (t * t) * e
            pts.append((pt.x, pt.y, pt.z))
        for i in range(segments):
            a = Vector(pts[i])
            b = Vector(pts[i + 1])
            d = b - a
            a_ext = a - d * 0.05
            b_ext = b + d * 0.05
            self.add_beam(mat_key, (a_ext.x, a_ext.y, a_ext.z), (b_ext.x, b_ext.y, b_ext.z), width, depth, bevel=0.014)

    def add_iron_plate_with_bolts(
        self,
        tx: float,
        ty: float,
        tz: float,
        sx: float,
        sy: float,
        sz: float,
        face_axis: str = "Z+",
    ):
        self.add_box("iron", tx, ty, tz, sx, sy, sz, bevel=0.006)
        bsz = 0.046
        if face_axis in ("Z+", "Z-"):
            sgn = 1.0 if face_axis == "Z+" else -1.0
            ox = max(0.05, sx * 0.30)
            oy = max(0.05, sy * 0.28)
            for dx in (-ox, ox):
                for dy in (-oy, oy):
                    self.add_box("iron", tx + dx, ty + dy, tz + sgn * (sz * 0.5 + 0.012), bsz, bsz, 0.026, bevel=0.005)
        else:
            sgn = 1.0 if face_axis == "X+" else -1.0
            oz = max(0.05, sz * 0.30)
            oy = max(0.05, sy * 0.28)
            for dz in (-oz, oz):
                for dy in (-oy, oy):
                    self.add_box("iron", tx + sgn * (sx * 0.5 + 0.012), ty + dy, tz + dz, 0.026, bsz, bsz, bevel=0.005)

    def add_leaded_window(
        self,
        wall_axis: str,
        cx: float,
        cy: float,
        cz: float,
        width: float,
        height: float,
        inward_sign: float = 1.0,
    ):
        """Crisp recessed leaded-glass medieval window with molded oak casing, sill, timber mullions & warm frosted panes."""
        frame_t = 0.14
        frame_d = 0.25
        if wall_axis == "X":
            fx = cx + inward_sign * 0.085
            self.add_box("timber", fx, cy, cz - width * 0.5 - frame_t * 0.4, frame_d, height + frame_t * 2, frame_t, bevel=0.014)
            self.add_box("timber", fx, cy, cz + width * 0.5 + frame_t * 0.4, frame_d, height + frame_t * 2, frame_t, bevel=0.014)
            self.add_box("timber", fx, cy + height * 0.5 + frame_t * 0.45, cz, frame_d, frame_t, width + frame_t * 2.2, bevel=0.014)
            self.add_box("oak", fx + inward_sign * 0.055, cy - height * 0.5 - 0.06, cz, frame_d + 0.12, 0.12, width + frame_t * 2.6, bevel=0.016)
            # Crisp 3x3 oak/timber casement grid + subtle diamond leadwork
            for mz in (-width * 0.17, width * 0.17):
                self.add_box("timber", cx + inward_sign * 0.035, cy, cz + mz, 0.07, height, 0.055, bevel=0.006)
            for my in (-height * 0.17, height * 0.17):
                self.add_box("timber", cx + inward_sign * 0.035, cy + my, cz, 0.07, 0.055, width, bevel=0.006)
            self.add_box("glass", cx, cy, cz, 0.028, height - 0.04, width - 0.04)
        else:
            fz = cz + inward_sign * 0.085
            self.add_box("timber", cx - width * 0.5 - frame_t * 0.4, cy, fz, frame_t, height + frame_t * 2, frame_d, bevel=0.014)
            self.add_box("timber", cx + width * 0.5 + frame_t * 0.4, cy, fz, frame_t, height + frame_t * 2, frame_d, bevel=0.014)
            self.add_box("timber", cx, cy + height * 0.5 + frame_t * 0.45, fz, width + frame_t * 2.2, frame_t, frame_d, bevel=0.014)
            self.add_box("oak", cx, cy - height * 0.5 - 0.06, fz + inward_sign * 0.055, width + frame_t * 2.6, 0.12, frame_d + 0.12, bevel=0.016)
            for mx in (-width * 0.17, width * 0.17):
                self.add_box("timber", cx + mx, cy, cz + inward_sign * 0.035, 0.055, height, 0.07, bevel=0.006)
            for my in (-height * 0.17, height * 0.17):
                self.add_box("timber", cx, cy + my, cz + inward_sign * 0.035, width, 0.055, 0.07, bevel=0.006)
            self.add_box("glass", cx, cy, cz, width - 0.04, height - 0.04, 0.028)

    def add_sculpted_bedroom_door(
        self,
        wall_axis: str,
        cx: float,
        base_y: float,
        cz: float,
        width: float = 1.48,
        height: float = 2.48,
        inward_sign: float = 1.0,
    ):
        cy = base_y + height * 0.5
        ft = 0.14
        fd = 0.22
        if wall_axis == "Z":
            fz = cz + inward_sign * 0.10
            self.add_box("timber", cx - width * 0.5 - ft * 0.45, cy, fz, ft, height + ft, fd, bevel=0.012)
            self.add_box("timber", cx + width * 0.5 + ft * 0.45, cy, fz, ft, height + ft, fd, bevel=0.012)
            self.add_box("timber", cx, base_y + height + ft * 0.5, fz, width + ft * 2.2, ft * 1.15, fd + 0.04, bevel=0.014)
            dz = cz + inward_sign * 0.04
            self.add_box("oak", cx, cy, dz, width, height, 0.075, bevel=0.008)
            pw = (width - 0.34) * 0.5
            ph_top = height * 0.36
            ph_bot = height * 0.32
            for sx in (-1, 1):
                px = cx + sx * (pw * 0.5 + 0.055)
                self.add_box("timber", px, base_y + height * 0.70, dz + inward_sign * 0.032, pw, ph_top, 0.03, bevel=0.008)
                self.add_box("oak", px, base_y + height * 0.70, dz + inward_sign * 0.044, pw - 0.08, ph_top - 0.08, 0.025, bevel=0.008)
                self.add_box("timber", px, base_y + height * 0.27, dz + inward_sign * 0.032, pw, ph_bot, 0.03, bevel=0.008)
                self.add_box("oak", px, base_y + height * 0.27, dz + inward_sign * 0.044, pw - 0.08, ph_bot - 0.08, 0.025, bevel=0.008)
            for hy in (base_y + 0.48, base_y + height - 0.46):
                self.add_box("iron", cx - width * 0.5 + 0.26, hy, dz + inward_sign * 0.052, 0.48, 0.075, 0.025, bevel=0.005)
            self.add_box("iron", cx + width * 0.5 - 0.20, base_y + 1.08, dz + inward_sign * 0.058, 0.11, 0.16, 0.035, bevel=0.008)
        else:
            fx = cx + inward_sign * 0.10
            self.add_box("timber", fx, cy, cz - width * 0.5 - ft * 0.45, fd, height + ft, ft, bevel=0.012)
            self.add_box("timber", fx, cy, cz + width * 0.5 + ft * 0.45, fd, height + ft, ft, bevel=0.012)
            self.add_box("timber", fx, base_y + height + ft * 0.5, cz, fd + 0.04, ft * 1.15, width + ft * 2.2, bevel=0.014)
            dx = cx + inward_sign * 0.04
            self.add_box("oak", dx, cy, cz, 0.075, height, width, bevel=0.008)
            pw = (width - 0.34) * 0.5
            ph_top = height * 0.36
            ph_bot = height * 0.32
            for sz_s in (-1, 1):
                pz = cz + sz_s * (pw * 0.5 + 0.055)
                self.add_box("timber", dx + inward_sign * 0.032, base_y + height * 0.70, pz, 0.03, ph_top, pw, bevel=0.008)
                self.add_box("oak", dx + inward_sign * 0.044, base_y + height * 0.70, pz, 0.025, ph_top - 0.08, pw - 0.08, bevel=0.008)
                self.add_box("timber", dx + inward_sign * 0.032, base_y + height * 0.27, pz, 0.03, ph_bot, pw, bevel=0.008)
                self.add_box("oak", dx + inward_sign * 0.044, base_y + height * 0.27, pz, 0.025, ph_bot - 0.08, pw - 0.08, bevel=0.008)
            for hy in (base_y + 0.48, base_y + height - 0.46):
                self.add_box("iron", dx + inward_sign * 0.052, hy, cz - width * 0.5 + 0.26, 0.025, 0.075, 0.48, bevel=0.005)
            self.add_box("iron", dx + inward_sign * 0.058, base_y + 1.08, cz + width * 0.5 - 0.20, 0.035, 0.16, 0.11, bevel=0.008)

    def add_3d_stone_wainscot_relief(
        self,
        axis: str,
        span_start: float,
        span_end: float,
        fixed_coord: float,
        inward_sign: float,
        y_bottom: float = 0.04,
        y_top: float = 0.98,
        rows: int = 3,
        seed_offset: int = 0,
    ):
        """Soft beveled hand-painted style cobblestones matching `tavern_fireplace.glb`."""
        row_h = (y_top - y_bottom) / rows
        for r in range(rows):
            yc = y_bottom + (r + 0.5) * row_h
            cur = span_start + (0.22 if r % 2 == 1 else 0.04)
            k = seed_offset + r * 37
            while cur < span_end - 0.24:
                k += 1
                bw = 0.45 + ((k * 73) % 17) * 0.015
                if cur + bw > span_end - 0.04:
                    bw = span_end - 0.04 - cur
                if bw < 0.20:
                    break
                bh = row_h * 0.80
                depth = 0.042 + ((k * 41) % 5) * 0.0025
                mc = cur + bw * 0.5
                if axis == "X":
                    self.add_box("stone", mc, yc, fixed_coord + inward_sign * 0.158, bw * 0.90, bh, depth, bevel=0.026)
                else:
                    self.add_box("stone", fixed_coord + inward_sign * 0.158, yc, mc, depth, bh, bw * 0.90, bevel=0.026)
                cur += bw + 0.035

    @staticmethod
    def _append_bmesh(dst: bmesh.types.BMesh, src: bmesh.types.BMesh):
        src_uv = src.loops.layers.uv.active
        dst_uv = dst.loops.layers.uv.verify()
        vert_map = {}
        for v in src.verts:
            vert_map[v.index] = dst.verts.new(v.co)
        for f in src.faces:
            try:
                nf = dst.faces.new([vert_map[v.index] for v in f.verts])
                nf.smooth = False
                if src_uv is not None:
                    for sl, dl in zip(f.loops, nf.loops):
                        dl[dst_uv].uv = sl[src_uv].uv
            except ValueError:
                pass

    def finalize_objects(self, collection: bpy.types.Collection) -> list[bpy.types.Object]:
        objs = []
        for mat_key, bm in self.bmeshes.items():
            if len(bm.verts) == 0:
                bm.free()
                continue
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            mesh = bpy.data.meshes.new(f"TavernShell_{mat_key}")
            bm.to_mesh(mesh)
            bm.free()

            obj = bpy.data.objects.new(f"TavernShell_{mat_key}", mesh)
            obj.data.materials.append(self.materials[mat_key])
            collection.objects.link(obj)
            objs.append(obj)
        return objs


def assemble_tavern_interior(c: MaterialMeshCollector):
    # 1. SUBFLOOR & STAGGERED WARM HONEY-OAK FLOORBOARDS (Top surface Y = 0.000)
    c.add_box("timber", 0.0, -0.14, 0.0, 16.4, 0.25, 14.4)
    plank_w = 0.296
    plank_step = 0.308
    for i in range(52):
        x = -7.854 + i * plank_step
        joints = [-7.0, -2.6, 2.35, 7.0] if (i % 2 == 0) else [-7.0, -1.65, 3.25, 7.0]
        for seg in range(len(joints) - 1):
            z1, z2 = joints[seg], joints[seg + 1]
            plen = (z2 - z1) - 0.016
            cz = (z1 + z2) * 0.5
            c.add_box("floor", x, -0.014, cz, plank_w, 0.028, plen, bevel=0.005, uv_seed=i * 7 + seg * 19)
            for nz in (z1 + 0.12, z2 - 0.12):
                for nx_off in (-0.078, 0.078):
                    c.add_box("iron", x + nx_off, 0.001, nz, 0.026, 0.006, 0.026, bevel=0.002)

    # 2. BACK WALL (Z = -7.0): WC Doorway [-4.6..-3.0], Flat Center Bar Wall [-3.0..+1.5], Kitchen Doorway [+1.5..+3.3]
    back_spans = [(-8.0, -4.6), (-3.0, 1.5), (3.3, 8.0)]
    for idx, (a, b) in enumerate(back_spans):
        c.add_wall_x("mortar", a, b, -7.0, 0.0, 1.02, 0.30)
        c.add_3d_stone_wainscot_relief("X", a + 0.16, b - 0.16, -7.0, +1.0, rows=3, seed_offset=idx * 100)
        c.add_wall_x("plaster", a, b, -7.0, 1.02, 4.0, 0.30)
        c.add_box("timber", (a + b) * 0.5, 1.05, -6.78, b - a, 0.13, 0.18, bevel=0.014)
    c.add_wall_x("plaster", -4.6, -3.0, -7.0, 2.62, 4.0, 0.30)
    c.add_wall_x("plaster", 1.5, 3.3, -7.0, 2.62, 4.0, 0.30)

    # Warm, dressed, softly illuminated WC (-3.8) & Kitchen (+2.4) vestibules behind Z = -7.0 (no black slabs!)
    for idx_d, (cx, w) in enumerate(((-3.8, 1.6), (2.4, 1.8))):
        lf, rt = cx - w * 0.5, cx + w * 0.5
        c.add_box("timber", lf - 0.065, 1.32, -6.78, 0.15, 2.64, 0.22, bevel=0.014)
        c.add_box("timber", rt + 0.065, 1.32, -6.78, 0.15, 2.64, 0.22, bevel=0.014)
        c.add_box("timber", cx, 2.69, -6.78, w + 0.32, 0.16, 0.24, bevel=0.014)
        c.add_box("floor", cx, -0.014, -7.70, w + 0.3, 0.028, 1.45)
        c.add_box("alcove_warm", lf - 0.04, 1.35, -7.70, 0.10, 2.7, 1.45)
        c.add_box("alcove_warm", rt + 0.04, 1.35, -7.70, 0.10, 2.7, 1.45)
        c.add_box("timber", cx, 2.68, -7.70, w + 0.3, 0.10, 1.45)
        c.add_box("alcove_warm", cx, 1.35, -8.38, w + 0.2, 2.7, 0.10)
        # Architectural depth inside vestibule (oak wainscot trim + kitchen prep shelf!)
        c.add_box("timber", cx, 0.96, -8.30, w + 0.1, 0.12, 0.08)
        if idx_d == 1:
            # Kitchen counter & hanging upper shelf silhouette inside kitchen alcove
            c.add_box("oak", cx, 0.45, -8.12, w - 0.25, 0.90, 0.42, bevel=0.012)
            c.add_box("timber", cx, 1.75, -8.25, w - 0.30, 0.08, 0.24, bevel=0.01)

    # 3. LEFT WALL (X = -8.0): 2 Sunlit Leaded Windows (Z = -4.35, +3.95) + Stone Hearth Backing (Z = -0.4)
    left_solid_spans = [(-7.0, -5.30), (-3.40, 3.00), (4.90, 7.0)]
    for idx, (z1, z2) in enumerate(left_solid_spans):
        c.add_wall_z("mortar", -8.0, z1, z2, 0.0, 1.02, 0.30)
        c.add_3d_stone_wainscot_relief("Z", z1 + 0.15, z2 - 0.15, -8.0, +1.0, seed_offset=300 + idx * 80)
        c.add_wall_z("plaster", -8.0, z1, z2, 1.02, 4.0, 0.30)

    for wz in (-4.35, 3.95):
        c.add_wall_z("mortar", -8.0, wz - 0.96, wz + 0.96, 0.0, 1.02, 0.30)
        c.add_3d_stone_wainscot_relief("Z", wz - 0.88, wz + 0.88, -8.0, +1.0, seed_offset=int((wz + 10) * 31))
        c.add_wall_z("plaster", -8.0, wz - 0.96, wz + 0.96, 2.88, 4.0, 0.30)
        c.add_leaded_window("X", -8.0, 1.98, wz, 1.84, 1.72, inward_sign=+1.0)

    c.add_box("timber", -7.78, 1.05, -4.4, 0.18, 0.13, 5.2, bevel=0.014)
    c.add_box("timber", -7.78, 1.05, 4.4, 0.18, 0.13, 5.2, bevel=0.014)

    # Stone Hearth Chimney Breast Backing on Left Wall (Z = -0.4, width = 2.65m)
    hearth_z = -0.4
    c.add_box("mortar", -7.70, 2.0, hearth_z, 0.36, 4.0, 2.65, bevel=0.015)
    c.add_3d_stone_wainscot_relief("Z", hearth_z - 1.22, hearth_z + 1.22, -7.67, +1.0, y_bottom=0.08, y_top=3.85, rows=10, seed_offset=777)
    c.add_box("mortar", -7.72, 5.8, hearth_z, 0.32, 3.6, 1.85, bevel=0.015)
    c.add_3d_stone_wainscot_relief("Z", hearth_z - 0.85, hearth_z + 0.85, -7.71, +1.0, y_bottom=4.08, y_top=7.42, rows=9, seed_offset=888)

    # 4. RIGHT WALL (X = +8.0): Continuous Stone Wainscot + Warm Plaster + Timber Framing
    c.add_wall_z("mortar", 8.0, -7.0, 7.0, 0.0, 1.02, 0.30)
    c.add_3d_stone_wainscot_relief("Z", -6.8, 6.8, 8.0, -1.0, seed_offset=515)
    c.add_wall_z("plaster", 8.0, -7.0, 7.0, 1.02, 4.0, 0.30)
    c.add_box("timber", 7.78, 1.05, 0.0, 0.18, 0.13, 14.0, bevel=0.014)

    # 5. FRONT ENTRANCE WALL (Z = +7.0)
    front_spans = [(-8.0, -5.4), (-3.4, -1.25), (1.25, 3.4), (5.4, 8.0)]
    for idx, (a, b) in enumerate(front_spans):
        c.add_wall_x("mortar", a, b, 7.0, 0.0, 1.02, 0.30)
        c.add_3d_stone_wainscot_relief("X", a + 0.12, b - 0.12, 7.0, -1.0, seed_offset=900 + idx * 50)
        c.add_wall_x("plaster", a, b, 7.0, 1.02, 4.0, 0.30)
        c.add_box("timber", (a + b) * 0.5, 1.05, 6.78, b - a, 0.13, 0.18, bevel=0.014)

    for fx in (-4.4, 4.4):
        c.add_wall_x("mortar", fx - 1.0, fx + 1.0, 7.0, 0.0, 1.02, 0.30)
        c.add_wall_x("plaster", fx - 1.0, fx + 1.0, 7.0, 2.88, 4.0, 0.30)
        c.add_leaded_window("Z", fx, 1.98, 7.0, 1.84, 1.72, inward_sign=-1.0)

    c.add_wall_x("plaster", -1.25, 1.25, 7.0, 3.0, 4.0, 0.30)
    c.add_box("timber", -1.30, 1.52, 6.78, 0.18, 3.04, 0.24, bevel=0.015)
    c.add_box("timber", 1.30, 1.52, 6.78, 0.18, 3.04, 0.24, bevel=0.015)
    c.add_box("timber", 0.0, 3.06, 6.78, 2.82, 0.20, 0.26, bevel=0.015)
    c.add_box("oak", -0.61, 1.48, 6.88, 1.18, 2.94, 0.10, bevel=0.01)
    c.add_box("oak", 0.61, 1.48, 6.88, 1.18, 2.94, 0.10, bevel=0.01)

    # 6. HEAVY 1F PERIMETER TIMBER POSTS, IRON BASE SHOES & CLEAR ARCH KNEE-BRACES (ZERO WINDOW CLIPPING!)
    left_post_z = [-6.65, -2.05, 1.25, 6.65]
    for pz in left_post_z:
        c.add_box("timber", -7.58, 2.0, pz, 0.36, 4.0, 0.36, bevel=0.018)
        c.add_box("iron", -7.58, 0.18, pz, 0.44, 0.36, 0.44, bevel=0.01)
        c.add_iron_plate_with_bolts(-7.37, 3.82, pz, 0.06, 0.36, 0.46, "X+")
        # Keep arch braces high & compact (Y=3.02..3.78, span=0.80m) so they frame cleanly above 1F windows!
        dir_z = 1.0 if pz < 0 else -1.0
        c.add_curved_arch_brace("timber", (-7.58, 3.02, pz), (-7.58, 3.60, pz + dir_z * 0.28), (-7.58, 3.78, pz + dir_z * 0.80))

    right_post_z = [-6.65, -1.55, 2.0, 6.65]
    for pz in right_post_z:
        px = 7.62 if pz > -1.0 else 7.58
        c.add_box("timber", px, 2.0, pz, 0.34, 4.0, 0.34, bevel=0.018)
        c.add_box("iron", px, 0.18, pz, 0.42, 0.36, 0.42, bevel=0.01)
        if pz in (-1.55, 2.0):
            c.add_iron_plate_with_bolts(px - 0.20, 3.82, pz, 0.06, 0.34, 0.44, "X-")

    back_post_x = [-7.58, -2.95, 1.45, 5.45, 7.58]
    for px in back_post_x:
        c.add_box("timber", px, 2.0, -6.68, 0.36, 4.0, 0.36, bevel=0.018)
        c.add_box("iron", px, 0.18, -6.68, 0.44, 0.36, 0.44, bevel=0.01)

    for px in (-7.52, -2.95, 1.45, 5.45):
        c.add_curved_arch_brace("timber", (px, 2.75, -6.60), (px, 3.62, -5.95), (px, 3.86, -4.88), width=0.22, depth=0.22)

    c.add_box("timber", 0.0, 3.84, -6.64, 16.0, 0.34, 0.36, bevel=0.016)
    c.add_box("timber", -7.56, 3.84, 0.0, 0.36, 0.34, 14.0, bevel=0.016)
    c.add_box("timber", 7.56, 3.84, 0.0, 0.36, 0.34, 14.0, bevel=0.016)
    c.add_box("timber", 0.0, 3.84, 6.64, 16.0, 0.34, 0.36, bevel=0.016)

    # 7. UPPER FLOOR (Y = 4.0..7.6m): SYMMETRIC 2F STONE FRIEZE BANDS ON LEFT & RIGHT WALLS!
    c.add_wall_z("mortar", -8.0, -7.0, 7.0, 4.02, 4.92, 0.30)
    c.add_3d_stone_wainscot_relief("Z", -6.8, -1.5, -8.0, +1.0, y_bottom=4.08, y_top=4.86, rows=2, seed_offset=1100)
    c.add_3d_stone_wainscot_relief("Z", 0.7, 6.8, -8.0, +1.0, y_bottom=4.08, y_top=4.86, rows=2, seed_offset=1200)
    c.add_box("timber", -7.76, 4.96, 0.0, 0.18, 0.14, 14.0, bevel=0.012)

    c.add_wall_z("mortar", 8.0, -1.4, 7.0, 4.02, 4.92, 0.30)
    c.add_3d_stone_wainscot_relief("Z", -1.2, 6.8, 8.0, -1.0, y_bottom=4.08, y_top=4.86, rows=2, seed_offset=1300)
    c.add_box("timber", 7.76, 4.96, 2.8, 0.18, 0.14, 8.4, bevel=0.012)

    # Upper Left Windows (Z = -4.35, +3.95, Y = 5.15..6.72) — centered cleanly inside bays!
    c.add_wall_z("plaster", -8.0, -7.0, -5.28, 4.92, 7.6, 0.30)
    c.add_wall_z("plaster", -8.0, -3.42, 3.02, 4.92, 7.6, 0.30)
    c.add_wall_z("plaster", -8.0, 4.88, 7.0, 4.92, 7.6, 0.30)
    for wz in (-4.35, 3.95):
        c.add_wall_z("plaster", -8.0, wz - 0.94, wz + 0.94, 6.75, 7.6, 0.30)
        c.add_leaded_window("X", -8.0, 5.90, wz, 1.80, 1.54, inward_sign=+1.0)

    # Upper Back Wall + 3 Sculpted Bedroom Doors
    c.add_wall_x("plaster", -8.0, 8.0, -7.0, 4.0, 7.6, 0.30)
    for dx in (-4.5, 0.0, 4.3):
        c.add_sculpted_bedroom_door("Z", dx, 4.0, -6.84, width=1.48, height=2.48, inward_sign=+1.0)

    # Upper Right Wall + 2 Sculpted Bedroom Doors + 1 Stairwell Window (Z = +3.5)
    c.add_wall_z("plaster", 8.0, -7.0, -1.4, 4.0, 7.6, 0.30)
    c.add_wall_z("plaster", 8.0, -1.4, 2.55, 4.92, 7.6, 0.30)
    c.add_wall_z("plaster", 8.0, 4.45, 7.0, 4.92, 7.6, 0.30)
    c.add_wall_z("plaster", 8.0, 2.55, 4.45, 6.75, 7.6, 0.30)
    c.add_leaded_window("X", 8.0, 5.90, 3.50, 1.80, 1.54, inward_sign=-1.0)
    for dz in (-5.5, -3.4):
        c.add_sculpted_bedroom_door("X", 7.84, 4.0, dz, width=1.44, height=2.48, inward_sign=-1.0)

    c.add_wall_x("plaster", -8.0, 8.0, 7.0, 4.0, 7.6, 0.30)

    # 2F Perimeter Posts (Note: arch braces placed ONLY on back wall & trusses, NEVER crossing left/right 2F windows!)
    for pz in (-6.65, -2.05, 1.25, 6.65):
        c.add_box("timber", -7.58, 5.8, pz, 0.34, 3.6, 0.34, bevel=0.016)
        c.add_box("timber", 7.58, 5.8, pz, 0.34, 3.6, 0.34, bevel=0.016)
    for px in (-2.25, 2.15):
        c.add_box("timber", px, 5.8, -6.68, 0.30, 3.6, 0.30, bevel=0.016)
        c.add_curved_arch_brace("timber", (px, 6.55, -6.68), (px - 0.35, 7.25, -6.68), (px - 1.00, 7.50, -6.68))
        c.add_curved_arch_brace("timber", (px, 6.55, -6.68), (px + 0.35, 7.25, -6.68), (px + 1.00, 7.50, -6.68))

    c.add_box("timber", 0.0, 7.52, -6.64, 16.0, 0.32, 0.36, bevel=0.016)
    c.add_box("timber", 0.0, 7.52, 6.64, 16.0, 0.32, 0.36, bevel=0.016)
    c.add_box("timber", -7.56, 7.52, 0.0, 0.36, 0.32, 14.0, bevel=0.016)
    c.add_box("timber", 7.56, 7.52, 0.0, 0.36, 0.32, 14.0, bevel=0.016)

    # 8. 2F BALCONY GALLERY, COFFERED JOISTS, BOLTED IRON PLATES & BALUSTRADE
    c.add_box("timber", 0.0, 3.90, -5.90, 15.8, 0.20, 2.22, bevel=0.01)
    c.add_box("timber", 6.72, 3.90, -4.25, 2.50, 0.20, 5.52, bevel=0.01)
    for bz in np.arange(-6.88, -4.85, 0.27):
        c.add_box("floor", 0.0, 4.008, float(bz), 15.7, 0.018, 0.255, bevel=0.003)
    for bx in np.arange(5.62, 7.82, 0.27):
        c.add_box("floor", float(bx), 4.008, -3.15, 0.255, 0.018, 3.30, bevel=0.003)

    for jx in np.linspace(-7.2, 5.2, 12):
        c.add_box("timber", float(jx), 3.74, -5.88, 0.18, 0.20, 2.15, bevel=0.01)

    back_rail_z = -4.78
    right_rail_x = 5.45
    c.add_box("timber", -1.18, 3.92, back_rail_z, 13.35, 0.34, 0.28, bevel=0.016)
    c.add_box("timber", right_rail_x, 3.92, -3.14, 0.28, 0.34, 3.40, bevel=0.016)

    for px in (-6.8, -2.95, 1.45, 5.45):
        c.add_iron_plate_with_bolts(px, 3.92, back_rail_z + 0.15, 0.44, 0.34, 0.05, "Z+")
    for pz in (-4.1, -2.1):
        c.add_iron_plate_with_bolts(right_rail_x - 0.15, 3.92, pz, 0.05, 0.34, 0.42, "X-")

    c.add_box("timber", -1.18, 4.94, back_rail_z, 13.30, 0.14, 0.18, bevel=0.012)
    c.add_box("timber", -1.18, 4.16, back_rail_z, 13.30, 0.11, 0.15, bevel=0.01)
    for nx in (-7.55, -2.95, 1.45, 5.45):
        c.add_box("timber", nx, 4.54, back_rail_z, 0.24, 1.04, 0.24, bevel=0.014)
    for bx in np.arange(-7.20, 5.15, 0.38):
        if any(abs(float(bx) - nx) < 0.22 for nx in (-7.55, -2.95, 1.45, 5.45)):
            continue
        c.add_box("oak", float(bx), 4.55, back_rail_z, 0.085, 0.70, 0.085, bevel=0.008)

    c.add_box("timber", right_rail_x, 4.94, -3.14, 0.18, 0.14, 3.30, bevel=0.012)
    c.add_box("timber", right_rail_x, 4.16, -3.14, 0.15, 0.11, 3.30, bevel=0.01)
    for bz in np.arange(-4.45, -1.75, 0.38):
        c.add_box("oak", right_rail_x, 4.55, float(bz), 0.085, 0.70, 0.085, bevel=0.008)

    # 9. MONUMENTAL RIGHT-WALL WOODEN STAIRCASE (X = 5.45..7.75, Z = +4.8 -> -1.5, Y = 0 -> 4.0m)
    # Clean paneled plaster+oak spandrel (zero dark blotches!) and sculpted foreground newel post!
    steps = 15
    s_start_z = 4.80
    s_end_z = -1.50
    s_run = s_start_z - s_end_z
    tread_d = s_run / steps
    s_left_x = 5.45
    s_right_x = 7.75
    s_cx = (s_left_x + s_right_x) * 0.5
    s_w = s_right_x - s_left_x

    for i in range(steps):
        y_top = ((i + 1) / steps) * 4.0
        y_prev = (i / steps) * 4.0
        tz = s_start_z - (i + 0.5) * tread_d
        c.add_box("oak", s_cx, y_top - 0.045, tz, s_w, 0.09, tread_d + 0.04, bevel=0.01)
        c.add_box("timber", s_cx, y_top - 0.04, tz + tread_d * 0.51, s_w + 0.02, 0.07, 0.045, bevel=0.01)
        c.add_box("timber", s_cx, (y_prev + y_top) * 0.5, tz + tread_d * 0.46, s_w - 0.04, (y_top - y_prev), 0.05)
        if y_prev > 0.12:
            # Clean warm plaster spandrel with horizontal timber wainscot rail matching hall walls!
            if y_prev <= 1.02:
                c.add_box("oak", s_left_x + 0.10, y_prev * 0.5, tz, 0.16, y_prev, tread_d + 0.01)
            else:
                c.add_box("oak", s_left_x + 0.10, 0.51, tz, 0.16, 1.02, tread_d + 0.01)
                c.add_box("plaster", s_left_x + 0.10, (1.02 + y_prev) * 0.5, tz, 0.14, y_prev - 1.02, tread_d + 0.01)
            if i % 3 == 0:
                c.add_box("timber", s_left_x + 0.08, y_prev * 0.5, tz, 0.20, y_prev, 0.14, bevel=0.01)

    c.add_beam("timber", (s_left_x, 0.05, s_start_z + 0.16), (s_left_x, 4.02, s_end_z - 0.12), 0.24, 0.32)
    c.add_beam("timber", (s_right_x, 0.05, s_start_z + 0.16), (s_right_x, 4.02, s_end_z - 0.12), 0.20, 0.30)
    c.add_beam("timber", (s_left_x, 1.04, s_start_z + 0.05), (s_left_x, 4.96, s_end_z), 0.16, 0.18)
    c.add_beam("timber", (s_right_x, 1.04, s_start_z + 0.05), (s_right_x, 4.96, s_end_z), 0.14, 0.16)

    for i in range(steps):
        t = (i + 0.5) / steps
        bz = s_start_z - t * s_run
        by = t * 4.0
        c.add_box("oak", s_left_x, by + 0.52, bz, 0.085, 0.86, 0.085, bevel=0.008)

    # Prominent Foreground Bottom Newel Post with Iron Collar (matching right side of reference!)
    c.add_box("timber", s_left_x, 0.72, s_start_z + 0.06, 0.36, 1.44, 0.36, bevel=0.02)
    c.add_box("oak", s_left_x, 1.48, s_start_z + 0.06, 0.40, 0.10, 0.40, bevel=0.015)
    c.add_iron_plate_with_bolts(s_left_x, 0.18, s_start_z + 0.06, 0.44, 0.34, 0.44, "Z+")
    c.add_box("timber", s_right_x, 0.66, s_start_z + 0.06, 0.28, 1.32, 0.34, bevel=0.016)
    c.add_box("timber", s_left_x, 4.54, s_end_z, 0.30, 1.12, 0.30, bevel=0.016)

    # 10. CATHEDRAL PLANKED TIMBER ROOF, GABLE TRIANGLES & 5 KING-POST A-FRAME TRUSSES
    pitch = math.atan2(3.0, 8.0)
    rafter_len = math.sqrt(8.0 * 8.0 + 3.0 * 3.0) + 0.35

    c.add_box("oak", -4.02, 9.14, 0.0, rafter_len, 0.16, 14.3, bevel=0.008, rot_three=(0.0, 0.0, pitch))
    c.add_box("oak", 4.02, 9.14, 0.0, rafter_len, 0.16, 14.3, bevel=0.008, rot_three=(0.0, 0.0, -pitch))
    c.add_box("timber", 0.0, 10.50, 0.0, 0.40, 0.42, 14.3, bevel=0.018)

    for frac in (0.33, 0.67):
        px = 8.0 * (1.0 - frac)
        py = 7.55 + 3.0 * frac
        c.add_box("timber", -px, py, 0.0, 0.22, 0.24, 14.1, bevel=0.012, rot_three=(0.0, 0.0, pitch))
        c.add_box("timber", px, py, 0.0, 0.22, 0.24, 14.1, bevel=0.012, rot_three=(0.0, 0.0, -pitch))

    for gz in (-7.0, 7.0):
        steps_g = 12
        for gi in range(steps_g):
            y1 = 7.58 + (gi / steps_g) * 3.0
            y2 = 7.58 + ((gi + 1) / steps_g) * 3.0
            ym = (y1 + y2) * 0.5
            half_span = max(0.25, 8.0 * (1.0 - ((ym - 7.58) / 3.05)))
            c.add_wall_x("plaster", -half_span, half_span, gz, y1, y2 + 0.02, 0.28, bevel=0.0)

    for tz in (-6.2, -3.1, 0.0, 3.1, 6.2):
        c.add_box("timber", 0.0, 7.52, tz, 15.6, 0.34, 0.32, bevel=0.018)
        c.add_beam("timber", (-7.85, 7.55, tz), (0.0, 10.52, tz), 0.30, 0.32)
        c.add_beam("timber", (7.85, 7.55, tz), (0.0, 10.52, tz), 0.30, 0.32)
        c.add_beam("timber", (0.0, 7.55, tz), (0.0, 10.48, tz), 0.30, 0.30)
        c.add_beam("timber", (0.0, 7.72, tz), (-3.55, 9.18, tz), 0.22, 0.24)
        c.add_beam("timber", (0.0, 7.72, tz), (3.55, 9.18, tz), 0.22, 0.24)
        # Compact curved truss braces strictly at Y = 6.65..7.46 (safely above window tops!)
        c.add_curved_arch_brace("timber", (-7.52, 6.68, tz), (-7.05, 7.28, tz), (-6.10, 7.46, tz), width=0.20, depth=0.22)
        c.add_curved_arch_brace("timber", (7.52, 6.68, tz), (7.05, 7.28, tz), (6.10, 7.46, tz), width=0.20, depth=0.22)
        for face in ("Z+", "Z-"):
            f_off = 0.17 if face == "Z+" else -0.17
            c.add_iron_plate_with_bolts(0.0, 7.62, tz + f_off, 0.88, 0.42, 0.04, face)
            c.add_iron_plate_with_bolts(0.0, 10.22, tz + f_off, 0.64, 0.44, 0.04, face)
            c.add_iron_plate_with_bolts(-3.6, 7.52, tz + f_off, 0.48, 0.36, 0.04, face)
            c.add_iron_plate_with_bolts(3.6, 7.52, tz + f_off, 0.48, 0.36, 0.04, face)


def render_interior_qa_views(glb_path: str, out_dir: str):
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb_path)

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("TavernQAWorld")
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.28, 0.21, 0.15, 1.0)
        bg.inputs[1].default_value = 1.0
    scene.world = world

    lights = [
        ("ChandelierLight", (0.0, 0.5, 5.8), (1.0, 0.80, 0.52), 820.0),
        ("BarWarmLight", (-0.8, 4.8, 2.8), (1.0, 0.76, 0.48), 420.0),
        ("SunWindowLight1", (-6.2, 3.6, 3.8), (1.0, 0.92, 0.76), 420.0),
        ("SunWindowLight2", (-6.2, -3.5, 3.8), (1.0, 0.92, 0.76), 420.0),
        ("StairFillLight", (4.5, -2.5, 3.2), (1.0, 0.82, 0.58), 400.0),
    ]
    for lname, loc, col, energy in lights:
        ld = bpy.data.lights.new(lname, type="POINT")
        ld.color = col
        ld.energy = energy
        ld.shadow_soft_size = 0.75
        lo = bpy.data.objects.new(lname, ld)
        lo.location = loc
        bpy.context.collection.objects.link(lo)

    cam_data = bpy.data.cameras.new("InteriorCam")
    cam_data.lens = 19.0
    cam_obj = bpy.data.objects.new("InteriorCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    shots = [
        ("qa_shell_v3_entrance.png", b_pos(0.0, 2.75, 6.45), b_pos(0.0, 2.25, -3.2)),
        ("qa_shell_v3_hearth.png", b_pos(4.4, 2.45, 4.6), b_pos(-7.2, 2.55, -1.2)),
    ]
    for fname, eye, target in shots:
        cam_obj.location = eye
        direction = (target - eye).normalized()
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(out_dir, fname)
        bpy.ops.render.render(write_still=True)
        print("RENDERED_INTERIOR_QA:", fname)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = build_materials()
    collector = MaterialMeshCollector(materials)
    assemble_tavern_interior(collector)

    root = bpy.data.objects.new("TavernLobbyInteriorShell", None)
    bpy.context.collection.objects.link(root)
    objs = collector.finalize_objects(bpy.context.collection)

    total_tris = 0
    for o in objs:
        o.parent = root
        total_tris += sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=85,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )

    size_mb = os.path.getsize(OUT_GLB) / (1024 * 1024)
    print(f"EXPORTED: {OUT_GLB} | meshes={len(objs)} | tris={total_tris} | size={size_mb:.2f} MB")

    qa_dir = r"C:\Users\user\.gemini\antigravity\brain\cde2aca1-beda-4055-9e73-b2119e0ad024\scratch\interior_qa"
    render_interior_qa_views(OUT_GLB, qa_dir)


if __name__ == "__main__":
    main()
