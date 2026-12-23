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

echo "Removing legacy procedural accessory meshes..."
find "$ROOT/tools/clothes" -mindepth 1 -maxdepth 1 -type d -name 'acc_*' -print -exec rm -rf {} +

echo "Cloning the exact MakeHuman base data required by the converter..."
timeout 600 git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git "$TMP/mh"
git -C "$TMP/mh" sparse-checkout set makehuman/data/3dobjs makehuman/data/rigs makehuman/data/targets

while IFS='|' read -r pack zipname; do
  [ -n "$pack" ] || continue
  url="https://files.makehumancommunity.org/asset_packs/$pack/$zipname"
  archive="$TMP/packs/$zipname"
  echo "Downloading $pack..."
  if ! curl --fail --location --connect-timeout 30 --max-time 600 --retry 3 --retry-delay 2 "$url" -o "$archive"; then
    mirror="https://files2.makehumancommunity.org/asset_packs/$pack/$zipname"
    curl --fail --location --connect-timeout 30 --max-time 300 --retry 3 --retry-delay 2 "$mirror" -o "$archive"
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
timeout 900 python "$ROOT/tools/convert_makehuman.py" "$TMP/mh/makehuman/data" "$TMP/generated"

CURRENT="$ROOT/app/src/main/assets/www/data/body_mesh.bin"
GENERATED="$TMP/generated/body_mesh.bin"
python - "$CURRENT" "$GENERATED" <<'PY'
import json, struct, sys
def read(path):
    data=open(path,'rb').read()
    size=struct.unpack('<I',data[:4])[0]
    header=json.loads(data[4:4+size])
    start=4+size+header['offsets']['basePos']
    return header, data[start:]
old, old_pos=read(sys.argv[1])
new, new_pos=read(sys.argv[2])
if old['nBody'] != new['nBody']:
    raise SystemExit('Base vertex count changed; refusing to replace model data.')
size=old['nBody']*3*4
if old_pos[:size] != new_pos[:size]:
    raise SystemExit('Base vertex positions changed; refusing to replace model data.')
print('Base mesh verified:',old['nBody'],'unchanged body vertices.')
PY

python - "$TMP/generated/clothes.bin" <<'PY'
import json, struct, sys
p=sys.argv[1]
with open(p,'rb') as f:
    n=struct.unpack('<I',f.read(4))[0]
    h=json.loads(f.read(n))
v=h.get('variants') or []
if not isinstance(v, list):
    raise SystemExit('Invalid clothes.bin: variants must be a list.')
valid=[x for x in v if isinstance(x, dict)]
invalid=len(v)-len(valid)
if invalid:
    print('WARNING: skipped malformed variant records:', invalid)
def kind_of(item):
    value=item.get('kind')
    return value if isinstance(value, str) else ''
print('Converted clothing variants:',len(valid))
print('Wearable slots:',{k:sum(1 for x in valid if kind_of(x)==k) for k in ('suit','pants','shoes','hat')})
accessories=[x for x in valid if kind_of(x).startswith('acc_')]
unknown=sum(1 for x in valid if not kind_of(x))
print('Variants with missing/unknown kind:',unknown)
print('Real accessory variants:',len(accessories),{k:sum(1 for x in accessories if kind_of(x)==k) for k in sorted({kind_of(x) for x in accessories})})
if sum(1 for x in v if isinstance(x,dict) and x.get('kind') in ('suit','pants','shoes')) < 55:
    raise SystemExit('Wardrobe conversion produced too few wearable items.')
if len(accessories) < 18:
    raise SystemExit('Real accessory conversion produced too few items; refusing to replace current data.')
PY

DATA="$ROOT/app/src/main/assets/www/data"
for file in body_mesh.bin targets.bin targets.json skeleton.json skin.bin mouth.bin hair.bin bodies.bin; do
  [ -f "$TMP/generated/$file" ] || { echo "Missing generated data file: $file"; exit 3; }
  cp "$TMP/generated/$file" "$DATA/$file"
done
# Keep the full-fidelity binary, but store it gzip-compressed so GitHub's 100 MB
# per-file limit is not exceeded. The app inflates it at load time.
gzip -9 -c "$TMP/generated/clothes.bin" > "$DATA/clothes.data"
rm -f "$DATA/clothes.bin"
size="$(stat -c '%s' "$DATA/clothes.data")"
if [ "$size" -ge 100000000 ]; then
  echo "Compressed clothes.data still exceeds GitHub's 100 MB limit: $size bytes"
  exit 4
fi
echo "Compressed clothes data (clothes.data): $size bytes"
echo "Expanded wardrobe and all dependent indexed model data installed."
