/* SEEK-HISTORY original pilot; no imported third-party code. */
const DATA={"version":1,"work":"shittim","roles":[{"id":"balaam","name":"巴兰","opening":"我叫巴兰，家在米所波大米的毗夺。前一阵子摩押王巴勒两次派人来请我，要我去咒诅以色列。头一次神不许我去；第二次我去了，路上驴还开口拦过我。到了摩押，我在三处山头筑坛，四次开口，说出来的全是祝福——神没有咒诅的，我怎么能咒诅？事情办完，我就回本地去了。这些事，在座的人都可以去查。"},{"id":"balak","name":"巴勒","opening":"我是巴勒，摩押王。以色列人灭了我的邻居亚摩利王西宏和巴珊王噩，如今就扎营在我边境上，我怕他们，这我不否认。我请过先知巴兰来咒诅他们，那是几个月前的事，结果咒诅全变成了祝福，事情没办成，巴兰也回去了。我想灭他们，这是谁都知道的事。至于什亭出的这件事——他们的百姓自己跟摩押女子行淫、拜偶像，是他们自己得罪自己的神，与我有什么相干？"}],"events":[{"id":"scouts","text":"神宣判：二十岁以上的一代不得进迦南"},{"id":"camp","text":"吗哪和鹌鹑"},{"id":"blessing","text":"巴勒请巴兰咒诅以色列，咒诅都成了祝福"},{"id":"bread","text":"摩西上西奈山，领受法版"},{"id":"mara","text":"以色列人出埃及，过红海"},{"id":"years","text":"击杀亚摩利王西宏、巴珊王噩"},{"id":"calf","text":"十二探子窥探迦南，百姓发怨言"},{"id":"plague","text":"什亭的恶事与瘟疫"},{"id":"sea","text":"玛拉的苦水变甜"},{"id":"kings","text":"在什亭安营"},{"id":"tablets","text":"山下百姓铸金牛犊"},{"id":"stone","text":"磐石出水"},{"id":"decree","text":"旷野漂流三十八年"}],"clues":[{"id":"C1","title":"线索 1 · 旧约档案：摩押与亚扪的禁令","paragraphs":["「亚扪人或是摩押人不可入耶和华的会；他们的子孙，虽过十代，也永不可入耶和华的会。因为你们出埃及的时候，他们没有拿食物和水在路上迎接你们，又因他们雇了米所波大米的毗夺人比珥的儿子巴兰来咒诅你们。然而耶和华你的神不肯听从巴兰，咒诅的言语变为祝福的话，因为耶和华你的神爱你。你一生一世永不可求他们的平安和他们的利益。」（申 23:3-6）","档案员批注：摩押人雇过巴兰，这是旧账。注意神对这笔旧账的态度——咒诅变成了祝福。"],"kind":"S + 剧本档案批注"},{"id":"C3","title":"线索 3 · 边境商队的见闻","paragraphs":["一个常在摩押与米甸之间走货的人作证：出事前半个多月，摩押的长老几回过米甸，米甸的长老也来过摩押，两边帐里来往很密。也是那些天，两族都有年轻女子被长辈分批召去，一去就是大半天。问起来，只说\"有差事\"。"],"kind":"F · 剧本内证词/档案，非独立史实"},{"id":"C4","title":"线索 4 · 祭肉的来路","paragraphs":["祭司非尼哈查问所得：按摩押人的规矩，祭肉必先在巴力毗珥庙里祭过，才能端出来吃；祭过的肉不能过夜。巴力毗珥的庙在山上，离什亭有一天的路。","可在什亭营外请客的那些日子，席上的祭肉天天是新鲜的，从没断过。","档案员批注：天天有新鲜祭肉，就得天天有人往返庙里运肉。女子们自己办得到吗？"],"kind":"F · 剧本内证词/档案，非独立史实"}]};
function createEngine(data){
  const roleIds=data.roles.map(r=>r.id),eventIds=data.events.map(e=>e.id),clueIds=data.clues.map(c=>c.id);
  const sameIds=a=>Array.isArray(a)&&a.length===eventIds.length&&new Set(a).size===eventIds.length&&a.every(x=>eventIds.includes(x));
  function fresh(role=null){return {version:1,role,stage:"order",order:[...eventIds],collected:[],notes:""}}
  function normalize(s){if(!s||s.version!==1||!roleIds.includes(s.role)||!sameIds(s.order)||!["order","investigate","done"].includes(s.stage)||!Array.isArray(s.collected)||s.collected.some(x=>!clueIds.includes(x))||new Set(s.collected).size!==s.collected.length||typeof s.notes!=="string"||s.notes.length>4000||(s.stage==="order"&&s.collected.length)||(s.stage==="done"&&s.collected.length!==clueIds.length))return fresh();return {...s,order:[...s.order],collected:[...s.collected]}}
  function step(s,a){
    if(a.type==="reset")return fresh();
    if(a.type==="select"&&roleIds.includes(a.role)&&!s.role)return fresh(a.role);
    if(!s.role)return s;
    if(a.type==="move"&&s.stage==="order"){let i=s.order.indexOf(a.id),j=i+a.delta;if(i<0||![1,-1].includes(a.delta)||j<0||j>=eventIds.length)return s;let order=[...s.order];[order[i],order[j]]=[order[j],order[i]];return {...s,order}}
    if(a.type==="shuffle"&&s.stage==="order"&&sameIds(a.order))return {...s,order:[...a.order]};
    if(a.type==="confirm"&&s.stage==="order"&&a.hostConfirmed===true)return {...s,stage:"investigate"};
    if(a.type==="collect"&&s.stage==="investigate"&&clueIds.includes(a.id)&&!s.collected.includes(a.id))return {...s,collected:[...s.collected,a.id]};
    if(a.type==="note"&&s.stage!=="order"&&typeof a.text==="string")return {...s,notes:a.text.slice(0,4000)};
    if(a.type==="finish"&&s.stage==="investigate"&&s.collected.length===clueIds.length)return {...s,stage:"done"};
    return s;
  }
  return {fresh,normalize,step,visible:s=>s.stage==="order"?[]:[...clueIds]};
}
function runUI(data,createEngine){
 const $=id=>document.getElementById(id),engine=createEngine(data),key="seek-history-shittim-pilot-v1";
 let state=engine.fresh(),active=null,storage=true;
 try{const raw=localStorage.getItem(key);if(raw)state=engine.normalize(JSON.parse(raw));}catch(e){storage=false}
 const node=(tag,text,cls)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const btn=(label,fn,disabled=false,cls="")=>{let n=node("button",label,cls);n.type="button";n.disabled=disabled;n.addEventListener("click",fn);return n};
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));storage=true}catch(e){storage=false}$("save-status").textContent=storage?"本机存档 · 非账号同步":"本机存档不可用；刷新可能丢失"};
 function dispatch(a){state=engine.step(state,a);save();render()}
 function render(){const role=data.roles.find(x=>x.id===state.role);$("role-list").replaceChildren();data.roles.forEach(r=>$("role-list").append(btn(r.name,()=>dispatch({type:"select",role:r.id}),!!role,role?.id===r.id?"selected":"")));$("role-opening").textContent=role?role.opening:"请选择一个角色，开始内部联调。";$("role-name").textContent=role?role.name:"尚未选择";$("start").hidden=!!role;$("workspace").hidden=!role;$("phase").textContent=state.stage==="order"?"事件排序":state.stage==="investigate"?"调查档案":"样板结束";$("progress").textContent=state.collected.length+" / "+data.clues.length;$("order-panel").hidden=state.stage!=="order";$("investigate").hidden=state.stage==="order";$("complete").hidden=state.stage!=="done";$("timeline").replaceChildren();state.order.forEach((id,i)=>{let e=data.events.find(x=>x.id===id),li=node("li");li.append(node("span",e.text),btn("上移",()=>{dispatch({type:"move",id,delta:-1});$("event-"+id)?.querySelector("button:not(:disabled)")?.focus()},i===0),btn("下移",()=>{dispatch({type:"move",id,delta:1});$("event-"+id)?.querySelector("button:not(:disabled)")?.focus()},i===state.order.length-1));li.id="event-"+id;$("timeline").append(li)});$("hotspots").replaceChildren();$("clue-list").replaceChildren();const visible=engine.visible(state);data.clues.filter(c=>visible.includes(c.id)).forEach((c,i)=>{const found=state.collected.includes(c.id);let open=()=>{active=c.id;if(state.stage==="investigate"&&!found)dispatch({type:"collect",id:c.id});else render();$("detail-title").focus()};$("hotspots").append(btn(String(i+1).padStart(2,"0")+" · "+c.title,open,false,found?"selected":""));if(found)$("clue-list").append(btn(c.title,open));});const c=data.clues.find(x=>x.id===active&&state.collected.includes(x.id));$("detail-title").textContent=c?c.title:"选择档案进行调查";$("detail-body").replaceChildren();if(c){$("detail-body").append(node("small",c.kind));c.paragraphs.forEach(t=>$("detail-body").append(node("p",t)))}else $("detail-body").append(node("p","收集已获主持授权的线索后，可随时在笔记中回看。"));$("note").value=state.notes;$("finish").disabled=state.stage!=="investigate"||state.collected.length!==data.clues.length;$("host-check").checked=false;$("confirm").disabled=true;$("status").textContent=role?("当前角色："+role.name+"；"+$("phase").textContent):"请选择角色";}
 $("shuffle").onclick=()=>{let a=[...state.order];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}dispatch({type:"shuffle",order:a})};
 $("host-check").onchange=()=>{$("confirm").disabled=!$("host-check").checked};
 $("confirm").onclick=()=>{if($("host-check").checked)dispatch({type:"confirm",hostConfirmed:true})};
 $("note").addEventListener("input",e=>{state=engine.step(state,{type:"note",text:e.target.value});save()});
 $("finish").onclick=()=>dispatch({type:"finish"});
 $("reset").onclick=()=>{if(window.confirm("清除本机样板进度与调查笔记？")){active=null;dispatch({type:"reset"})}};
 render();save();
}
runUI(DATA,createEngine);
