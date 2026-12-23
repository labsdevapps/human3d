#!/usr/bin/env python3
"""Name-based source-to-Human3D skeleton mapping helpers."""
from __future__ import annotations
import re

ALIASES = {
    "hips": "root", "root": "root", "reference": None,
    "spine": "spine05", "spine1": "spine04", "spine2": "spine03",
    "spine3": "spine02", "spine4": "spine01",
    "neck": "neck01", "head": "head", "headtop_end": None,
    "leftshoulder": "shoulder01_L", "rightshoulder": "shoulder01_R",
    "leftarm": "upperarm01_L", "rightarm": "upperarm01_R",
    "leftforearm": "lowerarm01_L", "rightforearm": "lowerarm01_R",
    "lefthand": "wrist_L", "righthand": "wrist_R",
    "leftupleg": "upperleg01_L", "rightupleg": "upperleg01_R",
    "leftthigh": "upperleg01_L", "rightthigh": "upperleg01_R",
    "leftleg": "lowerleg01_L", "rightleg": "lowerleg01_R",
    "leftshin": "lowerleg01_L", "rightshin": "lowerleg01_R",
    "leftfoot": "foot_L", "rightfoot": "foot_R",
    "lefttoebase": "toe1-1_L", "righttoebase": "toe1-1_R",
    "lefttoe": "toe1-1_L", "righttoe": "toe1-1_R",
    "leftuplegroll": None, "rightuplegroll": None,
}
FINGER_NAMES = {"thumb": 1, "index": 2, "middle": 3, "ring": 4, "pinky": 5}

def clean_name(name: str) -> str:
    name = str(name).split(":")[-1]
    name = re.sub(r"[^A-Za-z0-9]", "", name)
    return name.lower()

def map_bones(source_names, target_names):
    """Return deterministic mappings; never map two source bones onto one target."""
    targets = {clean_name(n): n for n in target_names}
    used = set()
    mapped, unmapped = [], []
    for source in sorted(set(source_names), key=lambda x: (clean_name(x), x.lower())):
        key = clean_name(source)
        target = targets.get(key)
        if target is None and key in ALIASES:
            alias = ALIASES[key]
            target = next((n for n in target_names if n == alias), None) if alias else None
        if target is None:
            m = re.fullmatch(r"(left|right)(?:hand)?(thumb|index|middle|ring|pinky)([123])", key)
            if m:
                side = "L" if m.group(1) == "left" else "R"
                finger = FINGER_NAMES[m.group(2)]
                target = next((n for n in target_names if n == f"finger{finger}-{m.group(3)}_{side}"), None)
        if target is None:
            finger = re.fullmatch(r"(left|right)finger([1-5])(proximal|medial|distal|metacarpal)", key)
            if finger:
                side = "L" if finger.group(1) == "left" else "R"
                digit = int(finger.group(2))
                part = finger.group(3)
                if part == "metacarpal":
                    target = next((n for n in target_names if n == f"metacarpal{digit - 1}_{side}"), None) if digit > 1 else None
                else:
                    segment = {"proximal": 1, "medial": 2, "distal": 3}[part]
                    target = next((n for n in target_names if n == f"finger{digit}-{segment}_{side}"), None)
        if target is None or target in used:
            unmapped.append(source)
            continue
        used.add(target)
        mapped.append({"source": source, "target": target, "method": "exact" if targets.get(key) == target else "alias"})
    return {"mapped": mapped, "unmapped": unmapped, "mapped_count": len(mapped), "source_count": len(set(source_names))}
