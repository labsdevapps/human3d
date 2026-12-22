#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
ADDED="$TMP/added-folders.txt"
: > "$ADDED"
cleanup() {
  if [ -s "$ADDED" ]; then
    while IFS= read -r name; do rm -rf "$ROOT/tools/clothes/$name"; done < "$ADDED"
  fi
  rm -rf "$TMP"
}
trap cleanup EXIT
mkdir -p "$TMP/packs" "$TMP/unpacked" "$TMP/generated"

echo "Cloning the exact MakeHuman base data required by the converter..."
git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git "$TMP/mh"
git -C "$TMP/mh" sparse-checkout set makehuman/data/3dobjs makehuman/data/rigs makehuman/data/targets

while IFS='|' read -r pack zipname; do
  [ -n "$pack" ] || continue
  url="https://files.makehumancommunity.org/asset_packs/$pack/$zipname"
  archive="$TMP/packs/$zipname"
  echo "Downloading $pack..."
  if ! curl --fail --location --retry 3 --retry-delay 2 "$url" -o "$archive"; then
    mirror="https://files2.makehumancommunity.org/asset_packs/$pack/$zipname"
    curl --fail --location --retry 3 --retry-delay 2 "$mirror" -o "$archive"
  fi
  mkdir -p "$TMP/unpacked/$pack"
  unzip -q "$archive" -d "$TMP/unpacked/$pack"
done < "$ROOT/tools/clothing-packs.tsv"

echo "Staging clothing assets..."
while IFS= read -r mhclo; do
  folder="$(dirname "$mhclo")"
  name="$(basename "$folder")"
  [ -f "$folder/$name.mhclo" ] || continue
  [ -f "$folder/$name.obj" ] || [ -n "$(find "$folder" -maxdepth 1 -type f -name '*.obj' -print -quit)" ] || continue
  [ -d "$ROOT/tools/clothes/$name" ] && continue
  cp -a "$folder" "$ROOT/tools/clothes/$name"
  if [ ! -f "$ROOT/tools/clothes/$name/$name.mhclo" ]; then
    cp "$mhclo" "$ROOT/tools/clothes/$name/$name.mhclo"
  fi
  echo "$name" >> "$ADDED"
done < <(find "$TMP/unpacked" -type f -name '*.mhclo' | sort -u)

count="$(wc -l < "$ADDED" | tr -d ' ')"
if [ "$count" -lt 20 ]; then
  echo "Expected at least 20 new garments, found $count. Refusing to replace the wardrobe."
  exit 1
fi

python -m pip install --disable-pip-version-check numpy pillow
python "$ROOT/tools/convert_makehuman.py" "$TMP/mh/makehuman/data" "$TMP/generated"

CURRENT="$ROOT/app/src/main/assets/www/data/body_mesh.bin"
GENERATED="$TMP/generated/body_mesh.bin"
if ! cmp -s "$CURRENT" "$GENERATED"; then
  echo "ERROR: MakeHuman base mesh differs from the app's current base mesh."
  echo "No generated clothing data will be installed; pin the matching MakeHuman revision first."
  exit 2
fi

python - "$TMP/generated/clothes.bin" <<'PY'
import json, struct, sys
p=sys.argv[1]
with open(p,'rb') as f:
    n=struct.unpack('<I',f.read(4))[0]
    h=json.loads(f.read(n))
v=h['variants']
print('Converted clothing variants:',len(v))
print('Wearable slots:',{k:sum(1 for x in v if x['kind']==k) for k in ('suit','pants','shoes','hat')})
if sum(1 for x in v if x['kind'] in ('suit','pants','shoes')) < 55:
    raise SystemExit('Wardrobe conversion produced too few wearable items.')
PY
cp "$TMP/generated/clothes.bin" "$ROOT/app/src/main/assets/www/data/clothes.bin"
echo "Expanded clothes.bin installed."
