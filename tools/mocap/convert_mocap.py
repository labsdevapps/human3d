#!/usr/bin/env python3
"""Convert selected Mixamo FBX motion-capture clips into Human3D quaternion tracks.

Run with Blender 4.5:
  blender --background --python tools/mocap/convert_mocap.py -- --input DIR --skeleton FILE --output FILE
"""
from __future__ import annotations
import argparse, json, math, re, shutil, tempfile, zipfile
from pathlib import Path, PurePosixPath
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from retarget_map import map_bones

FPS_OUT = 24
CATEGORY = {
    "Combat.zip": ("dovus", "Aksiyon"),
    "EVERYDAY-IDLES-MOCAP.zip": ("gunluk", "Günlük"),
    "MARTIAL-ARTS-MOCAP.zip": ("dovus", "Dövüş sanatları"),
    "WALK-RUN-CYCLES-MOCAP.zip": ("temel", "Yürüme ve koşma"),
}
DISPLAY = {
    "BigFrontKick": "Önden güçlü tekme",
    "Boxing": "Boks",
    "FightingIdle": "Dövüş bekleyişi",
    "KnifeFight": "Bıçaklı dövüş",
    "KnockOut_Loser": "Nakavt olma",
    "KnockOut_Winner": "Rakibi nakavt etme",
    "RoundHouseKick": "Dairesel tekme",
    "ShadowBoxing": "Gölge boksu",
    "SwordFight": "Kılıç dövüşü",
    "SwordIdleLight": "Kılıçla hafif bekleyiş",
    "SwordIdleMedium": "Kılıçla hazır bekleyiş",
    "Idle_Arguing": "Tartışma bekleyişi",
    "Idle_Chatting02": "Sohbet bekleyişi 2",
    "Idle_Chatting": "Sohbet bekleyişi",
    "Idle_Conversation_Loop": "Konuşma döngüsü",
    "Idle_LeaningonWall": "Duvara yaslanma",
    "Idle_ListeningtoMusic": "Müzik dinleme",
    "Idle_LookingAround02": "Etrafa bakınma 2",
    "Idle_LookingAround": "Etrafa bakınma",
    "Idle_Pointing": "İşaret etme",
    "Idle_WatchingSomething": "Bir şeyi izleme",
    "BattleTaunts_WithSword": "Kılıçla savaş narası",
    "GetUp_WipeBloodfromMouth": "Yerden kalkma",
    "MartialArtsKata": "Dövüş sanatı kata",
    "Samurai_DrawSword": "Samuray kılıç çekişi",
    "thaichitake-12": "Muay Thai tekmesi",
    "01walkforward_walkspline": "İleri yürüme döngüsü",
    "02-walkforward": "İleri yürüme",
    "03-walkspline": "Yürüme döngüsü",
    "04-running-out-of-frame": "Koşarak kadrajdan çıkma",
    "05-running-treadmill": "Koşu bandında koşma",
    "06-runninginjured-treadmill": "Koşu bandında sakatlanmış koşu",
    "07-runninginjured": "Sakatlanmış koşu",
    "08-loop_happywalk": "Neşeli yürüme",
    "09-slowwalkforward": "Yavaş ileri yürüme",
    "10-walkcycle_01": "Yürüme döngüsü",
    "11-walkcycle_cool": "Rahat yürüme döngüsü",
    "12-walkcycle_pacing": "Tempolu yürüme",
    "13-walkingintowind01": "Rüzgâra karşı yürüme 1",
    "14-walkingintowind02": "Rüzgâra karşı yürüme 2",
    "15-walkingintowind03": "Rüzgâra karşı yürüme 3",
    "16-walkingintowind04": "Rüzgâra karşı yürüme 4",
}

def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--skeleton", required=True)
    ap.add_argument("--output", required=True)
    return ap.parse_args(argv)

def members(zf):
    out = []
    for info in zf.infolist():
        p = PurePosixPath(info.filename.replace("\\", "/"))
        if info.is_dir() or p.is_absolute() or ".." in p.parts: continue
        if "__MACOSX" in p.parts or p.name.startswith("._"): continue
        if p.suffix.lower() == ".fbx": out.append(info)
    return sorted(out, key=lambda x: x.filename.lower())

def clear_scene(bpy):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for action in list(bpy.data.actions): bpy.data.actions.remove(action)
    try: bpy.data.orphans_purge(do_recursive=True)
    except TypeError: bpy.data.orphans_purge()

def take_name(action):
    parts = action.name.split("|")
    return parts[-2] if len(parts) >= 3 else action.name

def safe_id(s):
    s = re.sub(r"[^a-zA-Z0-9]+", "_", s).strip("_").lower()
    return s[:64] or "motion"

