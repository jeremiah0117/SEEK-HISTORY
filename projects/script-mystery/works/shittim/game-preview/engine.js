(function (root, factory) {
  const api=factory();
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.SeekEngine=api;
})(typeof window!=='undefined'?window:this, function () {
  'use strict';
  const VERSION=1;
  function create(story, role) {
    if (!story.roles.some(r=>r.id===role)) throw Error('请选择有效角色');
    return {schema:VERSION, work:story.id, version:story.version, role, scene:'camp', timeline:[], clues:[], notes:'', linked:[], conclusion:null, completed:false};
  }
  function solved(state, story) {return state.timeline.length===story.timeline.length && state.timeline.every((id,i)=>id===story.timeline[i].id);}
  function validate(raw, story) {
    if (!raw || typeof raw!=='object' || raw.schema!==VERSION || raw.work!==story.id || raw.version!==story.version) throw Error('存档版本不匹配，请保留原文件');
    const state=create(story,raw.role);
    const ids=story.timeline.map(t=>t.id), clues=story.clues.map(c=>c.id);
    const unique=(list,allowed)=>Array.isArray(list) && list.every(x=>allowed.includes(x)) && new Set(list).size===list.length;
    if (!unique(raw.timeline,ids) || !raw.timeline.every((id,i)=>id===ids[i])) throw Error('时间线存档无效');
    state.timeline=[...raw.timeline];
    if (!unique(raw.clues,clues) || (raw.clues.length && !solved(state,story))) throw Error('线索存档无效');
    state.clues=[...raw.clues];
    if (!unique(raw.linked,clues) || raw.linked.some(id=>!state.clues.includes(id))) throw Error('关联线索无效');
    if (typeof raw.notes!=='string' || raw.notes.length>3000) throw Error('记录长度无效');
    if (!story.scenes.some(s=>s.id===raw.scene)) throw Error('场景存档无效');
    if (raw.conclusion!==null && !story.conclusions.some(c=>c.id===raw.conclusion)) throw Error('推理存档无效');
    state.linked=[...raw.linked];state.notes=raw.notes;state.scene=raw.scene;state.conclusion=raw.conclusion;
    if (typeof raw.completed!=='boolean') throw Error('完成状态类型无效');
    state.completed=raw.completed;
    if (state.completed && !(state.linked.length===clues.length && story.conclusions.find(c=>c.id===state.conclusion)?.supported)) throw Error('完成状态无效');
    return state;
  }
  function reduce(state, action, story) {
    const next=validate(state,story);
    switch(action.type) {
      case 'timeline':
        if (solved(next,story)) return next;
        if (story.timeline[next.timeline.length]?.id!==action.id) throw Error('这段经历还在后面。再想想，接下来发生了什么？');
        next.timeline.push(action.id);break;
      case 'collect':
        if (!solved(next,story)) throw Error('先完成「排出这四十年」，再领取第一批线索。');
        if (!story.clues.some(c=>c.id===action.id && c.scene===next.scene)) throw Error('请前往这条线索所在的探索点');
        if (!next.clues.includes(action.id)) next.clues.push(action.id);break;
      case 'scene':
        if (!story.scenes.some(s=>s.id===action.id)) throw Error('未知场景');
        next.scene=action.id;break;
      case 'notes':next.notes=String(action.value).slice(0,3000);break;
      case 'link':
        if (!next.clues.includes(action.id)) throw Error('请先收集这条线索');
        next.linked=next.linked.includes(action.id)?next.linked.filter(x=>x!==action.id):[...next.linked,action.id];
        next.completed=false;next.conclusion=null;break;
      case 'conclude':
        if (next.linked.length!==story.clues.length) throw Error('请先关联三条线索，再作判断。');
        const choice=story.conclusions.find(c=>c.id===action.id);
        if (!choice) throw Error('请选择一个判断');
        next.conclusion=choice.id;next.completed=choice.supported;break;
      default:throw Error('未知操作');
    }
    return validate(next,story);
  }
  return {create,validate,reduce,solved};
});
