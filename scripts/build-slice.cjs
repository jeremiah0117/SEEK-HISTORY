'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),app=path.join(root,'projects/script-mystery/works/shittim/interactive-pilot/v02-v04');
const review=process.argv.includes('--review');
if(process.env.VERCEL_ENV==='production')throw Error('Production publication is not authorized for this development slice.');
if(review&&process.env.VERCEL)throw Error('Unapproved art must not be included in Vercel builds. Use the isolated local review build.');
const out=path.join(root,review?'dist-review':'dist');
// Reuse the existing project's explicit allowlist build pattern; do not copy the repository root.
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(path.join(out,'js'),{recursive:true});
const files=['styles.css','js/data.js','js/access.js','js/engine.js','js/app.js'];
for(const file of files)fs.copyFileSync(path.join(app,file),path.join(out,file));
fs.copyFileSync(path.join(app,review?'review.html':'index.html'),path.join(out,'index.html'));
const assets=[];
if(review){
  const registry=JSON.parse(fs.readFileSync(path.join(root,'shared-assets/asset-catalog.json'),'utf8'));
  const mapping={poster:'SH-COVER-001-V02-WEBP',balaam:'SH-CHAR-BALAAM-V02-WEBP',balak:'SH-CHAR-BALAK-V02-WEBP',camp:'SH-SCENE-001-V02-WEBP'},urls={};
  fs.mkdirSync(path.join(out,'assets'));
  for(const [key,id] of Object.entries(mapping)){
    const asset=registry.assets.find(x=>x.id===id);if(!asset||asset.status!=='review'||!asset.file_path)throw Error('Missing review record: '+id);
    const src=path.resolve(root,asset.file_path);if(!src.startsWith(root+path.sep))throw Error('Invalid asset path');
    const bytes=fs.readFileSync(src),sha=crypto.createHash('sha256').update(bytes).digest('hex');if(sha!==asset.sha256)throw Error('Asset checksum mismatch: '+id);
    const dest='assets/'+key+'.webp';fs.writeFileSync(path.join(out,dest),bytes);urls[key]=dest;assets.push({id,path:dest,sha256:sha,bytes:bytes.length,status:'review'});
  }
  fs.writeFileSync(path.join(out,'js/review-assets.js'),'window.SH_REVIEW_ASSETS = '+JSON.stringify(urls)+';\n');
}
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
let commit='uncommitted';try{commit=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();}catch{}
const hashes={};for(const file of ['index.html',...files])hashes[file]=crypto.createHash('sha256').update(fs.readFileSync(path.join(out,file))).digest('hex');
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({version:'0.4.0-slice',mode:review?'internal-art-review':'player-development',source_commit:commit,assets,files:hashes,contains_unissued_clue_text:false,contains_host_answers:false,contains_private_role_cards:false,contains_correct_timeline_order:false,host_file_included:false},null,2)+'\n');
console.log('Built '+path.basename(out)+'; '+assets.length+' review images; no host files, unreleased clues or private role cards.');
