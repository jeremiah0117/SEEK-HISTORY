#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
blender_bin="$project_dir/.tools/Blender.app/Contents/MacOS/Blender"
raw_glb="$project_dir/build-assets/ark_lion_reference_v1.raw.glb"
output_glb="$project_dir/build-assets/ark_lion_reference_v1.optimized.glb"
runtime_glb="$project_dir/public/assets/models/ark_lion_reference_v1.glb"

"$blender_bin" --background --factory-startup --python "$project_dir/tools/blender/create_ark_lion.py" -- "$@"
"$project_dir/node_modules/.bin/gltf-transform" optimize "$raw_glb" "$output_glb" \
  --compress quantize --flatten false --join false --palette false \
  --prune-attributes true --simplify false --texture-compress false
node "$project_dir/tools/validate-glb.mjs" "$output_glb" \
  "$project_dir/build-assets/ark_lion_reference_v1.validation.json"
# Never replace the running asset with a candidate that failed validation.
cp "$output_glb" "$runtime_glb"
"$project_dir/node_modules/.bin/gltf-transform" inspect "$output_glb"
