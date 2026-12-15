"""
Misty Realms — Blender 5.0 Smart Spatial Multi-Part Batch GLB Auto-Splitter & Optimizer
- Clusters UV-split loose mesh islands spatially so every physical object stays 100% intact
- Optional --align-x snaps elongated horizontal parts (beams, walls, railings, roof edges)
  straight along the X axis using 2D PCA so 3/4-view tilt is eliminated automatically!
- Grounds every piece pivot to bottom-center (X=0, Y=0, minZ=0)
- Resizes & JPEG-compresses embedded 4K PNG textures down to crisp web-ready 1024px/2048px JPEG (~400-800 KB/GLB)
"""

import argparse
import math
import os
import sys
import bpy
from mathutils import Matrix


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True, help="Batch .glb path downloaded from Meshy")
    p.add_argument("--outdir", required=True, help="Output directory for individual .glb files")
    p.add_argument("--names", default="", help="Comma-separated output filenames sorted left-to-right (use SKIP to omit a cluster)")
    p.add_argument("--sort-mode", default="x", choices=["x", "grid2x2"], help="Cluster sort order: 'x' (left-to-right) or 'grid2x2' (top-left, top-right, bottom-left, bottom-right)")
    p.add_argument("--align-x", default="", help="Comma-separated names (or ALL) to auto-align longest horizontal axis onto X")
    p.add_argument("--cluster-gap", type=float, default=0.02, help="Max bounding-box gap (meters) to merge fragments into one object")
    p.add_argument("--solo-name", default="", help="If set, keep the entire imported mesh as ONE single object (skip loose splitting) and export under this name")
    p.add_argument("--max-tris", type=int, default=0, help="If >0 and mesh exceeds this face count, apply UV-preserving Decimate Collapse down to this target")
    p.add_argument("--max-tex", type=int, default=4096, help="Max texture dimension (px) — 4096 preserves full crisp 4K PBR quality!")
    p.add_argument("--img-format", default="WEBP", choices=["AUTO", "JPEG", "WEBP"], help="WEBP gives crisp lossless-like 4K PBR at 10x smaller size; AUTO keeps PNG")
    p.add_argument("--jpg-quality", type=int, default=95, help="Image quality for WEBP/JPEG (90-98)")
    return p.parse_args(argv)


def world_bbox(obj):
    coords = [obj.matrix_world @ v.co for v in obj.data.vertices]
    xs = [c.x for c in coords]
    ys = [c.y for c in coords]
    zs = [c.z for c in coords]
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))


def boxes_close(b1, b2, gap):
    return not (
        b1[1] + gap < b2[0] or b2[1] + gap < b1[0] or
        b1[3] + gap < b2[2] or b2[3] + gap < b1[2] or
        b1[5] + gap < b2[4] or b2[5] + gap < b1[4]
    )


def merge_boxes(b1, b2):
    return (
        min(b1[0], b2[0]), max(b1[1], b2[1]),
        min(b1[2], b2[2]), max(b1[3], b2[3]),
        min(b1[4], b2[4]), max(b1[5], b2[5]),
    )


def align_longest_xy_to_x(obj):
    """Rotate mesh around Z so its principal horizontal (XY) axis lies cleanly along +X."""
    verts = [v.co for v in obj.data.vertices]
    n = len(verts)
    if n < 3:
        return 0.0
    mx = sum(v.x for v in verts) / n
    my = sum(v.y for v in verts) / n
    sxx = sum((v.x - mx) ** 2 for v in verts)
    syy = sum((v.y - my) ** 2 for v in verts)
    sxy = sum((v.x - mx) * (v.y - my) for v in verts)
    angle = 0.5 * math.atan2(2.0 * sxy, sxx - syy)
    # Rotate by -angle around Z to align principal axis with X
    rot = Matrix.Rotation(-angle, 3, "Z")
    for v in obj.data.vertices:
        v.co = rot @ v.co
    obj.data.update()
    return math.degrees(-angle)


def optimize_images(max_tex: int):
    """Preserve all PBR maps (BaseColor, Normal, ORM) with zero corruption; only scale if > max_tex."""
    for img in bpy.data.images:
        if not img.has_data or img.size[0] == 0 or img.size[1] == 0:
            continue
        w, h = img.size[0], img.size[1]
        if max_tex > 0 and max(w, h) > max_tex:
            scale = max_tex / float(max(w, h))
            nw = max(64, int(round(w * scale)))
            nh = max(64, int(round(h * scale)))
            img.scale(nw, nh)
            img.pack()


