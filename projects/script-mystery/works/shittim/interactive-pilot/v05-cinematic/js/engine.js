/* Deterministic slice, evolved from interactive-pilot V0.1. Content is separate.
 * No correct event order, culprit, private role material or outcome judge. */
(function(g){
  'use strict';
  function create(data,access){
    const roleIds=data.roles.map(x=>x.id),eventIds=data.events.map(x=>x.id),clueIds=['C1','C3','C4'];
    const arrayIds=(a,ids,full=false)=>Array.isArray(a)&&a.length<=ids.length&&new Set(a).size===a.length&&a.every(x=>ids.includes(x))&&(!full||a.length===ids.length);
    const text=(v,max)=>typeof v==='string'&&v.length<=max;
    const fresh=()=>({schema:2,work:data.work,role:null,phase:'order',order:[...eventIds],grant:null,collected:[],heard:[],notes:'',links:[],questions:[],finished:false});
    const refs=s=>[...s.collected,...s.heard.map(id=>'role:'+id)];
    function restore(raw,verifiedGrant=null){
      if(!raw||raw.schema!==2||raw.work!==data.work||!roleIds.includes(raw.role)||!arrayIds(raw.order,eventIds,true)||!['order','explore'].includes(raw.phase)||!arrayIds(raw.collected,clueIds)||!arrayIds(raw.heard,roleIds)||!text(raw.notes,8000)||typeof raw.finished!=='boolean') throw Error('存档格式无效，原有进度未改变。');
      if(raw.phase==='order'&&(raw.grant||raw.collected.length||raw.finished)) throw Error('存档阶段与已获线索不一致。');
      if(raw.phase==='explore'&&(!access.isVerified(verifiedGrant)||!raw.grant)) throw Error('此存档缺少经过校验的主持发放文件。');
      if(raw.finished&&raw.collected.length!==3) throw Error('存档完成状态不一致。');
      const base={schema:2,work:data.work,role:raw.role,phase:raw.phase,order:[...raw.order],grant:raw.phase==='explore'?verifiedGrant:null,collected:[...raw.collected],heard:[...raw.heard],notes:raw.notes,links:[],questions:[],finished:raw.finished};
      const known=refs(base);
      if(!Array.isArray(raw.links)||raw.links.length>30||!Array.isArray(raw.questions)||raw.questions.length>30) throw Error('调查笔记格式无效。');
      for(const l of raw.links){
        if(!l||!text(l.id,80)||!known.includes(l.from)||!known.includes(l.to)||l.from===l.to||!text(l.text,600)||!l.text.trim())throw Error('证据关联包含尚未获得的内容。');
        base.links.push({id:l.id,from:l.from,to:l.to,text:l.text,status:'hypothesis'});
      }
      if(new Set(base.links.map(l=>l.id)).size!==base.links.length)throw Error('重复的关联编号。');
      for(const q of raw.questions){if(!q||!text(q.id,80)||!text(q.text,600)||!q.text.trim()||typeof q.resolved!=='boolean')throw Error('疑问格式无效。');base.questions.push({id:q.id,text:q.text,resolved:q.resolved});}
      if(new Set(base.questions.map(q=>q.id)).size!==base.questions.length)throw Error('重复的疑问编号。');
      return base;
    }
    function step(s,a){
      if(a.type==='reset')return fresh();
      if(a.type==='select'&&!s.role&&roleIds.includes(a.role))return {...fresh(),role:a.role};
      if(!s.role)return s;
      if(a.type==='move'&&s.phase==='order'&&eventIds.includes(a.id)&&Number.isInteger(a.to)&&a.to>=0&&a.to<eventIds.length){const order=s.order.filter(x=>x!==a.id);order.splice(a.to,0,a.id);return {...s,order};}
      if(a.type==='grant'&&s.phase==='order'&&access.isVerified(a.envelope))return {...s,phase:'explore',grant:a.envelope};
      if(a.type==='hear'&&roleIds.includes(a.id)&&!s.heard.includes(a.id))return {...s,heard:[...s.heard,a.id]};
      if(a.type==='collect'&&s.phase==='explore'&&s.grant?.clues.some(c=>c.id===a.id)&&clueIds.includes(a.id)&&!s.collected.includes(a.id))return {...s,collected:[...s.collected,a.id]};
      if(a.type==='note'&&typeof a.text==='string')return {...s,notes:a.text.slice(0,8000)};
      if(a.type==='link'&&s.links.length<30&&refs(s).includes(a.from)&&refs(s).includes(a.to)&&a.from!==a.to&&text(a.text,600)&&a.text.trim()&&text(a.id,80)&&!s.links.some(l=>l.id===a.id))return {...s,links:[...s.links,{id:a.id,from:a.from,to:a.to,text:a.text.trim(),status:'hypothesis'}]};
      if(a.type==='unlink')return {...s,links:s.links.filter(l=>l.id!==a.id)};
      if(a.type==='question'&&s.questions.length<30&&text(a.text,600)&&a.text.trim()&&text(a.id,80)&&!s.questions.some(q=>q.id===a.id))return {...s,questions:[...s.questions,{id:a.id,text:a.text.trim(),resolved:false}]};
      if(a.type==='toggle-question')return {...s,questions:s.questions.map(q=>q.id===a.id?{...q,resolved:!q.resolved}:q)};
      if(a.type==='delete-question')return {...s,questions:s.questions.filter(q=>q.id!==a.id)};
      if(a.type==='finish'&&s.phase==='explore'&&s.collected.length===3)return {...s,finished:true};
      return s;
    }
    return {fresh,restore,step,refs};
  }
  const api={create};if(typeof module!=='undefined')module.exports=api;else g.SH_ENGINE=api;
})(globalThis);
