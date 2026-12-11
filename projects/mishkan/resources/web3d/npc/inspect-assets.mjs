import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { NodeIO, getBounds } from '@gltf-transform/core';
import validator from 'gltf-validator';
const project = new URL('../../../', import.meta.url);
const base = new URL('./', import.meta.url);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const sources = {
  farm: {
    author: 'Quaternius', license: 'CC0-1.0',
    sourcePage: 'https://quaternius.com/packs/farmanimal.html',
    authorUploadPage: 'https://opengameart.org/content/lowpoly-animated-farm-animal-pack',
    downloadUrl: 'https://opengameart.org/sites/default/files/Farm%20Animals%20by%20%40Quaternius.zip',
    archive: 'source-archives/farm-animals.zip',
    licenseEvidence: 'Author pack page CC0 badge plus original archive License.txt; sources/LICENSE-Quaternius-farm.txt.',
  },
  vol2: {
    author: 'Quaternius', license: 'CC0-1.0',
    sourcePage: 'https://opengameart.org/content/animated-animales-low-poly',
    downloadUrl: 'https://opengameart.org/sites/default/files/Animal%20Pack%20Vol.2%20by%20%40Quaternius.zip',
    archive: 'source-archives/animals-vol2.zip',
    licenseEvidence: 'Author quaternius upload page explicitly lists License(s): CC0; retrieved 2026-12-11. This archive contains no separate license file.',
  },
};
for (const source of Object.values(sources)) {
  const bytes = await readFile(new URL(source.archive, base));
  source.archiveSha256 = digest(bytes); source.archiveBytes = bytes.length;
}
const assets=[];
for (const kind of ['cow','sheep','bird']) {
  const path = `public/assets/npc/${kind}.glb`, bytes = await readFile(new URL(path,project));
  const document=await new NodeIO().read(fileURLToPath(new URL(path,project))), root=document.getRoot();
  const bounds=getBounds(root.listScenes()[0]);
  const validation=await validator.validateBytes(new Uint8Array(bytes));
  const sourceBytes=await readFile(new URL(`sources/${kind}.blend`,base));
  const primitives=root.listMeshes().flatMap(m=>m.listPrimitives());
  assets.push({
    id:kind,path,url:`./assets/npc/${kind}.glb`,sourcePack:kind==='bird'?'vol2':'farm',
    sourceBlend:`sources/${kind}.blend`,sourceBlendSha256:digest(sourceBytes),
    sourceModelName:kind==='bird'?'Eagle':kind==='cow'?'Cow':'Sheep',
    sha256:digest(bytes),bytes:bytes.length,triangles:primitives.reduce((s,p)=>s+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),
    meshPrimitives:primitives.length,bounds,size:bounds.max.map((v,i)=>v-bounds.min[i]),
    gltfForward:kind==='bird'?[0,0,-1]:[0,0,1],gltfUp:[0,1,0],
    units:'Arbitrary source units; runtime must normalize height or span using actual imported bounds.',
    animations:root.listAnimations().map(a=>({name:a.getName(),startSeconds:Math.min(...a.listSamplers().map(s=>s.getInput().getMin([])[0])),endSeconds:Math.max(...a.listSamplers().map(s=>s.getInput().getMax([])[0]))})),
    validation:{errors:validation.issues.numErrors,warnings:validation.issues.numWarnings,messages:validation.issues.messages},
    evidenceTier:'t3',status:'converted-and-static-render-checked-runtime-review-pending',
  });
}
const manifest={schemaVersion:1,checkedOn:'2026-12-11',scope:'Low polygon animated camp-life illustrations; not archaeologically certified breeds or species.',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',sources,assets,changes:['Converted original author .blend sources using Blender 4.5.13 LTS to self-contained GLB.','Kept original mesh topology and rig. Retained Idle/Walk/WalkSlow for mammals and Flying/Idle for bird.','Converted materials to rough nonmetallic PBR and changed palette to muted browns and cream. Bird white head recoloured brown; still only a generic illustrative bird.','Source files and downloaded archives kept unchanged.']};
await writeFile(new URL('manifest.json',base),JSON.stringify(manifest,null,2)+'\n');
await writeFile(new URL('public/assets/npc/manifest.json',project),JSON.stringify(manifest,null,2)+'\n');
console.log(assets.map(a=>({id:a.id,bytes:a.bytes,triangles:a.triangles,clips:a.animations,forward:a.gltfForward,errors:a.validation.errors,warnings:a.validation.warnings})));