def split_batch_glb(args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=args.input)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("No meshes found in input GLB.")

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    if args.solo_name:
        joined = bpy.context.view_layer.objects.active
        physical_objects = [(joined, world_bbox(joined))]
    else:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.separate(type="LOOSE")
        bpy.ops.object.mode_set(mode="OBJECT")

        islands = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.vertices) > 0]
        island_boxes = [world_bbox(o) for o in islands]

        n = len(islands)
        visited = [False] * n
        clusters = []
        for i in range(n):
            if visited[i]:
                continue
            queue = [i]
            visited[i] = True
            members = []
            cbox = island_boxes[i]
            while queue:
                cur = queue.pop()
                members.append(islands[cur])
                cbox = merge_boxes(cbox, island_boxes[cur])
                for j in range(n):
                    if not visited[j] and boxes_close(island_boxes[cur], island_boxes[j], args.cluster_gap):
                        visited[j] = True
                        queue.append(j)
            clusters.append((members, cbox))

        physical_objects = []
        for members, _ in clusters:
            bpy.ops.object.select_all(action="DESELECT")
            for m in members:
                m.select_set(True)
            bpy.context.view_layer.objects.active = members[0]
            if len(members) > 1:
                bpy.ops.object.join()
            obj = bpy.context.view_layer.objects.active
            if len(obj.data.vertices) >= 24:
                physical_objects.append((obj, world_bbox(obj)))

        if args.sort_mode == "grid2x2" and len(physical_objects) >= 2:
            # Sort top row (higher Z in Blender) first, then left-to-right (lower X)
            zs = [(bb[4] + bb[5]) * 0.5 for _, bb in physical_objects]
            mid_z = (min(zs) + max(zs)) * 0.5
            physical_objects.sort(
                key=lambda pair: (0 if (pair[1][4] + pair[1][5]) * 0.5 >= mid_z else 1, (pair[1][0] + pair[1][1]) * 0.5)
            )
        else:
            physical_objects.sort(key=lambda pair: (pair[1][0] + pair[1][1]) * 0.5)

    optimize_images(args.max_tex)

    custom_names = [args.solo_name] if args.solo_name else [n.strip() for n in args.names.split(",") if n.strip()]
    align_set = {n.strip() for n in args.align_x.split(",") if n.strip()}
    os.makedirs(args.outdir, exist_ok=True)

    print(f"CLUSTERS_FOUND={len(physical_objects)}")
    for idx, (obj, bb) in enumerate(physical_objects):
        name = custom_names[idx] if idx < len(custom_names) else f"part_{idx+1:02d}"
        if name.upper() == "SKIP":
            print(f"SKIPPED cluster {idx+1}: verts={len(obj.data.vertices)}")
            continue

        # First center to origin before optional PCA alignment
        cx = (bb[0] + bb[1]) * 0.5
        cy = (bb[2] + bb[3]) * 0.5
        min_z = bb[4]
        for v in obj.data.vertices:
            v.co.x -= cx
            v.co.y -= cy
            v.co.z -= min_z
        obj.data.update()

        rot_deg = 0.0
        if "ALL" in align_set or name in align_set:
            rot_deg = align_longest_xy_to_x(obj)
            # Re-center cleanly after rotation
            bb2 = world_bbox(obj)
            cx2 = (bb2[0] + bb2[1]) * 0.5
            cy2 = (bb2[2] + bb2[3]) * 0.5
            min_z2 = bb2[4]
            for v in obj.data.vertices:
                v.co.x -= cx2
                v.co.y -= cy2
                v.co.z -= min_z2
            obj.data.update()

        bb_final = world_bbox(obj)
        w = bb_final[1] - bb_final[0]
        d = bb_final[3] - bb_final[2]
        h = bb_final[5] - bb_final[4]

        # Optional UV-preserving Decimate for ultra-high-poly (>1M) sculpts -> crisp game-ready hero budget
        if args.max_tris > 0 and len(obj.data.polygons) > args.max_tris:
            orig_polys = len(obj.data.polygons)
            ratio = max(0.01, min(1.0, float(args.max_tris) / float(orig_polys)))
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            mod = obj.modifiers.new(name="GameReadyDecimate", type="DECIMATE")
            mod.decimate_type = "COLLAPSE"
            mod.ratio = ratio
            mod.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=mod.name)
            print(f"DECIMATED {name}: {orig_polys} -> {len(obj.data.polygons)} polys (ratio={ratio:.4f})")

        # Support subdirectories inside outdir (e.g. inserts/door_rect_wooden)
        out_path = os.path.join(args.outdir, f"{name}.glb")
        os.makedirs(os.path.dirname(out_path), exist_ok=True)

        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_image_format=args.img_format,
            export_image_quality=args.jpg_quality,
            export_draco_mesh_compression_enable=False,
        )
        kb = os.path.getsize(out_path) / 1024.0
        print(
            f"EXPORTED: {name}.glb | verts={len(obj.data.vertices)} polys={len(obj.data.polygons)} "
            f"size=({w:.2f}x{d:.2f}x{h:.2f}m) rotZ={rot_deg:.1f}deg | {kb:.1f} KB"
        )


if __name__ == "__main__":
    split_batch_glb(parse_args())
