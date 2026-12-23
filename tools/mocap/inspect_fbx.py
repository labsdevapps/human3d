#!/usr/bin/env python3
"""Inspect representative Rokoko FBX files with Blender and report source rigs."""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import traceback
import zipfile
from pathlib import Path, PurePosixPath


def args_after_separator():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--skeleton", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--per-archive", type=int, default=2)
    return ap.parse_args(argv)


def safe_members(zf):
    items = []
    for info in zf.infolist():
        p = PurePosixPath(info.filename.replace("\\", "/"))
        if info.is_dir() or p.is_absolute() or ".." in p.parts:
            continue
        if "__MACOSX" in p.parts or p.name.startswith("._"):
            continue
        if p.suffix.lower() == ".fbx":
            items.append(info)
    return sorted(items, key=lambda x: (x.filename.lower(), -x.file_size))


def clear_scene(bpy):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    for arm in list(bpy.data.armatures):
        if arm.users == 0:
            bpy.data.armatures.remove(arm)


def inspect_one(bpy, archive, member, temp_root):
    clear_scene(bpy)
    safe_name = re.sub(r"[^A-Za-z0-9_.-]+", "_", PurePosixPath(member.filename).name)
    extracted = Path(temp_root) / (Path(archive).stem + "__" + safe_name)
    with zipfile.ZipFile(archive) as zf, zf.open(member) as src, extracted.open("wb") as dst:
        shutil.copyfileobj(src, dst)
    try:
        # Blender 5 file-browser operators require the files collection even
        # when a single filepath is supplied from a background script.
        bpy.ops.import_scene.fbx(
            filepath=str(extracted),
            directory=str(extracted.parent) + os.sep,
            files=[{"name": extracted.name}],
        )
        armatures = []
        for obj in bpy.context.scene.objects:
            if obj.type != "ARMATURE":
                continue
            bones = []
            for bone in obj.data.bones:
                bones.append({
                    "name": bone.name,
                    "parent": bone.parent.name if bone.parent else None,
                    "head": [round(float(v), 6) for v in bone.head_local],
                    "tail": [round(float(v), 6) for v in bone.tail_local],
                })
            armatures.append({"object": obj.name, "bone_count": len(bones), "bones": bones})
        actions = []
        for action in bpy.data.actions:
            actions.append({
                "name": action.name,
                "frame_start": float(action.frame_range[0]),
                "frame_end": float(action.frame_range[1]),
                "frame_count": max(0, int(round(action.frame_range[1] - action.frame_range[0])) + 1),
                "fcurves": len(action.fcurves) if hasattr(action, "fcurves") else None,
            })
        return {
            "archive": Path(archive).name,
            "fbx_path": member.filename,
            "fbx_bytes": member.file_size,
            "armatures": armatures,
            "actions": actions,
            "status": "ok" if armatures else "no_armature",
        }
    except Exception as exc:
        return {
            "archive": Path(archive).name,
            "fbx_path": member.filename,
            "fbx_bytes": member.file_size,
            "status": "import_error",
            "error": f"{type(exc).__name__}: {exc}",
            "traceback": traceback.format_exc(limit=12),
        }
    finally:
        try:
            extracted.unlink(missing_ok=True)
        except Exception:
            pass


def main():
    args = args_after_separator()
    import bpy

    # Blender 5 ships the FBX importer in addons_core and registers it during
    # startup. Re-registering io_scene_fbx raises "already registered".
    if not hasattr(bpy.ops.import_scene, "fbx"):
        raise RuntimeError("Blender FBX importer is unavailable (bpy.ops.import_scene.fbx)")

    importer_properties = sorted(p.identifier for p in bpy.ops.import_scene.fbx.get_rna_type().properties)
    print("FBX importer properties: " + ", ".join(importer_properties))

    skeleton = json.loads(Path(args.skeleton).read_text(encoding="utf-8"))
    target_bones = [b["name"] for b in skeleton.get("bones", [])]
    archives = sorted(Path(args.input).glob("*.zip"), key=lambda p: p.name.lower())
    results = []
    with tempfile.TemporaryDirectory(prefix="human3d-fbx-") as temp_root:
        for archive in archives:
            with zipfile.ZipFile(archive) as zf:
                candidates = safe_members(zf)
                for member in candidates[:max(1, args.per_archive)]:
                    results.append(inspect_one(bpy, str(archive), member, temp_root))

    source_names = sorted({
        bone["name"]
        for item in results
        for arm in item.get("armatures", [])
        for bone in arm["bones"]
    })
    report = {
        "schema": 1,
        "tool": "Blender " + bpy.app.version_string,
        "fbx_importer_properties": importer_properties,
        "target_skeleton": {
            "file": args.skeleton,
            "bone_count": len(target_bones),
            "bones": target_bones,
        },
        "sample_count": len(results),
        "successful_samples": sum(1 for x in results if x["status"] == "ok"),
        "source_bone_name_count": len(source_names),
        "source_bone_names": source_names,
        "samples": results,
    }
    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Inspected {len(results)} FBX samples; {report['successful_samples']} imported with armatures.")
    print(f"Found {len(source_names)} distinct source bone names.")
    for sample in results:
        print(f"{sample['status']}: {sample['archive']} :: {sample['fbx_path']}")
        if sample.get("error"):
            print(f"  ERROR: {sample['error']}")
            print(sample.get("traceback", ""))
        for arm in sample.get("armatures", []):
            print(f"  armature={arm['object']} bones={arm['bone_count']}")
        for action in sample.get("actions", []):
            print(f"  action={action['name']} frames={action['frame_start']}-{action['frame_end']}")
    if report["successful_samples"] == 0:
        errors = [x.get("error", x["status"]) for x in results]
        raise SystemExit("FBX inspection failed: no sampled file imported with an armature. Details: " + " | ".join(errors))


if __name__ == "__main__":
    main()
