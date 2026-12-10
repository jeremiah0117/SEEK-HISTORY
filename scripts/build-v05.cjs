'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),app='projects/script-mystery/works/shittim/interactive-pilot/v05-cinematic',review=process.argv.includes('--review');
if(process.env.VERCEL_ENV==='production'||review&&process.env.VERCEL)throw Error('Production and cloud candidate-art review are not authorized.');
const out=path.join(root,review?'dist-v05-review':'dist-v05'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function safe(p){const resolved=path.resolve(root,p),real=fs.realpathSync(resolved);if(!resolved.startsWith(root+path.sep)||!real.startsWith(root+path.sep)||fs.lstatSync(resolved).isSymbolicLink())throw Error('Unsafe source path');return real;}
const files=['styles.css','cinematic.css','js/data.js','js/access.js','js/engine.js','js/app.js'];
const pending=files.map(p=>({dest:p,source:app+'/'+p,bytes:fs.readFileSync(safe(app+'/'+p))}));pending.push({dest:'index.html',source:app+'/'+(review?'review.html':'index.html'),bytes:fs.readFileSync(safe(app+'/'+(review?'review.html':'index.html')))});
const assets=[],urls={},registry=JSON.parse(fs.readFileSync(safe('shared-assets/asset-catalog.json'))),plan=JSON.parse(fs.readFileSync(safe('projects/script-mystery/works/shittim/design/interactive-pilot/v05-cinematic/asset-plan.json')));
if(review){for(const [key,id]of Object.entries(plan.mapping)){const a=registry.assets.find(a=>a.id===id);if(!a||!['review','approved','integrated'].includes(a.status))throw Error('Missing reviewed asset '+id);const b=fs.readFileSync(safe(a.file_path));if(hash(b)!==a.sha256||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw Error('Invalid image '+id);const dest='assets/'+key+'-'+hash(b).slice(0,12)+'.webp';urls[key]=dest;pending.push({dest,source:a.file_path,bytes:b});assets.push({id,path:dest,sha256:hash(b),bytes:b.length,status:a.status});}pending.push({dest:'js/review-assets.js',source:'generated explicit asset mapping',bytes:Buffer.from('window.SH_REVIEW_ASSETS = '+JSON.stringify(urls)+';\n')});}
// No approved assets currently exist. Safe player mode deliberately has zero images.
const manifest={version:'0.5.0-slice',mode:review?'internal-art-review':'player-development',assets,files:{}};
try{manifest.source_commit=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{manifest.source_commit=null;}
for(const f of pending)manifest.files[f.dest]={sha256:hash(f.bytes),bytes:f.bytes.length};
if(!out.startsWith(root+path.sep)||!['dist-v05','dist-v05-review'].includes(path.basename(out)))throw Error('Invalid output');
if(fs.existsSync(out)&&fs.lstatSync(out).isSymbolicLink())throw Error('Refuse symlink output');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});for(const f of pending){const target=path.join(out,f.dest);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,f.bytes);}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');console.log('V0.5 '+manifest.mode+': '+pending.length+' files, '+assets.length+' images');
