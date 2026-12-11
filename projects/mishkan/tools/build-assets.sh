#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
blender_bin="$project_dir/.tools/Blender.app/Contents/MacOS/Blender"
source_script="$project_dir/tools/blender/create_tabernacle_shell.py"
source_blend="$project_dir/assets-source/tabernacle_shell.blend"
raw_glb="$project_dir/build-assets/tabernacle_shell.raw.glb"
output_glb="$project_dir/public/assets/models/tabernacle_shell.glb"
validation_report="$project_dir/build-assets/tabernacle_shell.validation.json"

if [[ ! -x "$blender_bin" ]]; then
  echo "Blender not found: $blender_bin" >&2
  exit 1
fi

mkdir -p "$project_dir/assets-source" "$project_dir/build-assets" "$project_dir/public/assets/models"

"$blender_bin" --background --factory-startup --python "$source_script" -- \
  --output "$raw_glb" \
  --blend "$source_blend"

"$project_dir/node_modules/.bin/gltf-transform" optimize \
  "$raw_glb" "$output_glb" \
  --compress quantize \
  --flatten false \
  --join false \
  --palette false \
  --prune-attributes false \
  --simplify false \
  --texture-compress false

node "$project_dir/tools/validate-glb.mjs" "$output_glb" "$validation_report"
"$project_dir/node_modules/.bin/gltf-transform" inspect "$output_glb"
