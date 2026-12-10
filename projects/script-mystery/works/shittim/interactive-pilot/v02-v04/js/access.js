/* Only the host-delivered envelope contains clue text. Hash verification is
 * integrity checking, not remote identity/authentication. No keys or APIs. */
(function(g){
  'use strict';
  const verified=new WeakSet();
  async function verify(raw, expectedDigest){
    if(!raw || raw.schema!==1 || raw.work!=='shittim' || raw.id!=='shittim-v8-act2-batch1' || raw.phase!=='act2-batch1' || !Array.isArray(raw.clues) || raw.clues.length!==3) throw Error('不是本样板的主持发放文件。');
    const clues=raw.clues.map(c=>{
      if(!c || typeof c.id!=='string' || typeof c.title!=='string' || typeof c.kind!=='string' || !Array.isArray(c.paragraphs) || c.paragraphs.some(p=>typeof p!=='string') || !c.sourceRef) throw Error('线索格式不完整。');
      return {id:c.id,title:c.title,paragraphs:c.paragraphs,kind:c.kind,sourceRef:{document:c.sourceRef.document,section:c.sourceRef.section,phase:c.sourceRef.phase,classification:c.sourceRef.classification}};
    });
    const envelope={schema:1,work:'shittim',id:raw.id,phase:raw.phase,clues};
    const content=JSON.stringify(envelope);
    if(content.length>40000 || !g.crypto?.subtle) throw Error('当前环境无法校验文件；请用近期浏览器离线打开，或在 localhost 运行。');
    const hash=Array.from(new Uint8Array(await g.crypto.subtle.digest('SHA-256',new TextEncoder().encode(content)))).map(b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==expectedDigest) throw Error('发放文件内容与冻结版本不一致，未导入。');
    for(const c of envelope.clues){Object.freeze(c.sourceRef);Object.freeze(c.paragraphs);Object.freeze(c);}Object.freeze(envelope.clues);Object.freeze(envelope);verified.add(envelope);
    return envelope;
  }
  const api={verify,isVerified:value=>!!value&&verified.has(value)}; if(typeof module!=='undefined')module.exports=api;else g.SH_ACCESS=api;
})(globalThis);
