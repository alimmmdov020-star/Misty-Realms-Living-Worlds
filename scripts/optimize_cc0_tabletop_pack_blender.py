"""
Misty Realms — Blender 5.0 Batch Optimizer for Meshy Community CC0 Tabletop Miniatures & Small Props
Decimates raw high-poly Meshy Community .glb files (9MB-110MB) down to lightweight 60-FPS web-ready
1K WebP PBR .glb assets (~300KB-950KB) centered at X=0, Y=0 with grounded base at Z=0.
"""

import os
import sys
import bpy

DOWNLOADS_DIR = r"C:\Users\user\.gemini\antigravity\brain\cde2aca1-beda-4055-9e73-b2119e0ad024\browser_sandbox\downloads"
OUT_DIR = r"C:\Users\user\.gemini\antigravity\scratch\Misty-Realms-Living-Worlds\public\models\external"

ITEMS = [
    # (raw_filename, output_filename, max_tris, max_tex)
    ("Meshy_AI_Crystals_20260213_texture.glb", "prop_arcane_crystals.glb", 9000, 1024),
    ("Meshy_AI_Shrinking_Mushroom_Extract_20261118_texture.glb", "prop_purple_potion_flask.glb", 9000, 1024),
    ("Meshy_AI_Emerald_Chalice_20261119_texture.glb", "prop_jeweled_chalice.glb", 10000, 1024),
    ("Meshy_AI_Sands_of_Time_20261125_texture.glb", "prop_tabletop_hourglass.glb", 10000, 1024),
    ("Meshy_AI_Ancient_Scroll_20261115_texture.glb", "prop_ancient_scroll.glb", 9000, 1024),
    ("Meshy_AI_Knight_Miniature_20261205_texture.glb", "fig_knight_miniature.glb", 14000, 1024),
    ("Meshy_AI_Wizard_Miniature_3D_20261125_image-to-3d-texture.glb", "fig_wizard_miniature.glb", 14000, 1024),
    ("Meshy_AI_Bronze_Firewing_20261116_texture.glb", "fig_dragon_miniature.glb", 14000, 1024),
]


def optimize_one(src_path: str, dst_path: str, max_tris: int, max_tex: int):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src_path)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.vertices) > 0]
    if not meshes:
        raise RuntimeError(f"No mesh found in {src_path}")

    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.modifiers.clear()
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()

    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Resize large PBR textures to crisp 1K WebP target
    for img in list(bpy.data.images):
        try:
            _ = len(img.pixels)
            w, h = img.size[0], img.size[1]
            if w > 0 and h > 0 and max_tex > 0 and max(w, h) > max_tex:
                sc = max_tex / float(max(w, h))
                img.scale(max(64, int(round(w * sc))), max(64, int(round(h * sc))))
                img.pack()
        except Exception:
            pass

    orig_polys = len(obj.data.polygons)
    if max_tris > 0 and orig_polys > max_tris:
        ratio = max(0.005, min(1.0, float(max_tris) / float(orig_polys)))
        mod = obj.modifiers.new(name="TabletopDecimate", type="DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)

    # Center X/Y and ground minZ = 0
    coords = [v.co for v in obj.data.vertices]
    cx = (min(c.x for c in coords) + max(c.x for c in coords)) * 0.5
    cy = (min(c.y for c in coords) + max(c.y for c in coords)) * 0.5
    mz = min(c.z for c in coords)
    for v in obj.data.vertices:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= mz
    obj.data.update()

    # Smooth shading on faces
    for poly in obj.data.polygons:
        poly.use_smooth = True

    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=dst_path,
        export_format="GLB",
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=86,
        export_yup=True,
    )

    out_kb = os.path.getsize(dst_path) / 1024.0
    final_polys = len(obj.data.polygons)
    print(f"OK {os.path.basename(dst_path)}: {orig_polys} -> {final_polys} tris | {out_kb:.1f} KB")


def main():
    for raw_name, out_name, max_tris, max_tex in ITEMS:
        src = os.path.join(DOWNLOADS_DIR, raw_name)
        dst = os.path.join(OUT_DIR, out_name)
        if not os.path.exists(src):
            print(f"MISSING: {src}", file=sys.stderr)
            continue
        optimize_one(src, dst, max_tris, max_tex)


if __name__ == "__main__":
    main()
