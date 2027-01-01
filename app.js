const $=s=>document.querySelector(s),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.filter(x=>x!=null&&x!==false));return e};
// 7 mục ở tab trái, gom từ tag chi tiết. Tag mới muốn hiện trong mục nào thì thêm vào đây.
const has=(k,...t)=>c=>c[k].some(x=>t.includes(x));
const CATS=[['Hook',has('purpose','Hook')],['Transition',c=>c.transition.length>0],['Text',has('motion','Chữ sau người','Chữ từng từ','Caption nổi bật','Lower third')],['UI',has('motion','Giao diện giả lập')],['3D',has('motion','Vật thể 3D')],['Infographic',has('motion','Số chạy','Biểu đồ')],['CTA',has('purpose','CTA')]];
// Từ dân edit hay gõ, chỉ dùng để tìm kiếm.
const ALIAS={
  'Zoom xuyên':['zoom through','zoom in','fly through','push in'],'Zoom lùi':['zoom out','pull out','pull back'],'Mở vòng tròn':['circle reveal','iris','circle wipe','mask reveal'],'Tua ngược':['rewind','reverse'],
  'Biến hình':['morph','shape morph'],'Nở từ vật thể':['expand','scale up','mask reveal'],'Quét ngang':['wipe','swipe','whip','whip pan'],'Đẩy dọc':['push','slide','vertical push'],'Lật thẻ':['flip','card flip'],
  'Chữ sau người':['text behind','text behind person','behind subject'],'Chữ từng từ':['word by word','kinetic typography','typewriter'],'Caption nổi bật':['caption','subtitle','sub','highlight caption'],'Lower third':['name tag','bảng tên'],
  'Vật thể 3D':['3d object'],'Giao diện giả lập':['mockup','ui mockup','fake ui','interface','app'],'Biểu đồ':['chart','graph','data viz'],'Số chạy':['counter','count up','number'],
  'Bật nảy':['bounce','pop','pop up','overshoot'],'Tường ảnh':['photo wall','video wall','grid'],'Xếp chồng thẻ':['card stack','stack'],
  'Chuyển ý':['bridge'],'Minh họa':['b-roll','broll','illustration'],'Liệt kê':['list','listing'],'Nhấn mạnh':['emphasis','highlight'],'Kể chuyện':['storytelling','story'],'Giới thiệu':['intro'],'So sánh':['compare','before after','versus'],'CTA':['call to action']};
const norm=s=>s.toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const sec=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:1})+' giây';
const EMPTY={me:{guest:true},clips:[],sources:[],favs:[],links:[],users:[],log:[]};
let lib=EMPTY,view='all',sel=new Set,only='',hit=()=>1,tt,token=localStorage.tk||'';
const BUILD=new URL(document.currentScript.src).searchParams.get('v')||'';
const STORE='clip-1',day=s=>s?new Date(s).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
const src=c=>lib.sources.find(s=>s.id===c.sourceId)||{};
const isFav=c=>lib.favs.includes(c.id);
const IN={all:c=>c.state==='Đã duyệt',fav:c=>c.state==='Đã duyệt'&&isFav(c),pending:c=>c.state==='Chờ duyệt',trash:c=>c.state==='Thùng rác'};
const inView=c=>IN[view](c);
const tagsOf=c=>[...c.transition,...c.motion,...c.purpose];
const fold=a=>a.map(x=>' '+norm(x)).join(' |');
const terms=c=>[...tagsOf(c),...tagsOf(c).flatMap(t=>ALIAS[t]||[]),...(c.transition.length?['chuyển cảnh']:[]),...CATS.filter(([,f])=>f(c)).map(([l])=>l)];
// Tìm và xếp hạng. Đúng cả cụm ở tên, tag, từ khóa đứng đầu; rồi cụm nằm trong mô tả; cuối cùng là clip có đủ từng từ, không cần liền nhau.
// Gõ đúng một tag nhiều từ như "chữ sau người" thì chỉ ra clip khớp cụm. Chỉ so từ đầu chữ để "ui" không dính "cuối".
function search(){
  const q=norm($('#q').value);if(!q)return()=>1;
  const words=q.split(' '),strict=words.length>1&&lib.clips.some(c=>inView(c)&&terms(c).some(t=>norm(t).startsWith(q)));
  const r=new Map(lib.clips.map(c=>{const top=fold([c.name||'',c.title,...terms(c),...(c.keywords||[])]),all=top+' |'+fold([c.detail||'',c.why,c.use,...c.how,src(c).title||'']);
    return [c,top.includes(' '+q)?3:all.includes(' '+q)?2:!strict&&words.every(w=>all.includes(' '+w))?1:0]}));
  return c=>r.get(c)}
const match=(c,skip)=>inView(c)&&(!only||c.sourceId===only)&&hit(c)&&CATS.every(([l,f])=>l===skip||!sel.has(l)||f(c));

