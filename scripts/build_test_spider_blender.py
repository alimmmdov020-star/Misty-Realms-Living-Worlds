"""
Misty Realms — Blender 5.0 Stylized 8-Legged Cave Spider Boss Builder & Rigger
Generates a stylized dark-fantasy 8-legged Cave Spider Boss with:
  - 27-bone spider armature (Root, Body, Abdomen, Fang_L/R, 8 x 3-segment legs)
  - 3 looping NLA animations exported to GLB: Walk (tetrapod gait), Idle, Attack_Lunge
  - Saves both `public/models/boss_cave_spider_rigged.glb` and an inspectable `.blend` file.

Usage:
  "C:\Program Files\Blender Foundation\Blender 5.0\blender.exe" --background --python scripts/build_test_spider_blender.py
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
OUT_GLB = os.path.join(REPO_ROOT, "public", "models", "boss_cave_spider_rigged.glb")
OUT_BLEND = os.path.join(
    os.path.expanduser("~"),
    ".gemini",
    "antigravity",
    "brain",
    "1fab5c57-7f76-4a4d-9f68-464e7ad3e49e",
    "scratch",
    "cave_spider_boss_rigged.blend",
)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(name, base_color, roughness=0.55, metallic=0.08, emission_color=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission_color is not None and emission_strength > 0.0:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def create_tapered_limb_mesh(name, p0, p1, r0, r1, mat, segments=8):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    vec = p1 - p0
    length = vec.length
    if length < 1e-4:
        length = 0.01
    # Build tapered cylinder along +Z from 0 to length
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=r0,
        radius2=r1,
        depth=length,
        matrix=Matrix.Translation((0.0, 0.0, length * 0.5)),
    )
    # Orient from p0 to p1
    z_axis = Vector((0.0, 0.0, 1.0))
    quat = z_axis.rotation_difference(vec.normalized())
    mat_world = Matrix.Translation(p0) @ quat.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=mat_world, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    for poly in mesh.polygons:
        poly.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def create_ellipsoid_mesh(name, center, radii, mat, subdivs=2, rot_euler=(0.0, 0.0, 0.0)):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivs, radius=1.0)
    scale_mat = Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))
    rot_mat = Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    trans_mat = Matrix.Translation(center)
    bmesh.ops.transform(bm, matrix=trans_mat @ rot_mat @ scale_mat, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    for poly in mesh.polygons:
        poly.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def join_and_assign_vertex_group(objs, group_name, combined_list):
    for obj in objs:
        vg = obj.vertex_groups.new(name=group_name)
        verts = [v.index for v in obj.data.vertices]
        vg.add(verts, 1.0, "REPLACE")
        combined_list.append(obj)


def build_spider():
    clear_scene()

    # Materials (stylized WoW / Hearthstone cave spider chitin palette)
    mat_chitin = make_pbr_material("SpiderChitinDark", (0.09, 0.07, 0.12), roughness=0.42, metallic=0.18)
    mat_chitin_armor = make_pbr_material("SpiderArmorViolet", (0.19, 0.11, 0.25), roughness=0.38, metallic=0.22)
    mat_leg_joint = make_pbr_material("SpiderLegChitin", (0.14, 0.09, 0.16), roughness=0.45, metallic=0.15)
    mat_claw = make_pbr_material("SpiderClawObsidian", (0.04, 0.03, 0.05), roughness=0.28, metallic=0.42)
    mat_crimson_rune = make_pbr_material(
        "SpiderCrimsonMark",
        (0.75, 0.08, 0.14),
        roughness=0.35,
        metallic=0.1,
        emission_color=(0.95, 0.12, 0.18),
        emission_strength=1.4,
    )
    mat_eye_glow = make_pbr_material(
        "SpiderEyeGlow",
        (1.0, 0.12, 0.08),
        roughness=0.12,
        metallic=0.05,
        emission_color=(1.0, 0.16, 0.06),
        emission_strength=4.0,
    )
    mat_fang = make_pbr_material("SpiderVenomFang", (0.28, 0.85, 0.22), roughness=0.24, metallic=0.1, emission_color=(0.2, 0.9, 0.18), emission_strength=0.9)

    # Coordinate convention in Blender: +Y is forward (Wait: glTF exporter converts +Y forward / +Z up -> Three.js -Z forward / +Y up;
    # Let's build facing -Y in Blender so it faces +Z in Three.js, standing on Z = 0!)
    # Facing -Y: Head at y = -0.24, Abdomen at y = +0.42, Body center at z = 0.44
    body_z = 0.44
    all_parts = []

    # --- 1. BODY (Cephalothorax + Armor Plates + 8 Glowing Eyes) ---
    body_parts = [
        create_ellipsoid_mesh("Cephalothorax", Vector((0.0, -0.14, body_z)), (0.28, 0.30, 0.20), mat_chitin, subdivs=3),
        create_ellipsoid_mesh("CarapaceCrown", Vector((0.0, -0.12, body_z + 0.10)), (0.24, 0.25, 0.13), mat_chitin_armor, subdivs=2),
        create_ellipsoid_mesh("Pedipalp_L", Vector((-0.18, -0.44, body_z - 0.04)), (0.055, 0.12, 0.055), mat_leg_joint, subdivs=2, rot_euler=(0.3, 0.0, -0.35)),
        create_ellipsoid_mesh("Pedipalp_R", Vector((0.18, -0.44, body_z - 0.04)), (0.055, 0.12, 0.055), mat_leg_joint, subdivs=2, rot_euler=(0.3, 0.0, 0.35)),
    ]
    # 8 glowing crimson spider eyes arranged in iconic arachnid brow cluster
    eye_specs = [
        ((-0.075, -0.41, body_z + 0.06), 0.042),
        ((0.075, -0.41, body_z + 0.06), 0.042),
        ((-0.145, -0.38, body_z + 0.085), 0.030),
        ((0.145, -0.38, body_z + 0.085), 0.030),
        ((-0.040, -0.42, body_z + 0.115), 0.022),
        ((0.040, -0.42, body_z + 0.115), 0.022),
        ((-0.195, -0.33, body_z + 0.065), 0.022),
        ((0.195, -0.33, body_z + 0.065), 0.022),
    ]
    for i, (pos, r) in enumerate(eye_specs):
        body_parts.append(create_ellipsoid_mesh(f"Eye_{i}", Vector(pos), (r, r * 0.8, r), mat_eye_glow, subdivs=2))
    join_and_assign_vertex_group(body_parts, "Body", all_parts)

    # --- 2. FANGS (Articulated Chelicerae) ---
    fang_l_parts = [
        create_tapered_limb_mesh("FangBase_L", Vector((-0.08, -0.39, body_z - 0.04)), Vector((-0.10, -0.50, body_z - 0.16)), 0.055, 0.038, mat_chitin_armor, 8),
        create_tapered_limb_mesh("FangTip_L", Vector((-0.10, -0.50, body_z - 0.16)), Vector((-0.05, -0.47, body_z - 0.27)), 0.032, 0.008, mat_fang, 8),
    ]
    join_and_assign_vertex_group(fang_l_parts, "Fang_L", all_parts)

    fang_r_parts = [
        create_tapered_limb_mesh("FangBase_R", Vector((0.08, -0.39, body_z - 0.04)), Vector((0.10, -0.50, body_z - 0.16)), 0.055, 0.038, mat_chitin_armor, 8),
        create_tapered_limb_mesh("FangTip_R", Vector((0.10, -0.50, body_z - 0.16)), Vector((0.05, -0.47, body_z - 0.27)), 0.032, 0.008, mat_fang, 8),
    ]
    join_and_assign_vertex_group(fang_r_parts, "Fang_R", all_parts)

    # --- 3. ABDOMEN (Bulbous armored abdomen with glowing hourglass/runic stripes & spines) ---
    abdomen_parts = [
        create_ellipsoid_mesh("AbdomenMain", Vector((0.0, 0.44, body_z + 0.14)), (0.42, 0.52, 0.38), mat_chitin, subdivs=3, rot_euler=(0.15, 0.0, 0.0)),
        create_ellipsoid_mesh("AbdomenRidge1", Vector((0.0, 0.24, body_z + 0.44)), (0.26, 0.15, 0.10), mat_chitin_armor, subdivs=2),
        create_ellipsoid_mesh("AbdomenRidge2", Vector((0.0, 0.46, body_z + 0.48)), (0.31, 0.17, 0.10), mat_chitin_armor, subdivs=2),
        create_ellipsoid_mesh("AbdomenRidge3", Vector((0.0, 0.68, body_z + 0.40)), (0.24, 0.14, 0.09), mat_chitin_armor, subdivs=2),
        # Stylized glowing crimson dorsal boss markings
        create_ellipsoid_mesh("RuneMark1", Vector((0.0, 0.34, body_z + 0.51)), (0.10, 0.12, 0.04), mat_crimson_rune, subdivs=2),
        create_ellipsoid_mesh("RuneMark2", Vector((0.0, 0.56, body_z + 0.51)), (0.14, 0.10, 0.04), mat_crimson_rune, subdivs=2),
        # Rear spinnerets
        create_tapered_limb_mesh("Spinneret_L", Vector((-0.07, 0.90, body_z + 0.08)), Vector((-0.11, 1.04, body_z + 0.03)), 0.045, 0.015, mat_claw, 6),
        create_tapered_limb_mesh("Spinneret_R", Vector((0.07, 0.90, body_z + 0.08)), Vector((0.11, 1.04, body_z + 0.03)), 0.045, 0.015, mat_claw, 6),
    ]
    join_and_assign_vertex_group(abdomen_parts, "Abdomen", all_parts)

    # --- 4. 8 ARTICULATED SPIDER LEGS (4 Left + 4 Right, 3 segments each!) ---
    # Each leg defined by shoulder (body), knee (high arch), ankle (mid bend), foot (ground Z=0.0)
    leg_definitions = []
    # Pair indices 1 (front) .. 4 (back)
    pair_specs = [
        # (idx, y_root, angle_deg_from_x, knee_reach, knee_z, ankle_reach, ankle_z, foot_reach, thickness)
        (1, -0.26, -42.0, 0.62, 0.88, 0.98, 0.44, 1.18, 0.068),
        (2, -0.15, -14.0, 0.66, 0.92, 1.04, 0.46, 1.24, 0.066),
        (3, -0.04,  15.0, 0.64, 0.90, 1.00, 0.44, 1.20, 0.064),
        (4,  0.07,  44.0, 0.66, 0.92, 1.06, 0.46, 1.28, 0.066),
    ]

    for side_name, side_sign in (("L", -1.0), ("R", 1.0)):
        for idx, y_root, deg, k_r, k_z, a_r, a_z, f_r, thick in pair_specs:
            rad = math.radians(deg)
            dx = side_sign * math.cos(rad)
            dy = math.sin(rad)

            p_root = Vector((side_sign * 0.22, y_root, body_z - 0.02))
            p_knee = Vector((p_root.x + dx * k_r, p_root.y + dy * k_r, k_z))
            p_ankle = Vector((p_root.x + dx * a_r, p_root.y + dy * a_r, a_z))
            p_foot = Vector((p_root.x + dx * f_r, p_root.y + dy * f_r, 0.0))

            b_upper = f"Leg_{side_name}{idx}_Upper"
            b_mid = f"Leg_{side_name}{idx}_Mid"
            b_lower = f"Leg_{side_name}{idx}_Lower"

            # Upper Femur + joint cap
            up_objs = [
                create_tapered_limb_mesh(f"{b_upper}_mesh", p_root, p_knee, thick, thick * 0.82, mat_leg_joint, 8),
                create_ellipsoid_mesh(f"{b_upper}_joint", p_knee, (thick * 0.92, thick * 0.92, thick * 0.92), mat_chitin_armor, subdivs=2),
            ]
            join_and_assign_vertex_group(up_objs, b_upper, all_parts)

            # Mid Tibia + armor spike
            mid_objs = [
                create_tapered_limb_mesh(f"{b_mid}_mesh", p_knee, p_ankle, thick * 0.78, thick * 0.56, mat_chitin, 8),
                create_ellipsoid_mesh(f"{b_mid}_joint", p_ankle, (thick * 0.65, thick * 0.65, thick * 0.65), mat_chitin_armor, subdivs=1),
            ]
            join_and_assign_vertex_group(mid_objs, b_mid, all_parts)

            # Lower Tarsus Claw
            low_objs = [
                create_tapered_limb_mesh(f"{b_lower}_mesh", p_ankle, p_foot, thick * 0.52, 0.014, mat_claw, 8),
            ]
            join_and_assign_vertex_group(low_objs, b_lower, all_parts)

            leg_definitions.append({
                "side": side_name,
                "side_sign": side_sign,
                "idx": idx,
                "p_root": p_root,
                "p_knee": p_knee,
                "p_ankle": p_ankle,
                "p_foot": p_foot,
                "b_upper": b_upper,
                "b_mid": b_mid,
                "b_lower": b_lower,
                # Alternating tetrapod group: Group A (0) vs Group B (1)
                "group": 0 if ((side_name == "L" and idx in (1, 3)) or (side_name == "R" and idx in (2, 4))) else 1,
            })

    # Join all mesh parts into a single clean SpiderMesh object
    bpy.ops.object.select_all(action="DESELECT")
    for obj in all_parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = all_parts[0]
    bpy.ops.object.join()
    spider_mesh = bpy.context.view_layer.objects.active
    spider_mesh.name = "CaveSpiderBoss_Mesh"

    # --- 5. BUILD 27-BONE ARMATURE ---
    arm_data = bpy.data.armatures.new("CaveSpiderBoss_Armature")
    arm_obj = bpy.data.objects.new("CaveSpiderBoss_Armature", arm_data)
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

    b_root = add_bone("Root", Vector((0, 0, 0)), Vector((0, 0, 0.25)))
    b_body = add_bone("Body", Vector((0, -0.05, body_z)), Vector((0, -0.38, body_z)), b_root, False)
    add_bone("Abdomen", Vector((0, 0.08, body_z + 0.05)), Vector((0, 0.85, body_z + 0.22)), b_body, False)
    add_bone("Fang_L", Vector((-0.08, -0.39, body_z - 0.04)), Vector((-0.08, -0.50, body_z - 0.24)), b_body, False)
    add_bone("Fang_R", Vector((0.08, -0.39, body_z - 0.04)), Vector((0.08, -0.50, body_z - 0.24)), b_body, False)

    for leg in leg_definitions:
        bu = add_bone(leg["b_upper"], leg["p_root"], leg["p_knee"], b_body, False)
        bm_b = add_bone(leg["b_mid"], leg["p_knee"], leg["p_ankle"], bu, True)
        add_bone(leg["b_lower"], leg["p_ankle"], leg["p_foot"], bm_b, True)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Bind mesh to armature via Armature modifier (using our exact clean vertex groups!)
    spider_mesh.parent = arm_obj
    mod = spider_mesh.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    # --- 6. AUTHOR 3 LOOPING ANIMATIONS (Walk, Idle, Attack_Lunge) ---
    bpy.context.scene.render.fps = 24
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    def reset_pose():
        for pb in arm_obj.pose.bones:
            pb.location = (0.0, 0.0, 0.0)
            pb.rotation_euler = (0.0, 0.0, 0.0)
            pb.scale = (1.0, 1.0, 1.0)

    def key_all_pose(frame):
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=frame)
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)

    def push_action_to_nla(action_name, start_frame, end_frame):
        action = arm_obj.animation_data.action
        action.name = action_name
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = action_name
        strip = track.strips.new(action_name, start_frame, action)
        strip.action_frame_start = start_frame
        strip.action_frame_end = end_frame
        arm_obj.animation_data.action = None

    arm_obj.animation_data_create()

    # ACTION 1: Walk (32-frame seamless alternating tetrapod 8-leg spider gait)
    walk_action = bpy.data.actions.new(name="Walk")
    arm_obj.animation_data.action = walk_action
    walk_frames = [1, 5, 9, 13, 17, 21, 25, 29, 33]
    for f in walk_frames:
        phase = ((f - 1) / 32.0) * math.tau
        reset_pose()
        # Subtle organic body bob & sway
        p_body = arm_obj.pose.bones["Body"]
        p_body.location = (0.0, 0.0, math.sin(phase * 2.0) * 0.035)
        p_body.rotation_euler = (math.sin(phase * 2.0) * 0.04, math.sin(phase) * 0.05, math.cos(phase) * 0.04)

        p_abd = arm_obj.pose.bones["Abdomen"]
        p_abd.rotation_euler = (math.cos(phase * 2.0) * 0.06, 0.0, math.sin(phase) * 0.08)

        arm_obj.pose.bones["Fang_L"].rotation_euler = (math.sin(phase * 2.0) * 0.12, 0.0, 0.0)
        arm_obj.pose.bones["Fang_R"].rotation_euler = (math.cos(phase * 2.0) * 0.12, 0.0, 0.0)

        for leg in leg_definitions:
            # Group 0 vs Group 1 are 180 degrees out of phase (4 legs step, 4 legs plant!)
            lp = phase + (math.pi if leg["group"] == 1 else 0.0)
            s = leg["side_sign"]
            lift = max(0.0, math.sin(lp))  # Only lifts during swing half-cycle
            sweep = math.cos(lp)           # Sweeps forward/back smoothly

            pb_up = arm_obj.pose.bones[leg["b_upper"]]
            pb_mid = arm_obj.pose.bones[leg["b_mid"]]
            pb_low = arm_obj.pose.bones[leg["b_lower"]]

            # Local bone space: X pitches lift, Z sweeps forward/back
            pb_up.rotation_euler = (lift * 0.34, 0.0, s * sweep * 0.24)
            pb_mid.rotation_euler = (-lift * 0.42, 0.0, 0.0)
            pb_low.rotation_euler = (lift * 0.20, 0.0, 0.0)

        key_all_pose(f)
    push_action_to_nla("Walk", 1, 33)

    # ACTION 2: Idle (48-frame menacing predatory breathing & fang twitch)
    idle_action = bpy.data.actions.new(name="Idle")
    arm_obj.animation_data.action = idle_action
    for f in [1, 13, 25, 37, 49]:
        phase = ((f - 1) / 48.0) * math.tau
        reset_pose()
        p_body = arm_obj.pose.bones["Body"]
        p_body.location = (0.0, 0.0, math.sin(phase) * 0.025)
        p_body.rotation_euler = (math.sin(phase) * 0.03, 0.0, 0.0)

        p_abd = arm_obj.pose.bones["Abdomen"]
        p_abd.rotation_euler = (math.sin(phase - 0.5) * 0.10, 0.0, 0.0)

        arm_obj.pose.bones["Fang_L"].rotation_euler = (0.08 + math.sin(phase * 2.0) * 0.14, 0.0, 0.06)
        arm_obj.pose.bones["Fang_R"].rotation_euler = (0.08 + math.cos(phase * 2.0) * 0.14, 0.0, -0.06)

        for leg in leg_definitions:
            pb_up = arm_obj.pose.bones[leg["b_upper"]]
            pb_mid = arm_obj.pose.bones[leg["b_mid"]]
            pb_up.rotation_euler = (-math.sin(phase) * 0.06, 0.0, 0.0)
            pb_mid.rotation_euler = (math.sin(phase) * 0.08, 0.0, 0.0)
        key_all_pose(f)
    push_action_to_nla("Idle", 1, 49)

    # ACTION 3: Attack_Lunge (36-frame rear-up threat + venomous strike!)
    atk_action = bpy.data.actions.new(name="Attack_Lunge")
    arm_obj.animation_data.action = atk_action
    # Key poses: 1 rest, 12 rear up high, 18 lunge slam forward, 26 recoil, 37 rest
    attack_keyframes = [
        (1,  0.0,  0.0,  0.0, 0.0),
        (12, 0.22, 0.42, 0.85, 0.45),  # Rear up + raise front 4 legs & fangs
        (18, -0.10, -0.28, -0.20, -0.25),  # Slam strike forward!
        (26, 0.04, 0.08, 0.15, 0.08),
        (37, 0.0,  0.0,  0.0, 0.0),
    ]
    for f, bz, bpitch, front_lift, fang_open in attack_keyframes:
        reset_pose()
        p_body = arm_obj.pose.bones["Body"]
        p_body.location = (0.0, -0.18 if f == 18 else (0.10 if f == 12 else 0.0), bz)
        p_body.rotation_euler = (bpitch, 0.0, 0.0)

        arm_obj.pose.bones["Abdomen"].rotation_euler = (-bpitch * 0.6, 0.0, 0.0)
        arm_obj.pose.bones["Fang_L"].rotation_euler = (-fang_open, 0.0, fang_open * 0.5)
        arm_obj.pose.bones["Fang_R"].rotation_euler = (-fang_open, 0.0, -fang_open * 0.5)

        for leg in leg_definitions:
            pb_up = arm_obj.pose.bones[leg["b_upper"]]
            pb_mid = arm_obj.pose.bones[leg["b_mid"]]
            if leg["idx"] in (1, 2):
                pb_up.rotation_euler = (front_lift * (1.0 if leg["idx"] == 1 else 0.65), 0.0, 0.0)
                pb_mid.rotation_euler = (-front_lift * 0.5, 0.0, 0.0)
            else:
                pb_up.rotation_euler = (-bpitch * 0.45, 0.0, 0.0)
                pb_mid.rotation_euler = (bpitch * 0.35, 0.0, 0.0)
        key_all_pose(f)
    push_action_to_nla("Attack_Lunge", 1, 37)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Set default active action to Walk for instant preview when opened in Blender GUI
    if "Walk" in bpy.data.actions:
        arm_obj.animation_data.action = bpy.data.actions["Walk"]
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 33

    # Export GLB
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_animations=True,
        export_nla_strips=True,
        export_apply=False,
        export_yup=True,
    )

    # Save inspectable .blend file in scratch
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    vert_count = len(spider_mesh.data.vertices)
    poly_count = len(spider_mesh.data.polygons)
    bone_count = len(arm_obj.data.bones)
    glb_kb = os.path.getsize(OUT_GLB) / 1024.0
    print(f"SPIDER_BUILD_OK verts={vert_count} polys={poly_count} bones={bone_count} glb_kb={glb_kb:.1f}")
    print(f"GLB={OUT_GLB}")
    print(f"BLEND={OUT_BLEND}")


if __name__ == "__main__":
    build_spider()
