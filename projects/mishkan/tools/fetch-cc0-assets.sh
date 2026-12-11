#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SOURCE_DIR="$ROOT_DIR/build-assets/cc0/rock_09"
TEXTURE_DIR="$SOURCE_DIR/textures"
OUTPUT_GLB="$ROOT_DIR/public/assets/models/rock_09.glb"

mkdir -p "$TEXTURE_DIR" "$(dirname "$OUTPUT_GLB")"

verify_md5() {
  local file_path="$1"
  local expected="$2"
  local actual
  if command -v md5 >/dev/null 2>&1; then
    actual="$(md5 -q "$file_path")"
  else
    actual="$(md5sum "$file_path" | awk '{print $1}')"
  fi
  [[ "$actual" == "$expected" ]] || { echo "MD5 mismatch: $file_path" >&2; exit 1; }
}

fetch() {
  local url="$1"
  local target="$2"
  local expected="$3"
  if [[ ! -f "$target" ]]; then
    curl -fL --retry 3 --connect-timeout 20 -A "MishkanRealistic3D/0.1 (offline asset build)" "$url" -o "$target"
  fi
  verify_md5 "$target" "$expected"
}

fetch "https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/rock_09/rock_09_1k.gltf" "$SOURCE_DIR/rock_09_1k.gltf" "d12ac6e8433fe1346fe6945154269f66"
fetch "https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/rock_09/rock_09.bin" "$SOURCE_DIR/rock_09.bin" "6f2f71c9ca594566c1a3b29da27293a1"
fetch "https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/rock_09/rock_09_diff_1k.jpg" "$TEXTURE_DIR/rock_09_diff_1k.jpg" "07f92b23d6e05fbd28cbabecdd98b321"
fetch "https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/rock_09/rock_09_nor_gl_1k.jpg" "$TEXTURE_DIR/rock_09_nor_gl_1k.jpg" "dc1a208133a23006582f792a309c2dcc"
fetch "https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/rock_09/rock_09_arm_1k.jpg" "$TEXTURE_DIR/rock_09_arm_1k.jpg" "323d7cca17cd87656e7f80230a372368"

npx gltf-transform tangents "$SOURCE_DIR/rock_09_1k.gltf" "$SOURCE_DIR/rock_09_tangent.glb"
npx gltf-transform optimize "$SOURCE_DIR/rock_09_tangent.glb" "$OUTPUT_GLB" \
  --compress quantize \
  --texture-compress webp \
  --texture-size 1024 \
  --simplify false \
  --palette false

node "$ROOT_DIR/tools/validate-glb.mjs" "$OUTPUT_GLB" "$ROOT_DIR/build-assets/rock_09.validation.json"
npx gltf-transform inspect "$OUTPUT_GLB"