def nice_name(path):
    stem = Path(path).stem
    for key, val in DISPLAY.items():
        if stem.lower().startswith(key.lower()): return val
    stem = re.sub(r"[_-]+", " ", stem)
    return stem.replace("mixamo", "").strip().title()

def object_action_slot(action):
    slots = list(getattr(action, "slots", []))
    for slot in slots:
        if str(getattr(slot, "target_id_type", "")) in ("OBJECT", "OB"):
            return slot
    if not slots and str(getattr(action, "id_root", "OBJECT")) == "OBJECT":
        return None
    return False

def install_nla(arm, actions, start, slots_by_action):
    arm.animation_data_clear()
    ad = arm.animation_data_create()
    ad.use_nla = True
    for action in actions:
        track = ad.nla_tracks.new()
        track.name = action.name[:60]
        strip = track.strips.new(action.name[:60], int(math.floor(start)), action)
        slot = slots_by_action.get(action.name)
        if slot is not None and hasattr(strip, "action_slot"):
            strip.action_slot = slot
        strip.blend_type = "REPLACE"
        strip.extrapolation = "NOTHING"
        track.mute = False

def q_values(q):
    q = q.normalized()
    return [int(round(max(-1.0, min(1.0, float(v))) * 32767)) for v in (q.x, q.y, q.z, q.w)]

def convert_one(bpy, archive, member, temp_dir, target_skel):
    clear_scene(bpy)
    extracted = Path(temp_dir) / (safe_id(Path(archive).stem + "_" + Path(member.filename).name) + ".fbx")
    with zipfile.ZipFile(archive) as zf, zf.open(member) as src, extracted.open("wb") as dst:
        shutil.copyfileobj(src, dst)
    try:
        bpy.ops.import_scene.fbx(filepath=str(extracted))
        armatures = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
        if not armatures: return []
        arm = max(armatures, key=lambda o: len(o.data.bones))
        src_names = [b.name for b in arm.data.bones]
        mapping = map_bones(src_names, [b["name"].replace(".", "_") for b in target_skel])
        if mapping["mapped_count"] < 40 or mapping["mapped_count"] / max(1, len(src_names)) < 0.85:
            return []
        source_to_target = {x["source"]: x["target"] for x in mapping["mapped"]}
        target_defs = {b["name"].replace(".", "_"): b for b in target_skel}
        ordered_targets = [b["name"].replace(".", "_") for b in target_skel]
        by_take, slots_by_action = {}, {}
        skipped_actions = 0
        for action in bpy.data.actions:
            slot = object_action_slot(action)
            if slot is False:
                skipped_actions += 1
                continue
            by_take.setdefault(take_name(action), []).append(action)
            if slot is not None:
                slots_by_action[action.name] = slot
        print(f"  {member.filename}: {sum(len(v) for v in by_take.values())} object actions; {skipped_actions} non-object actions skipped", flush=True)
        outputs = []
        scene = bpy.context.scene
        scene.render.fps = 30
        scene.render.fps_base = 1.0
        # Blender FBX coordinates are Z-up; Human3D/Three.js are Y-up.
        from mathutils import Matrix, Quaternion
        basis = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
        basis_inv = basis.inverted()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        for take, actions in sorted(by_take.items()):
            start = min(float(a.frame_range[0]) for a in actions)
            end = max(float(a.frame_range[1]) for a in actions)
            if end <= start: continue
            install_nla(arm, actions, start, slots_by_action)
            scene.frame_set(int(math.floor(start)))
            bpy.context.view_layer.update()
            arm_eval = arm.evaluated_get(depsgraph)
            rest_world = {}
            for name in source_to_target:
                bone = arm.data.bones.get(name)
                if bone:
                    rest_world[name] = (arm.matrix_world @ bone.matrix_local).to_3x3()
            if not rest_world: continue
            # Normalize root translation to source character height.
            heads = [(arm.matrix_world @ b.head_local) for b in arm.data.bones]
            height = max((p.z for p in heads), default=1) - min((p.z for p in heads), default=0)
            height = max(float(height), 1e-5)
            source_fps = float(scene.render.fps) / float(scene.render.fps_base)
            count = max(2, int(math.floor((end - start) / source_fps * FPS_OUT)) + 1)
            tracks = {}
            previous = {}
            root_pos = []
            for target in ordered_targets:
                tracks[target] = []
            for frame_i in range(count):
                frame_value = start + frame_i * source_fps / FPS_OUT
                whole = int(math.floor(frame_value))
                scene.frame_set(whole, subframe=frame_value - whole)
                bpy.context.view_layer.update()
                arm_eval = arm.evaluated_get(depsgraph)
                pose_bones = arm_eval.pose.bones
                world_delta = {}
                root_delta = (0.0, 0.0, 0.0)
                for source, target in source_to_target.items():
                    pb = pose_bones.get(source)
                    rest = rest_world.get(source)
                    if pb is None or rest is None: continue
                    pose_world = (arm_eval.matrix_world @ pb.matrix)
                    rest_bone = arm.data.bones.get(source)
                    rest_mat = arm.matrix_world @ rest_bone.matrix_local
                    delta = pose_world.to_3x3() @ rest_mat.to_3x3().inverted()
                    delta3 = basis @ delta @ basis_inv
                    q = delta3.to_quaternion().normalized()
                    if source == next((s for s, t in source_to_target.items() if t == "root"), None):
                        dloc = pose_world.translation - rest_mat.translation
                        v = basis @ dloc
                        root_delta = (float(v.x / height), float(v.y / height), float(v.z / height))
                    world_delta[target] = q
                current_world = {}
                for target in ordered_targets:
                    if target not in world_delta: continue
                    parent_i = target_defs[target]["parent"]
                    parent_name = ordered_targets[parent_i] if parent_i >= 0 else None
                    while parent_name and parent_name not in current_world:
                        parent_parent = target_defs[parent_name]["parent"]
                        parent_name = ordered_targets[parent_parent] if parent_parent >= 0 else None
                    parent_q = current_world.get(parent_name, Quaternion())
                    q_local = parent_q.inverted() @ world_delta[target]
                    vals = q_values(q_local)
                    if target in previous and sum(a*b for a,b in zip(previous[target], vals)) < 0:
                        vals = [-v for v in vals]
                    previous[target] = vals
                    tracks[target].append(vals)
                    current_world[target] = world_delta[target]
                root_pos.append([round(v, 6) for v in root_delta])
            # Keep only bones with a complete sample series.
            packed = {name: {"q": values} for name, values in tracks.items() if len(values) == count}
            if "root" in packed:
                packed["root"]["p"] = root_pos
            if len(packed) < 15: continue
            base = Path(member.filename).stem
            cat, _ = CATEGORY[Path(archive).name]
            outputs.append({
                "id": "mocap_" + safe_id(base + "_" + take),
                "name": nice_name(member.filename),
                "category": cat,
                "source": Path(archive).name + " / " + member.filename,
                "fps": FPS_OUT,
                "duration": round((count - 1) / FPS_OUT, 4),
                "frame_count": count,
                "mapped_bones": len(packed),
                "tracks": packed,
            })
        return outputs
    finally:
        extracted.unlink(missing_ok=True)

