import json
import unittest
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from retarget_map import map_bones

ROOT = Path(__file__).resolve().parents[3]
SKELETON = json.loads((ROOT / "app/src/main/assets/www/data/skeleton.json").read_text())

class RetargetMapTests(unittest.TestCase):
    def test_mixamo_core_aliases(self):
        targets = [b["name"].replace(".", "_") for b in SKELETON["bones"]]
        result = map_bones([
            "mixamorig:Hips", "mixamorig:Spine", "mixamorig:Spine1",
            "mixamorig:Neck", "mixamorig:Head", "mixamorig:LeftArm",
            "mixamorig:RightArm", "mixamorig:LeftForeArm", "mixamorig:RightForeArm",
            "mixamorig:LeftUpLeg", "mixamorig:RightUpLeg",
        ], targets)
        pairs = {x["source"]: x["target"] for x in result["mapped"]}
        self.assertEqual(pairs["mixamorig:Hips"], "root")
        self.assertEqual(pairs["mixamorig:Spine"], "spine05")
        self.assertEqual(pairs["mixamorig:Spine1"], "spine04")
        self.assertEqual(pairs["mixamorig:LeftArm"], "upperarm01_L")
        self.assertEqual(pairs["mixamorig:RightUpLeg"], "upperleg01_R")
        self.assertGreaterEqual(result["mapped_count"], 10)

    def test_humanik_finger_segments(self):
        targets = [b["name"].replace(".", "_") for b in SKELETON["bones"]]
        result = map_bones([
            "LeftFinger1Proximal", "LeftFinger1Medial", "LeftFinger1Distal",
            "LeftFinger2Metacarpal", "LeftFinger2Proximal", "LeftFinger2Medial",
            "LeftFinger2Distal", "RightFinger5Metacarpal", "RightFinger5Distal",
        ], targets)
        pairs = {x["source"]: x["target"] for x in result["mapped"]}
        self.assertEqual(pairs["LeftFinger1Proximal"], "finger1-1_L")
        self.assertEqual(pairs["LeftFinger1Distal"], "finger1-3_L")
        self.assertEqual(pairs["LeftFinger2Metacarpal"], "metacarpal1_L")
        self.assertEqual(pairs["LeftFinger2Distal"], "finger2-3_L")
        self.assertEqual(pairs["RightFinger5Metacarpal"], "metacarpal4_R")

    def test_no_duplicate_target_assignments(self):
        targets = [b["name"].replace(".", "_") for b in SKELETON["bones"]]
        result = map_bones(["Hips", "mixamorig:Hips", "LeftArm"], targets)
        assigned = [x["target"] for x in result["mapped"]]
        self.assertEqual(len(assigned), len(set(assigned)))

    def test_unknown_bones_are_reported(self):
        result = map_bones(["UnrecognizedBone"], ["root"])
        self.assertEqual(result["mapped_count"], 0)
        self.assertEqual(result["unmapped"], ["UnrecognizedBone"])

if __name__ == "__main__":
    unittest.main()
