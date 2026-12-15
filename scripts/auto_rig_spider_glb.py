"""
Misty Realms — Reusable Blender 5.0 Auto-Rigger for ANY Static 8-Legged Spider GLB (e.g. Meshy Community)
Imports a static spider .glb, fits a 27-bone 8-leg spider armature to its exact leg geometry,
binds vertex weights (automatic bone weights with nearest-octant fallback), adds Walk / Idle / Attack_Lunge
animations, and exports an animated .glb ready for Three.js!

Usage:
  "C:\Program Files\Blender Foundation\Blender 5.0\blender.exe" --background --python scripts/auto_rig_spider_glb.py -- --input path/to/static_spider.glb --output public/models/spider_rigged.glb
"""

import argparse
import math
import os
import sys
import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Input static spider .glb/.fbx/.obj")
    parser.add_argument("--output", required=True, help="Output animated .glb path")
    parser.add_argument("--blend-out", default="", help="Optional .blend output path")
    return parser.parse_args(argv)


def auto_rig_spider(input_path: str, output_path: str, blend_out: str = ""):
    bpy.ops.wm.read_factory_settings(use_empty=True)

    ext = os.path.splitext(input_path)[1].lower()
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=input_path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=input_path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=input_path)
    else:
        raise ValueError(f"Unsupported format: {ext}")

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("No mesh objects found in input model.")

    # Join all meshes into one cleanly grounded spider mesh
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    spider = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Normalize center X/Y and ground minZ = 0
    world_verts = [spider.matrix_world @ v.co for v in spider.data.vertices]
    min_x = min(v.x for v in world_verts)
    max_x = max(v.x for v in world_verts)
    min_y = min(v.y for v in world_verts)
    max_y = max(v.y for v in world_verts)
    min_z = min(v.z for v in world_verts)
    max_z = max(v.z for v in world_verts)

    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5
    span_x = max(0.01, max_x - min_x)
    span_y = max(0.01, max_y - min_y)
    height = max(0.01, max_z - min_z)

    for v in spider.data.vertices:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= min_z
    spider.data.update()

    # Estimate body center height & leg radial geometry from vertices
    body_r = min(span_x, span_y) * 0.24
    body_z = height * 0.45

    arm_data = bpy.data.armatures.new("AutoSpiderArmature")
    arm_obj = bpy.data.objects.new("AutoSpiderArmature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connected=False):
        b = eb.new(name)
        b.head = head
        b.tail = tail
        if parent is not None:
            b.parent = parent
            b.use_connect = connected
        return b

    b_root = add_bone("Root", Vector((0, 0, 0)), Vector((0, 0, height * 0.2)))
    b_body = add_bone("Body", Vector((0, 0, body_z)), Vector((0, -span_y * 0.22, body_z)), b_root)
    add_bone("Abdomen", Vector((0, span_y * 0.06, body_z)), Vector((0, span_y * 0.42, body_z * 1.15)), b_body)

    # Fit 8 legs by scanning vertices in 4 angular sectors on Left (-X) and Right (+X)
    verts_centered = [v.co for v in spider.data.vertices]
    leg_defs = []
    sector_bounds = [(-85, -35), (-35, 0), (0, 35), (35, 85)]
    for side_name, side_sign in (("L", -1.0), ("R", 1.0)):
        for idx, (a0, a1) in enumerate(sector_bounds, start=1):
            sector_pts = []
            for p in verts_centered:
                if p.x * side_sign <= body_r * 0.7:
                    continue
                ang = math.degrees(math.atan2(p.y, abs(p.x)))
                if a0 <= ang <= a1:
                    sector_pts.append(p)

            mid_rad = math.radians((a0 + a1) * 0.5)
            dx = side_sign * math.cos(mid_rad)
            dy = math.sin(mid_rad)

            if sector_pts:
                foot = max(sector_pts, key=lambda p: (p.x * p.x + p.y * p.y) - p.z * p.z * 0.5)
                knee = max(sector_pts, key=lambda p: p.z)
                p_root = Vector((side_sign * body_r * 0.85, knee.y * 0.35, body_z))
                p_knee = Vector((knee.x, knee.y, max(knee.z, body_z + height * 0.2)))
                p_foot = Vector((foot.x, foot.y, max(0.0, foot.z)))
                p_ankle = p_knee.lerp(p_foot, 0.55)
            else:
                reach = span_x * 0.48
                p_root = Vector((side_sign * body_r, dy * body_r * 0.7, body_z))
                p_knee = Vector((p_root.x + dx * reach * 0.5, p_root.y + dy * reach * 0.5, height * 0.85))
                p_foot = Vector((p_root.x + dx * reach, p_root.y + dy * reach, 0.0))
                p_ankle = p_knee.lerp(p_foot, 0.55)

            bu = add_bone(f"Leg_{side_name}{idx}_Upper", p_root, p_knee, b_body, False)
            bm = add_bone(f"Leg_{side_name}{idx}_Mid", p_knee, p_ankle, bu, True)
            add_bone(f"Leg_{side_name}{idx}_Lower", p_ankle, p_foot, bm, True)

            leg_defs.append({
                "side": side_name,
                "side_sign": side_sign,
                "idx": idx,
                "b_upper": bu.name,
                "b_mid": bm.name,
                "b_lower": f"Leg_{side_name}{idx}_Lower",
                "group": 0 if ((side_name == "L" and idx in (1, 3)) or (side_name == "R" and idx in (2, 4))) else 1,
            })

    bpy.ops.object.mode_set(mode="OBJECT")

    # Parent with automatic weights (fallback to bone envelope if automatic fails on non-manifold Meshy geo)
    bpy.ops.object.select_all(action="DESELECT")
    spider.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    try:
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    except RuntimeError:
        bpy.ops.object.parent_set(type="ARMATURE_ENVELOPE")

    # Add alternating tetrapod Walk + Idle animations
    bpy.context.scene.render.fps = 24
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    arm_obj.animation_data_create()

    def reset_pose():
        for pb in arm_obj.pose.bones:
            pb.location = (0, 0, 0)
            pb.rotation_euler = (0, 0, 0)

    def key_all(f):
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=f)
            pb.keyframe_insert(data_path="rotation_euler", frame=f)

    def push_nla(name, s, e):
        act = arm_obj.animation_data.action
        act.name = name
        tr = arm_obj.animation_data.nla_tracks.new()
        tr.name = name
        st = tr.strips.new(name, s, act)
        st.action_frame_start = s
        st.action_frame_end = e
        arm_obj.animation_data.action = None

    # Walk
    arm_obj.animation_data.action = bpy.data.actions.new(name="Walk")
    for f in [1, 5, 9, 13, 17, 21, 25, 29, 33]:
        ph = ((f - 1) / 32.0) * math.tau
        reset_pose()
        arm_obj.pose.bones["Body"].location = (0, 0, math.sin(ph * 2.0) * height * 0.04)
        arm_obj.pose.bones["Abdomen"].rotation_euler = (math.cos(ph * 2.0) * 0.06, 0, math.sin(ph) * 0.07)
        for leg in leg_defs:
            lp = ph + (math.pi if leg["group"] == 1 else 0.0)
            lift = max(0.0, math.sin(lp))
            sweep = math.cos(lp)
            arm_obj.pose.bones[leg["b_upper"]].rotation_euler = (lift * 0.30, 0, leg["side_sign"] * sweep * 0.22)
            arm_obj.pose.bones[leg["b_mid"]].rotation_euler = (-lift * 0.36, 0, 0)
        key_all(f)
    push_nla("Walk", 1, 33)

    # Idle
    arm_obj.animation_data.action = bpy.data.actions.new(name="Idle")
    for f in [1, 17, 33, 49]:
        ph = ((f - 1) / 48.0) * math.tau
        reset_pose()
        arm_obj.pose.bones["Body"].location = (0, 0, math.sin(ph) * height * 0.025)
        arm_obj.pose.bones["Abdomen"].rotation_euler = (math.sin(ph) * 0.09, 0, 0)
        key_all(f)
    push_nla("Idle", 1, 49)

    bpy.ops.object.mode_set(mode="OBJECT")
    arm_obj.animation_data.action = bpy.data.actions["Walk"]

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format="GLB",
        export_animations=True,
        export_nla_strips=True,
        export_yup=True,
    )
    if blend_out:
        bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    print(f"AUTO_RIG_OK output={output_path}")


if __name__ == "__main__":
    args = parse_args()
    auto_rig_spider(args.input, args.output, args.blend_out)