def main():
    args = parse_args()
    import bpy
    skeleton = json.loads(Path(args.skeleton).read_text(encoding="utf-8"))
    target_skel = skeleton.get("bones", [])
    archives = [p for p in Path(args.input).glob("*.zip") if p.name in CATEGORY]
    motions = []
    with tempfile.TemporaryDirectory(prefix="human3d-mocap-convert-") as temp_dir:
        for archive in sorted(archives, key=lambda p: p.name.lower()):
            with zipfile.ZipFile(archive) as zf:
                candidates = members(zf)
                print(f"Converting {archive.name}: {len(candidates)} FBX candidates", flush=True)
                for index, member in enumerate(candidates, 1):
                    converted = convert_one(bpy, str(archive), member, temp_dir, target_skel)
                    motions.extend(converted)
                    if index % 5 == 0:
                        print(f"  {index}/{len(candidates)} checked; {len(motions)} clips ready", flush=True)
    unique = {}
    for motion in motions: unique[motion["id"]] = motion
    motions = sorted(unique.values(), key=lambda m: (m["category"], m["name"].lower()))
    if len(motions) < 25:
        raise SystemExit(f"Only {len(motions)} usable motions were converted; need at least 25")
    out = Path(args.output); out.parent.mkdir(parents=True, exist_ok=True)
    payload = {"schema": 1, "tool": "Blender " + bpy.app.version_string,
               "fps": FPS_OUT, "quaternion_encoding": "snorm16",
               "motion_count": len(motions), "motions": motions}
    out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("MoCap conversion passed: " + json.dumps({
        "motion_count": len(motions),
        "categories": {k: sum(1 for m in motions if m["category"] == k) for k in sorted({m["category"] for m in motions})},
        "total_bytes": out.stat().st_size,
        "minimum_mapped_bones": min(m["mapped_bones"] for m in motions)
    }, ensure_ascii=False), flush=True)

if __name__ == "__main__":
    main()
