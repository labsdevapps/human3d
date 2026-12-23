#!/usr/bin/env python3
"""Inspect every source FBX and summarize rigs, animation takes and retarget coverage."""
from __future__ import annotations
import argparse, json, re, shutil, sys, tempfile, traceback, zipfile
from pathlib import Path, PurePosixPath
sys.path.insert(0, str(Path(__file__).resolve().parent))
from retarget_map import map_bones

def args_after_separator():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--skeleton", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--per-archive", type=int, default=2)
    ap.add_argument("--all", action="store_true", help="inspect every FBX member in every archive")
    return ap.parse_args(argv)

def safe_members(zf):
    items = []
    for info in zf.infolist():
        p = PurePosixPath(info.filename.replace("\\", "/"))
        if info.is_dir() or p.is_absolute() or ".." in p.parts: continue
        if "__MACOSX" in p.parts or p.name.startswith("._"): continue
        if p.suffix.lower() == ".fbx": items.append(info)
    return sorted(items, key=lambda x: x.filename.lower())

def clear_scene(bpy):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for action in list(bpy.data.actions): bpy.data.actions.remove(action)
    for arm in list(bpy.data.armatures):
        if arm.users == 0: bpy.data.armatures.remove(arm)
    # Prevent hundreds of imported FBX meshes/materials accumulating in Blender RAM.
    try:
        bpy.data.orphans_purge(do_recursive=True)
    except TypeError:
        bpy.data.orphans_purge()

def action_takes(actions):
    """FBX importer may split one take into per-bone Actions; regroup by take suffix."""
    groups = {}
    for action in actions:
        name = action.name
        parts = name.split("|")
        take = parts[-2] if len(parts) >= 3 else name
        row = groups.setdefault(take, {"name": take, "action_count": 0, "fcurves": 0,
                                       "frame_start": float(action.frame_range[0]),
                                       "frame_end": float(action.frame_range[1])})
        row["action_count"] += 1
        row["fcurves"] += len(getattr(action, "fcurves", []))
        row["frame_start"] = min(row["frame_start"], float(action.frame_range[0]))
        row["frame_end"] = max(row["frame_end"], float(action.frame_range[1]))
    for row in groups.values():
        row["frame_count"] = max(0, int(round(row["frame_end"] - row["frame_start"])) + 1)
    return sorted(groups.values(), key=lambda x: x["name"].lower())

def inspect_one(bpy, archive, member, temp_root, target_names):
    clear_scene(bpy)
    safe_name = re.sub(r"[^A-Za-z0-9_.-]+", "_", PurePosixPath(member.filename).name)
    extracted = Path(temp_root) / (Path(archive).stem + "__" + safe_name)
    with zipfile.ZipFile(archive) as zf, zf.open(member) as src, extracted.open("wb") as dst:
        shutil.copyfileobj(src, dst)
    try:
        bpy.ops.import_scene.fbx(filepath=str(extracted))
        armatures, source_names = [], []
        for obj in bpy.context.scene.objects:
            if obj.type != "ARMATURE": continue
            names = [bone.name for bone in obj.data.bones]
            source_names.extend(names)
            armatures.append({"object": obj.name, "bone_count": len(names)})
        takes = action_takes(list(bpy.data.actions))
        mapping = map_bones(source_names, target_names) if source_names else {"mapped": [], "unmapped": [], "mapped_count": 0, "source_count": 0}
        status = "ok" if armatures else ("facial_only" if takes else "no_armature")
        return {"archive": Path(archive).name, "fbx_path": member.filename,
                "fbx_bytes": member.file_size, "status": status,
                "armatures": armatures, "source_bone_count": len(set(source_names)),
                "mapped_bone_count": mapping["mapped_count"],
                "bone_mapping": mapping["mapped"],
                "unmapped_bones": mapping["unmapped"],
                "mapping_coverage": round(mapping["mapped_count"] / max(1, len(set(source_names))), 4),
                "takes": takes, "take_count": len(takes)}
    except Exception as exc:
        return {"archive": Path(archive).name, "fbx_path": member.filename,
                "fbx_bytes": member.file_size, "status": "import_error",
                "error": f"{type(exc).__name__}: {exc}", "traceback": traceback.format_exc(limit=8)}
    finally:
        extracted.unlink(missing_ok=True)

def main():
    args = args_after_separator()
    import bpy
    if not hasattr(bpy.ops.import_scene, "fbx"):
        raise RuntimeError("Blender FBX importer is unavailable")
    skeleton = json.loads(Path(args.skeleton).read_text(encoding="utf-8"))
    target_names = [b["name"].replace(".", "_") for b in skeleton.get("bones", [])]
    archives = sorted(Path(args.input).glob("*.zip"), key=lambda p: p.name.lower())
    results = []
    with tempfile.TemporaryDirectory(prefix="human3d-fbx-") as temp_root:
        for archive in archives:
            with zipfile.ZipFile(archive) as zf:
                candidates = safe_members(zf)
                selected = candidates if args.all else candidates[:max(1, args.per_archive)]
                print(f"Scanning {archive.name}: {len(selected)}/{len(candidates)} FBX", flush=True)
                for index, member in enumerate(selected, 1):
                    results.append(inspect_one(bpy, str(archive), member, temp_root, target_names))
                    if index % 25 == 0: print(f"  {index}/{len(selected)} complete", flush=True)
    counts = {}
    for item in results: counts[item["status"]] = counts.get(item["status"], 0) + 1
    rigged = [x for x in results if x["status"] == "ok"]
    mappings = [x["mapping_coverage"] for x in rigged]
    report = {
        "schema": 2, "tool": "Blender " + bpy.app.version_string,
        "source_archive_count": len(archives), "sample_count": len(results),
        "status_counts": counts, "rigged_count": len(rigged),
        "facial_only_count": counts.get("facial_only", 0),
        "no_armature_count": counts.get("no_armature", 0),
        "import_error_count": counts.get("import_error", 0),
        "target_skeleton": {"file": args.skeleton, "bone_count": len(target_names), "bones": target_names},
        "average_mapping_coverage": round(sum(mappings) / max(1, len(mappings)), 4),
        "samples": results,
    }
    out = Path(args.output); out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Inspection summary: " + json.dumps({k: report[k] for k in
          ["source_archive_count","sample_count","status_counts","rigged_count","facial_only_count","no_armature_count","import_error_count","average_mapping_coverage"]}), flush=True)
    if not results: raise SystemExit("No FBX files were inspected")
    if not rigged: raise SystemExit("No FBX imported with a usable armature")
    if counts.get("import_error", 0) > max(5, int(len(results) * 0.02)):
        raise SystemExit("Too many FBX import errors; inspect report")

if __name__ == "__main__": main()
