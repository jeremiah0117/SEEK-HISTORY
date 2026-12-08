const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base='../projects/script-mystery/works/shittim/game-preview/';
const E=require(base+'engine.js'), D=require(base+'story.json');
function solve(s){for(const event of D.timeline)s=E.reduce(s,{type:'timeline',id:event.id},D);return s;}
function collect(s){for(const clue of D.clues){s=E.reduce(s,{type:'scene',id:clue.scene},D);s=E.reduce(s,{type:'collect',id:clue.id},D);}return s;}
test('the original timeline gates clue delivery and wrong answers do not change state',()=>{
 const s=E.create(D,'balaam');
 assert.throws(()=>E.reduce(s,{type:'collect',id:'1'},D));
 assert.throws(()=>E.reduce(s,{type:'timeline',id:'event-3'},D));
 assert.deepEqual(s.timeline,[]);
 assert.equal(E.solved(s,D),false);
 assert.equal(E.solved(solve(s),D),true);
});
test('both perspectives can complete the full exploration and roundtrip a save',()=>{
 for(const r of D.roles){let s=collect(solve(E.create(D,r.id)));
 assert.equal(s.clues.length,3);
 assert.throws(()=>E.reduce(s,{type:'conclude',id:'coordinated'},D));
 for(const c of D.clues)s=E.reduce(s,{type:'link',id:c.id},D);
 s=E.reduce(s,{type:'conclude',id:'accuse'},D);assert.equal(s.completed,false);
 s=E.reduce(s,{type:'conclude',id:'coordinated'},D);assert.equal(s.completed,true);
 s=E.reduce(s,{type:'notes',value:'把猜测与事实分开。'},D);
 assert.deepEqual(E.validate(JSON.parse(JSON.stringify(s)),D),s);
 s=E.reduce(s,{type:'link',id:'1'},D);assert.equal(s.completed,false);
 }
});
test('clues require the right location and duplicate collection is idempotent',()=>{
 let s=solve(E.create(D,'balak'));
 assert.throws(()=>E.reduce(s,{type:'collect',id:'1'},D));
 s=E.reduce(s,{type:'scene',id:'records'},D);
 s=E.reduce(s,{type:'collect',id:'1'},D);s=E.reduce(s,{type:'collect',id:'1'},D);
 assert.deepEqual(s.clues,['1']);
 assert.throws(()=>E.reduce(s,{type:'collect',id:'10'},D));
});
test('malformed, foreign and forged saves are rejected without touching live state',()=>{
 const s=E.create(D,'balaam');
 for(const patch of [{schema:99},{role:'host'},{work:'another-work'},{scene:'host'},{timeline:['event-2']},{clues:['1']},{clues:['10']},{linked:['1']},{notes:'x'.repeat(3001)},{completed:true},{completed:'false'},{conclusion:'secret'}]){
  assert.throws(()=>E.validate({...s,...patch},D),JSON.stringify(patch));
 }
 assert.deepEqual(E.validate({...s,unexpected:'discard'},D),s);
 assert.throws(()=>E.validate(null,D));
});
test('distribution has a strict file allowlist and only the intended three clue IDs',()=>{
 const root=path.resolve(__dirname,'../dist');
 const top=fs.readdirSync(root).sort();
 assert.deepEqual(top,['app.js','assets','engine.js','index.html','preview-manifest.json','robots.txt','story.js','styles.css'].sort());
 assert.equal(fs.readdirSync(path.join(root,'assets')).length,4);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'preview-manifest.json')));
 assert.deepEqual(manifest.included_clue_ids,['1','3','4']);
 const bundle=fs.readFileSync(path.join(root,'story.js'),'utf8');
 for(const forbidden of ['僵局救场卡','唯一真凶','献计之后我没有回本地','胜利条件','私下提醒约哈']) assert.ok(!bundle.includes(forbidden),forbidden);
 assert.equal(manifest.includes_private_roles,false);
});
