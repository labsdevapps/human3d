#!/usr/bin/env python3
"""Build a deterministic inventory of Human3D's source MoCap archives."""
from __future__ import annotations
import argparse
import hashlib
import json
import zipfile
from pathlib import PurePosixPath

def inspect_archive(path):
    rows = []
    with zipfile.ZipFile(path) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            name = info.filename.replace("\\", "/")
            p = PurePosixPath(name)
            if p.is_absolute() or ".." in p.parts:
                continue
            if p.name.startswith("._") or "__MACOSX" in p.parts:
                continue
            suffix = p.suffix.lower()
            if suffix not in {".fbx", ".bvh", ".glb", ".gltf"}:
                continue
            rows.append({
                "path": name,
                "format": suffix[1:],
                "bytes": info.file_size,
                "archive": PurePosixPath(path).name,
            })
    return rows

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--output", required=True)
    args = ap.parse_args()
    import os
    os.makedirs(args.output, exist_ok=True)
    archives = sorted(
        os.path.join(args.input, n) for n in os.listdir(args.input)
        if n.lower().endswith(".zip")
    )
    all_assets = []
    archive_info = []
    for archive in archives:
        rows = inspect_archive(archive)
        digest = hashlib.sha256()
        with open(archive, "rb") as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b""):
                digest.update(chunk)
        archive_info.append({
            "name": os.path.basename(archive),
            "bytes": os.path.getsize(archive),
            "sha256": digest.hexdigest(),
            "motion_files": len(rows),
            "formats": {fmt: sum(1 for r in rows if r["format"] == fmt)
                        for fmt in sorted({r["format"] for r in rows})},
        })
        all_assets.extend(rows)
    all_assets.sort(key=lambda x: (x["archive"].lower(), x["path"].lower()))
    result = {
        "schema": 1,
        "source": "Human3D MoCap Source Assets / mocap-source-2026-12-23",
        "archive_count": len(archive_info),
        "motion_file_count": len(all_assets),
        "archives": archive_info,
        "assets": all_assets,
    }
    with open(os.path.join(args.output, "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
        f.write("\n")
    lines = [
        "# Human3D MoCap source inventory", "",
        f"- Source archives: **{len(archive_info)}**",
        f"- Animation files: **{len(all_assets)}**", "",
        "| Archive | Size (MB) | Motion files | SHA-256 |",
        "|---|---:|---:|---|",
    ]
    for item in archive_info:
        lines.append(
            f"| {item['name']} | {item['bytes'] / 1048576:.2f} | "
            f"{item['motion_files']} | `{item['sha256'][:16]}…` |"
        )
    lines += ["", "## Source files", ""]
    for item in all_assets:
        lines.append(f"- `{item['archive']}` — `{item['path']}` ({item['bytes']} bytes)")
    with open(os.path.join(args.output, "inventory.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Inventoried {len(archive_info)} archives and {len(all_assets)} motion files.")

if __name__ == "__main__":
    main()
