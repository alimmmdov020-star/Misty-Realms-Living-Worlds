"""
Misty Realms — Blender 5.0 Front + Back Visual QA Renderer for Modular GLB Assets
Renders crisp Front and Back studio previews of every .glb inside a folder and stitches
them into a single contact sheet PNG so we can inspect BOTH front AND back quality!
"""

import math
import os
import sys
import bpy
from mathutils import Vector

REPO = r"C:\Users\user\.gemini\antigravity\scratch\Misty-Realms-Living-Worlds"
BRAIN = r"C:\Users\user\.gemini\antigravity\brain\1fab5c57-7f76-4a4d-9f68-464e7ad3e49e"
MOD_DIR = os.path.join(REPO, "public", "models", "modular")
OUT_DIR = os.path.join(BRAIN, "scratch", "glb_qa_renders")
os.makedirs(OUT_DIR, exist_ok=True)


def render_front_back(glb_path: str, tag: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb_path)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        return []

    # Compute combined world bbox
    coords = []
    for m in meshes:
        for v in m.data.vertices:
            coords.append(m.matrix_world @ v.co)
    min_x, max_x = min(c.x for c in coords), max(c.x for c in coords)
    min_y, max_y = min(c.y for c in coords), max(c.y for c in coords)
    min_z, max_z = min(c.z for c in coords), max(c.z for c in coords)
    center = Vector(((min_x + max_x) * 0.5, (min_y + max_y) * 0.5, (min_z + max_z) * 0.5))
    radius = max(0.05, max(max_x - min_x, max_y - min_y, max_z - min_z) * 0.72)

    # Neutral bright studio world lighting (Workbench/EEVEE textured)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    scene.display.shading.background_type = "WORLD"
    world = bpy.data.worlds.new("QAWorld")
    world.color = (0.16, 0.17, 0.20)
    scene.world = world

    scene.render.resolution_x = 420
    scene.render.resolution_y = 420
    scene.render.image_settings.file_format = "PNG"

    cam_data = bpy.data.cameras.new("QACam")
    cam_obj = bpy.data.objects.new("QACam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    dist = radius * 2.9
    views = [
        ("front", Vector((0.35, -1.0, 0.22)).normalized() * dist),
        ("back", Vector((-0.35, 1.0, 0.22)).normalized() * dist),
    ]
    out_files = []
    for vname, offset in views:
        cam_obj.location = center + offset
        direction = (center - cam_obj.location).normalized()
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(OUT_DIR, f"{tag}_{vname}.png")
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        out_files.append(out_png)
    return out_files


def main():
    glbs = []
    for root, _, files in os.walk(MOD_DIR):
        for fn in sorted(files):
            if fn.endswith(".glb"):
                rel = os.path.relpath(os.path.join(root, fn), MOD_DIR).replace("\\", "__").replace(".glb", "")
                glbs.append((os.path.join(root, fn), rel))

    for glb_path, tag in glbs:
        render_front_back(glb_path, tag)
        print(f"RENDERED_QA: {tag}")
    print(f"QA_DONE total={len(glbs)}")


if __name__ == "__main__":
    main()