// ===== Máy chủ =====
async function api(action,data={}){
  let j;try{const r=await fetch(window.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...data,action,token})});j=await r.json()}catch{throw Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')}
  if(j.ok)return j;
  if(j.code==='auth'&&token){await forget();gate('login',j.error)}else if(j.code==='must')gate('pass');
  throw Object.assign(Error(j.error),{code:j.code})}
function keep(){try{localStorage.lib=JSON.stringify(lib)}catch{}}
// Xóa sạch dữ liệu trên máy này, kể cả clip đã lưu đệm.
async function forget(){token='';lib=EMPTY;only='';sel.clear();view='all';$('#q').value='';localStorage.removeItem('tk');localStorage.removeItem('lib');localStorage.removeItem('seen');mem.forEach(u=>URL.revokeObjectURL(u));mem.clear();$('#dlg').close();$('#grid').replaceChildren();await caches.delete(STORE)}
async function refresh(quiet){
  const mine=token;try{const j=await api('boot',{rev:lib.rev});if(mine!==token)return;if(!j.same){lib=j;keep();render()}else if(!quiet)render();news();clean();pump()}
  catch(e){if(!quiet&&mine===token&&e.code!=='must')toast(e.message,['Thử lại',()=>refresh()])}}

// ===== File clip: bộ nhớ → bộ nhớ đệm của trình duyệt → máy chủ =====
const mem=new Map,flying=new Map,failed=new Map,key=(k,c)=>`${k}/${c.id}/${c.ver}${k==='p'&&c.cv?'-'+c.cv:''}`;let active=0;
const unpack=(s,t)=>new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:t});
async function files(kind,clips){
  const mine=token,store=await caches.open(STORE),need=[];
  await Promise.all(clips.map(async c=>{const k=key(kind,c);if(mem.has(k)||flying.has(k))return;const h=await store.match('/clip/'+k);if(h){const b=await h.blob();if(!mem.has(k)&&mine===token)mem.set(k,URL.createObjectURL(b))}else if(!flying.has(k)&&!mem.has(k))need.push(c)}));
  if(need.length){const p=api('files',{kind,ids:need.map(c=>c.id)}).then(async j=>{if(mine!==token)return;for(const f of j.files){const c=need.find(x=>x.id===f.id),k=key(kind,c),b=unpack(f.data,kind==='p'?'image/jpeg':'video/mp4');mem.set(k,URL.createObjectURL(b));try{await store.put('/clip/'+k,new Response(b))}catch{}}})
      .finally(()=>need.forEach(c=>{const k=key(kind,c);flying.delete(k);if(!mem.has(k))failed.set(k,(failed.get(k)||0)+1)}));
    need.forEach(c=>flying.set(key(kind,c),p))}
  await Promise.all(clips.map(c=>flying.get(key(kind,c))));if(kind==='p')paint();
  return mem.get(key(kind,clips[0]))}
const paint=()=>document.querySelectorAll('.shot[data-k]').forEach(s=>{const u=mem.get(s.dataset.k),i=s.firstChild;if(u&&i.src!==u){i.src=u;i.hidden=false}});
// Tải trước trong nền: ảnh bìa trước, rồi bản xem nhanh, theo đúng thứ tự đang hiện.
function pump(){
  if(document.hidden||$('#app').hidden)return;
  const shown=lib.clips.filter(c=>match(c)).sort((a,b)=>hit(b)-hit(a)),rest=lib.clips.filter(c=>!shown.includes(c)&&c.state!=='Thùng rác'),all=[...shown,...rest];
  const todo=k=>all.filter(c=>{const x=key(k,c);return !mem.has(x)&&!flying.has(x)&&!((failed.get(x)||0)>1)});
  const p=todo('p'),v=navigator.connection?.saveData?[]:todo('v'),left=all.filter(c=>!mem.has(key('v',c))).length;
  $('#load').textContent=v.length&&left?`Đang tải trước ${all.length-left}/${all.length} clip`:'';
  while(active<3){const kind=p.length?'p':'v',batch=(p.length?p:v).splice(0,p.length?12:4);if(!batch.length)return;active++;files(kind,batch).catch(()=>{}).finally(()=>{active--;pump()})}}
// Đổi ảnh bìa bằng khung hình đang dừng trên video.
async function cover(id,blob,undo){
  const store=await caches.open(STORE),find=()=>lib.clips.find(c=>c.id===id),old=await(await store.match('/clip/'+key('p',find())))?.blob();
  const data=await new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)}),{cv}=await api('cover',{id,data,undo}),c=find();if(!c)return;
  c.cv=cv;const k=key('p',c);mem.set(k,URL.createObjectURL(blob));await store.put('/clip/'+k,new Response(blob)).catch(()=>{});lib.rev='';keep();render();
  const v=$('#dlg video');if(v&&v.dataset.id===id)v.poster=mem.get(k);
  toast(undo?'Đã trả lại ảnh bìa cũ.':'Đã đổi ảnh bìa cho cả team.',...(old&&!undo?[['Hoàn tác',()=>cover(id,old,true).catch(e=>toast('Chưa trả lại được: '+e.message))]]:[]))}
