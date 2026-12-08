'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
if (process.env.VERCEL_ENV === 'production') {
  throw Error('Production release is not authorized. Deploy this development branch to Preview only.');
}
const root = path.resolve(__dirname, '..');
const app = path.join(root, 'projects/script-mystery/works/shittim/game-preview');
const out = path.join(root, 'dist');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'shared-assets/asset-catalog.json')));
const story = JSON.parse(fs.readFileSync(path.join(app, 'story.json')));
const files = ['index.html', 'styles.css', 'engine.js', 'app.js'];
// An explicit allowlist is the privacy boundary. Never copy the repository root.
fs.rmSync(out, {recursive:true, force:true});
fs.mkdirSync(path.join(out, 'assets'), {recursive:true});
for (const name of files) fs.copyFileSync(path.join(app, name), path.join(out, name));
const hashes = [];
for (const entry of Object.values(story.assets)) {
  const asset = registry.assets.find(a => a.id === entry.id);
  if (!asset?.file_path || !['review','approved','integrated'].includes(asset.status)) throw Error('Missing reviewable asset: '+entry.id);
  const source = path.resolve(root, asset.file_path);
  if (!source.startsWith(root + path.sep)) throw Error('Asset outside repository');
  const bytes = fs.readFileSync(source);
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  if (sha !== asset.sha256) throw Error('Asset hash mismatch: '+entry.id);
  if (!/^assets\/[a-z0-9-]+\.webp$/.test(entry.url)) throw Error('Invalid asset destination');
  fs.writeFileSync(path.join(out, entry.url), bytes);
  hashes.push({id:entry.id, path:entry.url, sha256:sha, bytes:bytes.length, review_status:asset.status});
}
// Classic script keeps the built preview usable on file:// without fetch or imports.
fs.writeFileSync(path.join(out, 'story.js'), 'window.SEEK_STORY = '+JSON.stringify(story).replace(/</g,'\\u003c')+';\n');
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(out, 'preview-manifest.json'), JSON.stringify({work:story.id, version:story.version, audience:'team-review', assets:hashes, includes_private_roles:false, includes_host_answers:false, included_clue_ids:story.clues.map(c=>c.id)},null,2)+'\n');
console.log('Built isolated preview: dist/ (4 images; clues 1, 3, 4 only; no host or private role files)');