function picker(c,v){
  const r=el('input',{type:'range',min:0,max:Math.max(0,v.duration-.02),step:.01,value:v.currentTime}),ok=el('button',{className:'main',textContent:'Dùng khung này'}),go=t=>{v.pause();v.currentTime=Math.min(Math.max(t,0),+r.max)},sync=()=>{r.value=v.currentTime};
  r.setAttribute('aria-label','Chọn khung hình');r.oninput=()=>go(+r.value);v.pause();v.addEventListener('seeked',sync);$('#dlg').scrollTop=0;
  const step=(l,d)=>el('button',{textContent:l,onclick:()=>go(v.currentTime+d/30)}),close=()=>{v.removeEventListener('seeked',sync);box.remove();v.play().catch(()=>{})};
  ok.onclick=async()=>{ok.disabled=true;ok.textContent='Đang lưu...';v.pause();try{if(v.seeking)await new Promise(f=>v.addEventListener('seeked',f,{once:true}));
    const k=Math.min(1,400/Math.min(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*k),h=Math.round(v.videoHeight*k),q=el('canvas',{width:w,height:h});q.getContext('2d').drawImage(v,0,0,w,h);
    const b=await new Promise(f=>q.toBlob(f,'image/jpeg',.86));if(!b)throw Error('Trình duyệt không lấy được khung hình');await cover(c.id,b);close()}catch(e){ok.disabled=false;ok.textContent='Dùng khung này';toast('Chưa đổi được: '+e.message)}};
  const box=el('div',{className:'pick'},el('p',{textContent:'Kéo đến khung hình muốn làm ảnh bìa. Chọn khung nét, không nhòe.'}),r,el('div',{className:'row'},step('Lùi 1 khung',-1),step('Tới 1 khung',1),ok,el('button',{textContent:'Hủy',onclick:close})));return box}
async function clean(){const ok=new Set(lib.clips.flatMap(c=>['p','v','f'].map(k=>'/clip/'+key(k,c)))),s=await caches.open(STORE);for(const r of await s.keys())if(!ok.has(decodeURIComponent(new URL(r.url).pathname)))await s.delete(r)}

// ===== Thư viện =====
function toast(m,...b){clearTimeout(tt);const t=$('#toast');t.replaceChildren(el('span',{textContent:m}),...b.map(([l,f])=>el('button',{textContent:l,onclick:()=>{t.hidden=true;f()}})));($('#dlg').open?$('#dlg'):document.body).append(t);t.hidden=false;tt=setTimeout(()=>t.hidden=true,b.length?9000:4500)}
async function copy(s,m){try{await navigator.clipboard.writeText(s);toast(m)}catch{toast('Trình duyệt chặn copy. Hãy bấm lại một lần nữa.')}}
async function fav(c){const on=!isFav(c),set=v=>{lib.favs=lib.favs.filter(x=>x!==c.id);if(v)lib.favs.push(c.id);lib.rev='';keep();render()};set(on);try{await api('fav',{id:c.id,on})}catch(e){if(token){set(!on);toast('Chưa lưu được: '+e.message)}}}
async function review(list,to,reason){list.forEach(c=>c.by=lib.me.name);const S={ok:'Đã duyệt',trash:'Thùng rác',pending:'Chờ duyệt'},old=list.map(c=>[c,c.state,c.reason]);list.forEach(c=>{c.state=S[to];if(reason!==undefined)c.reason=reason;if(to!=='trash')c.reason=''});lib.rev='';render();
  try{await api('review',{ids:list.map(c=>c.id),to,reason});keep();refresh(true);return true}catch(e){old.forEach(([c,s,r])=>{c.state=s;c.reason=r});render();if(token)toast('Chưa lưu được: '+e.message)}}
async function trash(c){const was=c.state;$('#dlg').close();if(!await review([c],'trash'))return;const why=r=>[r,async()=>{if(await review([c],'trash',r))toast('Đã ghi lý do: '+r)}];
  toast('Đã xóa khỏi thư viện của cả team. Vì sao?',why('Không đẹp'),why('Trùng kiểu'),why('Cắt chưa chuẩn'),['Hoàn tác',()=>review([c],was==='Đã duyệt'?'ok':'pending')])}
const approve=async list=>{if(await review(list,'ok'))toast(list.length>1?`Đã duyệt ${list.length} clip. Cả team xem được rồi.`:'Đã duyệt. Cả team xem được rồi.')};
function render(){
  const user=!lib.me.guest;hit=search();if(!user)view='all';
  const pick=(v,l,n)=>{const b=el('button',{className:'view',onclick:()=>{view=v;only='';render();pump()}},el('span',{textContent:l}),el('span',{textContent:n}));b.setAttribute('aria-pressed',view===v);return b};
  $('#views').replaceChildren(...[['all','Tất cả'],...(user?[['fav','Yêu thích'],['pending','Chờ duyệt'],['trash','Thùng rác']]:[])].map(([v,l])=>pick(v,l,lib.clips.filter(IN[v]).length)));
  $('#filters').replaceChildren(el('div',{className:'group'},...CATS.map(([l,f])=>{const b=el('button',{className:'tag',onclick:()=>{sel.has(l)?sel.delete(l):sel.add(l);render();pump()}},el('span',{textContent:l}),el('span',{textContent:lib.clips.filter(c=>f(c)&&match(c,l)).length}));b.setAttribute('aria-pressed',sel.has(l));return b})));
  const act=(l,f)=>el('button',{className:'view',textContent:l,onclick:f});
  const n=unseen(),log=act('Hoạt động',history);if(n)log.append(el('span',{className:'badge',textContent:n>99?'99+':n}));
  $('#who').replaceChildren(...(user?[log,el('p',{textContent:lib.me.name||''}),...(lib.me.owner?[act('Thành viên',members)]:[]),act('Kết nối máy',pair),act('Đổi mật khẩu',()=>gate('pass')),act('Đăng xuất',async()=>{await forget();enter()})]:[act('Đăng nhập',()=>gate('login'))]));
  const list=lib.clips.filter(c=>match(c)).sort((a,b)=>hit(b)-hit(a)),on=$('#q').value||sel.size||only;
  $('#count').textContent=list.length+' clip'+(only?' từ '+(lib.sources.find(s=>s.id===only)?.title||'video này'):'');$('#clear').hidden=!on;
  const k=$('#okall');k.hidden=!(view==='pending'&&list.length>1);k.textContent=`Duyệt cả ${list.length} clip`;k.onclick=()=>confirm(`Duyệt ${list.length} clip đang hiện để cả team xem được?`)&&approve(list);
  $('#grid').replaceChildren(...(list.length?list.map(card):[el('p',{className:'empty',textContent:on?'Không có clip nào khớp. Thử bỏ bớt bộ lọc hoặc tìm từ khác.':view==='trash'?'Thùng rác đang trống.':view==='pending'?'Không có clip nào chờ duyệt.':view==='fav'?'Chưa có clip yêu thích. Rê chuột vào clip rồi bấm Thích.':'Chưa có clip nào được duyệt.'})]));paint()}
function acts(c,done=()=>{}){const b=(l,f,k='')=>el('button',{className:k,textContent:l,onclick:()=>{done();f()}});if(lib.me.guest)return[];
  if(c.state==='Thùng rác')return[b('Khôi phục',()=>review([c],'pending'))];
  return[c.state==='Chờ duyệt'?b('Duyệt',()=>approve([c]),'main'):b(isFav(c)?'Bỏ thích':'Thích',()=>fav(c),isFav(c)?'fav':''),b('Xóa',()=>trash(c),'del')].filter(Boolean)}
function card(c){
  const info=[sec(c.duration),...c.transition,...c.motion].join(', '),bar=el('span',{className:'prog'}),shot=el('button',{className:'shot',onclick:()=>open(c)},el('img',{alt:'',hidden:true}),el('span',{className:'meta',textContent:info}),bar);
  shot.dataset.k=key('p',c);shot.setAttribute('aria-label',`Mở ${c.name}, ${info}`);let v,over=false;
  const play=async()=>{if(over)return;over=true;let u;try{u=await files('v',[c])}catch{return}if(!over||v||!u)return;v=el('video',{src:u,loop:true,playsInline:true,muted:true});v.ontimeupdate=()=>{if(v)bar.style.transform=`scaleX(${v.currentTime/(v.duration||1)})`};shot.firstChild.after(v);v.play().catch(()=>{})};
  const stop=()=>{over=false;if(!v)return;v.pause();v.remove();v=null;bar.style.transform=''};
  const e=el('article',{className:'card',onmouseenter:()=>matchMedia('(hover:hover)').matches&&play(),onmouseleave:stop},shot,isFav(c)&&el('span',{className:'star',textContent:'Thích'}),!lib.me.guest&&el('div',{className:'acts'},...acts(c)),el('h3',{textContent:c.name}));
  shot.onfocus=()=>shot.matches(':focus-visible')&&play();shot.onblur=stop;return e}
function show(...k){const d=$('#dlg');d.replaceChildren(...k);if(!d.open)d.showModal();d.scrollTop=0}
const x=()=>el('button',{className:'x',textContent:'Đóng',onclick:()=>$('#dlg').close()});
const link=(u,t)=>/^https:\/\//.test(u||'')?el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t||u}):document.createTextNode(t||u||'Không rõ');
function open(c){
  const s=src(c),d=$('#dlg'),v=el('video',{loop:true,controls:true,playsInline:true,muted:true,autoplay:true,poster:mem.get(key('p',c))||''}),st=el('p',{className:'dim',textContent:'Đang tải bản đủ nét...'}),H=(h,t)=>t?[el('h3',{textContent:h}),el('p',{textContent:t})]:[];
  let full;const alive=()=>v.isConnected;
  const save=el('button',{textContent:'Tải clip',disabled:true,onclick:()=>el('a',{href:full,download:c.id+'.mp4'}).click()});
  v.dataset.id=c.id;const pick=el('button',{textContent:'Sửa ảnh bìa',disabled:true,onclick:()=>{const o=$('#dlg .pick');if(!o)v.after(picker(c,v))}});
  files('v',[c]).then(u=>{if(u&&!full&&alive())v.src=u}).catch(()=>{});
  files('f',[c]).then(u=>{if(!u)throw 0;full=u;if(!alive())return;const t=v.currentTime,p=v.paused&&t>0;v.src=u;v.currentTime=t;if(!p)v.play().catch(()=>{});save.disabled=pick.disabled=false;st.textContent='Bản đủ nét, có tiếng. Bấm loa trên clip để nghe.'}).catch(()=>{st.textContent='Chưa tải được bản đủ nét, đang phát bản xem nhanh. Đóng rồi mở lại để thử.'});
  const ref=[`Dựng hiệu ứng tương tự clip mẫu "${c.name}" (id: ${c.id}, thư viện scene).`,c.title,'Trong clip: '+c.detail,'Cách dựng:',...c.how.map((h,i)=>`${i+1}. ${h}`),'','Nội dung cần dựng: '].join('\n');
  show(el('div',{className:'det'},el('div',{className:'left'},v),el('div',{className:'info'},x(),el('h2',{id:'dt',textContent:c.name}),el('p',{textContent:c.title}),el('p',{className:'dim',textContent:[sec(c.duration),...tagsOf(c)].join(', ')}),st,
    ...H('Trong clip có gì',c.detail),...H('Vì sao hay',c.why),...H('Dùng khi nào',c.use),el('h3',{textContent:'Cách dựng lại'}),el('ol',{},...c.how.map(h=>el('li',{textContent:h}))),...H('Từ khóa',(c.keywords||[]).join(', ')),
    el('h3',{textContent:'Nguồn'}),el('p',{},link(s.url,s.title),`, từ giây ${c.in.toLocaleString('vi-VN')} đến ${c.out.toLocaleString('vi-VN')}`),c.reason?el('p',{className:'dim',textContent:'Lý do xóa: '+c.reason}):null,c.by?el('p',{className:'dim',textContent:({'Đã duyệt':'Người duyệt: ','Thùng rác':'Người xóa: ','Chờ duyệt':'Người khôi phục: '})[c.state]+c.by}):null,
    el('div',{className:'row'},...acts(c,()=>d.close()),lib.me.guest?null:pick,el('button',{textContent:'Copy cho Claude',onclick:()=>copy(ref,'Đã copy. Dán vào Claude rồi viết tiếp nội dung cần dựng.')}),save))))}

// ===== Gửi link =====
const fresh=()=>lib.links.filter(l=>l.mine&&!l.seen&&(l.state==='Đã xử lý'||l.state==='Lỗi'));
function news(){const f=fresh(),n=$('#news'),ok=f.filter(l=>l.state==='Đã xử lý').length,bad=f.length-ok;n.hidden=!f.length;$('#send').replaceChildren('Gửi link',...(f.length?[el('span',{className:'badge',textContent:f.length})]:[]));
  if(f.length)n.replaceChildren(el('span',{textContent:[ok&&`${ok} link bạn gửi đã xử lý xong`,bad&&`${bad} link bị lỗi`].filter(Boolean).join(', ')+'.'}),el('button',{textContent:'Xem',onclick:links}))}
function links(){
  const url=el('textarea',{placeholder:'https://www.instagram.com/reel/...',required:true}),note=el('input',{maxLength:300,placeholder:'Ví dụ: thích đoạn chữ bay ở giây 5'}),out=el('div',{role:'status'}),b=el('button',{className:'main',textContent:'Gửi vào hàng đợi'}),list=el('ul',{className:'list'});
  const jump=id=>{$('#dlg').close();view=lib.clips.some(c=>c.sourceId===id&&c.state==='Đã duyệt')?'all':'pending';only=id;sel.clear();$('#q').value='';render();pump()},can=id=>id&&lib.clips.some(c=>c.sourceId===id&&(c.state==='Đã duyệt'||c.state==='Chờ duyệt'));
  const draw=()=>{list.replaceChildren(...(lib.links.length?lib.links.map(l=>{
      const hint=l.state==='Đã xử lý'&&!can(l.sourceId)?' (clip đang chờ duyệt)':'';
      return el('li',{},el('div',{},el('p',{},link(l.url)),el('p',{className:'dim',textContent:[l.mine?'Bạn gửi':l.by+' gửi',day(l.at),l.note].filter(Boolean).join(', ')}),el('p',{className:l.state==='Lỗi'?'err':'',textContent:l.state+(l.worker?': '+l.worker+' đang làm':'')+hint+(l.result?': '+l.result:'')})),
        el('div',{className:'row'},can(l.sourceId)&&el('button',{textContent:'Xem clip',onclick:()=>jump(l.sourceId)}),l.state==='Lỗi'&&el('button',{textContent:'Thử lại',onclick:async e=>{e.target.disabled=true;try{await api('link.set',{id:l.id,to:'wait'});await refresh(true);draw()}catch(x){toast(x.message);e.target.disabled=false}}})))}):[el('li',{},el('p',{className:'dim',textContent:'Chưa có link nào.'}))]))};
  const f=el('form',{className:'f',onsubmit:async e=>{e.preventDefault();b.disabled=true;out.replaceChildren();const bad=[];let sent=0;
    for(const u of [...new Set(url.value.split(/\s+/).filter(Boolean))]){b.textContent='Đang gửi...';const say=(m,k)=>out.append(el('p',{},m,k||null));
      try{const r=await api('link.add',{url:u,note:note.value});
        if(r.dup==='library')say(`Video này đã có trong thư viện: ${r.title}${r.count?`, ${r.count} clip. `:r.pending?', đang chờ duyệt. ':', nhưng không còn clip nào được giữ lại. '}`,can(r.sourceId)&&el('button',{type:'button',textContent:'Xem clip',onclick:()=>jump(r.sourceId)}));
        else if(r.dup)say(r.by?`${r.by} đã gửi link này rồi (${r.state.toLowerCase()}).`:`Bạn đã gửi link này rồi (${r.state.toLowerCase()}).`);
        else sent++}catch(x){if(!token)return;bad.push(u);out.append(el('p',{className:'err',textContent:`${u}: ${x.message}`}))}}
    url.value=bad.join('\n');if(sent){note.value='';out.prepend(el('p',{textContent:`Đã gửi ${sent} link. Khi xử lý xong, web sẽ báo cho bạn ở đây.`}));await refresh(true);draw()}b.disabled=false;b.textContent='Gửi vào hàng đợi'}},
    el('label',{},'Link video công khai, mỗi dòng một link',url),el('label',{},'Ghi chú (không bắt buộc)',note),b,out);
  show(el('div',{className:'pan'},x(),el('h2',{id:'dt',textContent:'Gửi link video'}),f,el('h3',{textContent:'Hàng đợi của cả team'}),list));draw();
  const s=fresh().map(l=>l.id);if(s.length){lib.links.forEach(l=>{if(s.includes(l.id))l.seen=true});lib.rev='';keep();news();api('link.seen',{ids:s}).catch(()=>{})}}

// ===== Hoạt động: ai làm gì, mới nhất ở trên =====
const unseen=()=>localStorage.seen?lib.log.filter(x=>!x.mine&&x.at>localStorage.seen).length:0;
function history(){
  const since=localStorage.seen||'';if(lib.log[0])localStorage.seen=lib.log[0].at;
  const row=x=>{const c=x.clip&&lib.clips.find(c=>c.id===x.clip);return el('li',{},el('div',{},el('p',{},el('b',{textContent:x.mine?'Bạn':x.by}),' '+x.act[0].toLowerCase()+x.act.slice(1)+(x.what?': ':''),link(/^https:/.test(x.what)?x.what:'',x.what||' ')),el('p',{className:'dim',textContent:[day(x.at),x.note].filter(Boolean).join(', ')})),
    el('div',{className:'row'},!x.mine&&since&&x.at>since&&el('span',{className:'badge',textContent:'Mới'}),c&&el('button',{textContent:'Xem clip',onclick:()=>open(c)})))};
  show(el('div',{className:'pan'},x(),el('h2',{id:'dt',textContent:'Hoạt động của team'}),el('ul',{className:'list'},...(lib.log.length?lib.log.map(row):[el('li',{},el('p',{className:'dim',textContent:'Chưa có hoạt động nào.'}))]))));render()}

// ===== Kết nối máy để tự xử lý link bằng Claude =====
const setup=code=>`Cài bộ xử lý link Thư viện scene trên máy này giúp tôi, làm hết từ đầu đến cuối.
1. Tìm file bo-xu-ly.zip tôi vừa kéo vào chat. Không đọc được file đính kèm thì tìm trong thư mục Downloads và Desktop.
2. Giải nén để có thư mục bo-xu-ly nằm ngay trong thư mục người dùng của tôi (Windows: %USERPROFILE%\\bo-xu-ly), không đặt trong OneDrive. Nếu đã có thư mục này thì chỉ ghi đè file của bộ công cụ, giữ nguyên ket-noi.json và lam-viec.
3. Đọc CLAUDE.md trong thư mục đó và làm theo phần "Cài trọn gói". Tôi đồng ý cho cài Node, ffmpeg và yt-dlp nếu máy còn thiếu.
4. Mã kết nối của tôi: ${code}
5. Xong thì báo ngắn gọn, cho tôi xem hàng đợi rồi hỏi tôi muốn làm link nào.`;
function pair(){
  const out=el('div'),b=el('button',{className:'main',textContent:'Tạo câu lệnh cài đặt',onclick:async()=>{b.disabled=true;try{const {code}=await api('pair.new'),msg=setup(code);
      out.replaceChildren(el('pre',{className:'cmd',textContent:msg}),el('button',{className:'main',textContent:'Copy câu lệnh',onclick:()=>copy(msg,'Đã copy. Dán vào Claude Code cùng file bo-xu-ly.zip.')}),el('p',{className:'dim',textContent:'Trong câu có mã kết nối riêng của bạn: dùng một lần, hết hạn sau 30 phút. Đừng gửi cho người khác.'}))}catch(e){if(token)toast(e.message)}b.disabled=false}}),
    off=el('button',{className:'del',textContent:'Ngắt mọi máy của tôi',onclick:async()=>{if(!confirm('Ngắt mọi máy đã kết nối bằng tài khoản của bạn?'))return;off.disabled=true;try{await api('pair.off');out.replaceChildren();toast('Đã ngắt. Muốn dùng lại thì tạo câu lệnh mới.')}catch(e){if(token)toast(e.message)}off.disabled=false}});
  show(el('div',{className:'pan'},x(),el('h2',{id:'dt',textContent:'Kết nối máy'}),el('p',{textContent:'Để Claude trên máy bạn nhận link trong hàng đợi, cắt clip và đưa lên đây dưới tên bạn.'}),
    el('ol',{},...['Bấm tạo câu lệnh rồi copy.','Mở Claude Code, kéo file bo-xu-ly.zip vào ô chat.','Dán câu lệnh và gửi. Claude tự làm phần còn lại.'].map(t=>el('li',{textContent:t}))),el('div',{className:'row'},b,off),out))}

// ===== Thành viên (chủ web) =====
function members(){
  const user=el('input',{required:true,autocapitalize:'none',autocomplete:'off',spellcheck:false,placeholder:'vd: linh.nguyen'}),name=el('input',{required:true,maxLength:40,autocomplete:'off',placeholder:'vd: Linh'}),b=el('button',{className:'main',textContent:'Cấp tài khoản'}),err=el('p',{className:'err',role:'alert'}),out=el('div'),list=el('ul',{className:'list'});
  const give=r=>out.replaceChildren(el('h3',{textContent:'Mật khẩu tạm của '+r.user}),el('p',{className:'pass',textContent:r.pass}),el('p',{className:'dim',textContent:'Chỉ hiện một lần. Gửi riêng cho người này. Lần đầu đăng nhập, web bắt đổi sang mật khẩu mới.'}),el('button',{textContent:'Copy lời nhắn',onclick:()=>copy(`Thư viện scene: ${location.origin+location.pathname}\nTên đăng nhập: ${r.user}\nMật khẩu tạm: ${r.pass}`,'Đã copy.')}));
  const run=async(btn,f)=>{btn.disabled=true;err.textContent='';try{await f();await refresh(true);draw()}catch(e){err.textContent=e.message}btn.disabled=false};
  const draw=()=>list.replaceChildren(...(lib.users||[]).map(u=>el('li',{},el('div',{},el('p',{textContent:u.name}),el('p',{className:'dim',textContent:[u.user,u.owner?'chủ web':u.on?(u.must?'chưa đổi mật khẩu tạm':'đang dùng'):'đã khóa'].join(', ')})),u.owner?null:el('div',{className:'row'},el('button',{textContent:'Cấp lại mật khẩu',onclick:e=>confirm(`Cấp mật khẩu mới cho ${u.name}? Mật khẩu cũ hết dùng được.`)&&run(e.target,async()=>give(await api('user.reset',{user:u.user})))}),el('button',{className:u.on?'del':'',textContent:u.on?'Khóa':'Mở khóa',onclick:e=>(!u.on||confirm(`Khóa tài khoản ${u.name}? Người này sẽ bị đăng xuất.`))&&run(e.target,()=>api('user.state',{user:u.user,on:!u.on}))})))));
  show(el('div',{className:'pan'},x(),el('h2',{id:'dt',textContent:'Thành viên'}),el('form',{className:'f',onsubmit:e=>{e.preventDefault();run(b,async()=>{give(await api('user.add',{user:user.value,name:name.value}));user.value=name.value=''})}},el('label',{},'Tên hiển thị',name),el('label',{},'Tên đăng nhập, viết thường không dấu',user),b,err),out,el('h3',{textContent:'Đang có'}),list,el('p',{className:'dim'},link(lib.sheet,'Mở Google Sheet quản lý'))));draw()}

// ===== Đăng nhập, tạo tài khoản chủ, đổi mật khẩu =====
async function gate(kind,msg){
  $('#dlg').close();$('#app').hidden=true;const g=$('#gate');g.hidden=false;
  const I=(l,p)=>{const i=el('input',{required:true,...p});return[el('label',{},l,i),i]},err=el('p',{className:'err',role:'alert',textContent:msg||''});
  const user=I('Tên đăng nhập',{name:'username',autocomplete:'username',autocapitalize:'none',spellcheck:false}),pass=I('Mật khẩu',{type:'password',autocomplete:'current-password'}),n1=I('Mật khẩu mới, ít nhất 8 ký tự',{type:'password',autocomplete:'new-password',minLength:8}),n2=I('Nhập lại mật khẩu mới',{type:'password',autocomplete:'new-password'}),code=I('Mã tạo tài khoản chủ',{autocomplete:'off',spellcheck:false}),name=I('Tên hiển thị',{autocomplete:'name',maxLength:40});
  const K={login:['Thư viện scene','Đăng nhập',[user,pass],()=>api('login',{user:user[1].value,pass:pass[1].value})],
    first:['Tạo tài khoản chủ','Tạo tài khoản',[code,name,user,n1,n2],()=>api('firstRun',{code:code[1].value,name:name[1].value,user:user[1].value,pass:n1[1].value})],
    pass:['Đổi mật khẩu','Lưu mật khẩu',[pass,n1,n2],()=>api('changePass',{old:pass[1].value,pass:n1[1].value})]}[kind];
  if(kind==='pass')pass[0].firstChild.textContent='Mật khẩu hiện tại (hoặc mật khẩu tạm)';
  const b=el('button',{className:'main',textContent:K[1]}),stay=kind!=='pass'||lib.me.user&&!lib.me.must,back=el('button',{type:'button',className:'link',textContent:kind!=='pass'?'Xem không cần đăng nhập':stay?'Quay lại':'Đăng xuất',onclick:async()=>{if(!stay)await forget();enter()}});
  g.replaceChildren(el('form',{className:'f',onsubmit:async e=>{e.preventDefault();err.textContent='';if(K[2].includes(n2)&&n1[1].value!==n2[1].value){err.textContent='Hai lần nhập mật khẩu mới chưa giống nhau';return}b.disabled=true;b.textContent='Chờ chút...';
    try{const r=await K[3]();token=r.token;localStorage.tk=token;if(r.me.must){lib={...EMPTY,me:r.me};gate('pass')}else{if(lib.me.user!==r.me.user)lib={...EMPTY,me:r.me};enter();if(kind==='pass')toast('Đã đổi mật khẩu.')}}catch(x){if(b.isConnected){err.textContent=x.message;b.disabled=false;b.textContent=K[1]}}}},el('h1',{textContent:K[0]}),kind==='pass'&&lib.me.must&&el('p',{textContent:'Đây là lần đầu bạn đăng nhập. Đặt mật khẩu riêng để tiếp tục.'}),...K[2].map(f=>f[0]),err,b,back));K[2][0][1].focus();
  if(kind==='login'&&!msg)api('status').then(s=>{if(s.firstRun&&!token&&!g.hidden)gate('first')}).catch(()=>{})}
function enter(){$('#gate').hidden=true;$('#gate').replaceChildren();$('#app').hidden=false;render();if(!lib.clips.length)$('#grid').replaceChildren(el('p',{className:'empty',textContent:'Đang mở thư viện...'}));refresh()}

// GitHub cho trình duyệt giữ bản cũ 10 phút, nên tự hỏi xem có bản mới không. Đang không làm gì thì tự tải lại.
async function newer(first){
  if(!BUILD)return;try{const r=await fetch('version.txt?'+Date.now(),{cache:'no-store'}),v=r.ok?(await r.text()).trim():'';if(!v||v===BUILD||sessionStorage.upd===v)return;
    const go=()=>{sessionStorage.upd=v;location.replace(location.pathname+'?v='+v)};if(first)go();else toast('Web vừa có bản mới.',['Tải lại',go])}catch{}}
$('#dlg').onclose=()=>{if($('#dlg').open)return;const t=$('#toast');document.body.append(t);$('#dlg').replaceChildren()};$('#dlg').onclick=e=>{if(e.target===$('#dlg'))$('#dlg').close()};
let qt;$('#q').oninput=()=>{render();clearTimeout(qt);qt=setTimeout(pump,400)};$('#clear').onclick=()=>{$('#q').value='';sel.clear();only='';render();pump()};$('#send').onclick=()=>lib.me.guest?gate('login','Đăng nhập để gửi link vào thư viện.'):links();
const awake=()=>{if(!document.hidden&&!$('#app').hidden){refresh(true);newer()}};document.addEventListener('visibilitychange',awake);setInterval(awake,120000);
// Chưa đăng nhập vẫn xem được clip đã duyệt.
try{const l=JSON.parse(localStorage.lib);if(l&&l.log&&!l.me.guest===!!token)lib=l}catch{}
enter();newer(true);
