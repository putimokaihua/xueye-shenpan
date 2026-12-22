'use strict'
const headers={menu:'旅途菜单',items:'线索证物',cast:'人物档案',endings:'结局荣誉',book:'作品介绍',save:'保存进度',load:'读取存档',chapters:'章节回溯',options:'游戏设置',history:'对白回顾'}
const albums={items:'CASE FILES',cast:'PASSENGERS',endings:'EPILOGUES',book:'THE NOVEL',chapters:'CHAPTERS',history:'TRANSCRIPT',menu:'ON BOARD',save:'SAVE',load:'LOAD',options:'PREFERENCES'}
const pMusic={cast:()=>db.ball?'ballroom':'station',items:()=>'search',book:()=>'library',endings:()=>'ballroom',chapters:()=>'lounge'}
let filter='全部',selection,returnToMenu=false
const archiveStory=()=>view==='story'&&!!s
function archiveTruth(){return Boolean(archiveStory()?s.flags.wig:db.wig)}
function archiveDetail(id){
 if(!archiveStory())return db.details.includes(id)
 // A chapter checkpoint retains the discoveries of the route used to enter it.
 if(Array.isArray(s.details))return s.details.includes(id)
 return [...s.past,s].some(x=>scenes[x.id]?.lines[x.i]?.[2]?.info===id)
}
function visibleEvidence(){return archiveStory()?s.clues:db.finds}
function unmountRoster(){if(page==='cast'&&typeof disposeCastSpace==='function')disposeCastSpace()}
function closePanel(resume=true){
 if($panel.hidden)return
 unmountRoster()
 page='';$panel.hidden=true;$panel.innerHTML='';$stage.inert=false;returnToMenu=false
 if(!resume)return
 Sound.scene(view==='home'?'home':sc().music)
 if(view==='story'){
 if(s.mode==='timing')timing()
 if(s.mode!=='end')storyHud()
 }else home()
}
function tab(id,label,on){return btn(id,label,'',on?'tab chosen':'tab')}
function openPage(k,sel=null){
 if(!Object.hasOwn(headers,k))return
 unmountRoster()
 if($panel.hidden){halt();if(finishType)finishType();$panel.hidden=false;$stage.inert=true}
 if(k!==page){filter='全部';returnToMenu=k!=='menu'&&(returnToMenu||page==='menu')}
 selection=sel;page=k
 if(pMusic[k])Sound.scene(pMusic[k]())
 else Sound.scene(view==='story'?sc().music:'home')
 let bg={cast:db.ball?'ball':'station',book:'hotel',endings:'wine',items:'night',chapters:'hall',menu:'diner'}[page]||'snow'
 $panel.className='archive '+k;$panel.style.backgroundImage='url("'+art(bg)+'")'
 $panel.innerHTML='<header class="ph"><h2>'+headers[k]+'</h2><span class="en">'+albums[k]+'</span><div class="tabs" id="tabs"></div>'+btn('close',returnToMenu?'菜单':'返回','cross','back')+'</header><div id="content"></div>'
 ;({cast:roster,book:library,items:items,endings:honours,menu:menu,load:slots,save:slots,history:historyPage,options:options,chapters:chapters})[k]()
}
function menu(){
 const options=[['save','save'],['load','load'],['history','log'],['chapters','time'],['items','clue'],['cast','user'],['endings','prize'],['book','book'],['options','settings']]
 el('#content').innerHTML='<div class="menubox"><div class="menulist">'+options.map(([k,i])=>btn('page:'+k,headers[k],i)).join('')+'</div><div class="row">'+btn('undo','上个选择','time','plain')+btn('home','返回标题','home','plain')+btn('close','继续游戏','play','gold')+'</div></div>'
}
function roster(){
 el('#tabs').innerHTML=tab('map:station','锡尔凯吉车站',!db.ball)+tab('map:ball','舞会',db.ball)
 showCastSpace()
}
function itemImg(k,caption=true){
 const im=EVIDENCE[k][4], marks={watch:'01 : 15',silk:'H',ash:'… AISY ARMS …'}
 return typeof im==='number'?'<div class="prop" style="background-position:'+(im%4*100/3)+'% '+(Math.floor(im/4)*100/3)+'%">'+(caption&&marks[k]?'<span>'+marks[k]+'</span>':'')+'</div>':'<img class="snippet" src="'+art(im)+'" alt="">'
}
function items(){
 el('#tabs').innerHTML=['全部','证物','疑点','笔录'].map(k=>tab('filter:'+k,k,k===filter)).join('')
 let ids=keys(EVIDENCE).filter(k=>filter==='全部'||EVIDENCE[k][1]===filter)
 const visible=visibleEvidence()
 if(!selection||!ids.includes(selection))selection=ids.find(k=>visible.includes(k))||ids[0]
 el('#content').innerHTML='<div class="folio"><aside><h4>'+(archiveStory()?'本次调查':'累计收录')+'　'+visible.length+' / '+keys(EVIDENCE).length+'</h4>'+ids.map(k=>{
 let taken=visible.includes(k)
 return '<button data-do="item:'+k+'" class="entry '+(selection===k?'chosen':'')+'">'+(taken?itemImg(k,false):icon('lock'))+'<span>'+(taken?EVIDENCE[k][0]:'尚未发现')+'</span><small>'+EVIDENCE[k][1]+'</small></button>'
 }).join('')+'</aside><section class="object" id="desc"></section></div>'
 describe(selection)
}
function describe(k){
 let [name,type,place,description]=EVIDENCE[k],taken=visibleEvidence().includes(k)
 const both=['pistol','police']
 const compare=both.includes(k)&&both.every(id=>visibleEvidence().includes(id))
 el('#desc').classList.toggle('compare',compare)
 el('#desc').innerHTML=(taken?itemImg(k):'<div class="locked">'+icon('lock')+'</div>')+'<article><small>'+type+'　 /　'+(taken?place:'待调查')+'</small><h2>'+(taken?name:'未知记录')+'</h2><p>'+(taken?description:archiveStory()?'这页还空着。现场勘查和问话都可能留下新记录。往次旅程的收藏可从标题画面查看。':'探案时发现的证物和笔录会保存在这里。')+'</p>'+(taken?'<div class="caption">'+(archiveStory()?'本次旅程已发现':'已收入收藏')+'　·　插画为手记示意</div>':'')+'</article>'
 if(compare){
  el('#desc>.snippet').remove()
  el('#desc').insertAdjacentHTML('afterbegin','<div class="twoWeapons">'+both.map(id=>'<button data-do="item:'+id+'" aria-pressed="'+(id===k)+'">'+itemImg(id,false)+'<span>'+EVIDENCE[id][0]+'</span></button>').join('')+'</div>')
 }
 el('#desc').scrollTop=0
 markChosen('item:'+k)
}
function markChosen(k){qa('#panel aside button').forEach(b=>{const chosen=b.dataset.do===k;b.classList.toggle('chosen',chosen);b.setAttribute('aria-current',String(chosen))})}
function lateEnding(id){return /^(G0[1-6]|B0[4-6])$/.test(id)}
function canReview(id){return db.wins.includes(id)&&(!archiveStory()||archiveTruth()||!lateEnding(id))}
function honours(){
 const win=db.wins
 el('#tabs').innerHTML='<small>已抵达　'+win.length+' / '+ENDINGS.length+'</small>'
 el('#content').innerHTML='<div class="achieve">'+ENDINGS.map(e=>{
  const lit=canReview(e.id)
  return '<button data-do="end:'+e.id+'" class="award '+(lit?'lit':'')+'"><div '+(lit?'style="background-image:url('+art(e.id)+')"':'')+'>'+(lit?'':icon('lock'))+'</div><span><b>'+e.id+'</b>'+(lit?e.name:win.includes(e.id)?'已封存':'未解锁')+'</span></button>'
 }).join('')+'</div><footer class="medals">'+
 [[win.length>=1,'初次落笔'],[db.finds.length===keys(EVIDENCE).length,'滴水不漏'],[db.details.length===people.length,'无人成谜'],[db.wig,'听完终幕'],[win.length===ENDINGS.length,'所有的答案']].map(([on,name])=>'<span class="'+(on?'lit':'')+'">'+icon('prize')+name+'</span>').join('')+'</footer>'
}
function ending(id){
 const e=ENDINGS.find(e=>e.id===id)
 if(!e)return
 const won=canReview(id)
 const route=won?'<p>'+safe(e.result)+'</p><blockquote>'+safe(e.line)+'</blockquote><details><summary>回看抵达条件</summary><p>'+safe(e.when)+'</p></details>':
 db.wins.includes(id)?'<p>本次旅程尚未揭案。可从标题画面重温已收录的尾声。</p>':
 '<details><summary>查看路线提示</summary><p>'+safe(e.hint||'留心较早的选择，再从章节回溯中试一条分支。')+'</p></details>'
 dlg.className='epilogue'
 dlg.innerHTML=(won?'<button class="cgPreview" data-do="enlarge:'+id+'" aria-label="放大结局插画"><img src="'+art(id)+'" alt="'+safe(e.name)+'">'+icon('search')+'</button>':'')+'<small>'+id+'　·　'+(id[0]==='G'?'晨光':'长夜')+'</small><h3>'+(won?safe(e.name):db.wins.includes(id)?'已封存':'尚未抵达')+'</h3>'+route+'<div class="row">'+btn('cancel','关闭','','plain')+(won?btn('replay:'+id,'重温尾声','play','gold'):'')+'</div>'
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function reviewPrint(id){
 if(!canReview(id))return
 dlg.className='archive-print'
 dlg.innerHTML='<button data-do="end:'+id+'" aria-label="返回结局详情"><img src="'+art(id)+'" alt="'+safe(ENDINGS.find(e=>e.id===id).name)+'"><span>返回详情</span></button>'
 dlg.querySelector('button').focus()
}
const bookKey=i=>i===BOOK.length?'music':String(i)
const bookTitle=i=>i===BOOK.length?'配乐与制作':BOOK[i].title
const folioNo=i=>String(i+1).padStart(2,'0')
function library(){
 const labels={0:'作品与作者',3:'写作背景与阅读',7:'版本与改编'}
 const contents=Array.from({length:BOOK.length+1},(_,i)=>(labels[i]?'<h3>'+labels[i]+'</h3>':'')+
  '<button class="entry" data-do="book:'+bookKey(i)+'"><b>'+folioNo(i)+'</b><span>'+safe(bookTitle(i))+'</span></button>').join('')
 el('#content').innerHTML='<div class="folio library"><aside aria-label="目录">'+contents+'</aside><section id="article" tabindex="0" aria-label="正文"></section></div>'
 bookArticle(selection??0)
}
function external(url,t){return '<a target="_blank" rel="noopener noreferrer" href="'+safe(url)+'">'+safe(t)+'</a>'}
function bookFacts(facts){return !facts?'':'<dl>'+facts.map(([k,v])=>'<div><dt>'+safe(k)+'</dt><dd>'+safe(v)+'</dd></div>').join('')+'</dl>'}
function bookCredits(){
 const roles=[['原著','阿加莎·克里斯蒂'],['剧本改编','陈匡时'],['人物与插图','原版素材与 AI 辅助绘制'],['场景','以原作插图和道具为基础，用 CSS 3D 构建互动空间。']]
 return bookFacts(roles)+'<h3>字体</h3><p>对话使用霞鹜文楷（LXGW WenKai TC）字形子集。'+external('fonts/LXGW-OFL.txt','文楷许可')+'<br>XIII Serif Bold 取自 Noto Serif SC 字形子集。'+external('fonts/source.txt','字体说明')+'　'+external('fonts/OFL.txt','SIL OFL 1.1')+'</p>'+
 '<h3>配乐与音效</h3><ul class="tracklist">'+Sound.credits.map(t=>'<li>'+external(t.url,t.title)+'<span>'+safe(t.info)+'</span></li>').join('')+'</ul><footer>'+external('audio/credits.txt','完整音频说明')+'</footer>'
}
function bookArticle(key){
 const i=key==='music'?BOOK.length:+key,b=BOOK[i],e=el('#article')
 if(!b&&key!=='music')return
 selection=bookKey(i)
 const title='<header><small>第 '+folioNo(i)+' 节　/　共 '+(BOOK.length+1)+' 节</small><h2>'+safe(bookTitle(i))+'</h2></header>'
 const body=!b?bookCredits():
 '<p class="summary">'+safe(b.lead)+'</p>'+bookFacts(b.facts)+
 b.paragraphs.map(([h,t])=>'<h3>'+safe(h)+'</h3><p>'+safe(t)+'</p>').join('')+
 (b.after&&archiveTruth()?'<details class="reread"><summary>终幕后重读</summary><p>'+safe(b.after)+'</p></details>':'')+
 '<footer><h3>参考资料</h3>'+(b.note?'<p>'+safe(b.note)+'</p>':'')+
 '<p>正文可离线阅读。以下链接需联网，原文可能涉及结局。</p><ul>'+b.links.map(l=>'<li>'+external(l.url,l.title)+(l.url.includes('agathachristie.com/')?'<span>阿加莎·克里斯蒂官网</span>':'')+'</li>').join('')+'</ul></footer>'
 const link=(idx,prev)=>'<button data-do="book:'+bookKey(idx)+'"><small>'+(prev?'上一节':'下一节')+'</small><span>'+safe(bookTitle(idx))+'</span></button>'
 e.innerHTML='<article>'+title+body+'<nav>'+(i>0?link(i-1,true):'<span></span>')+(i<BOOK.length?link(i+1,false):'<span></span>')+'</nav></article>'
 e.scrollTop=0
 markChosen('book:'+selection)
 const chosen=el('.library .entry.chosen')
 if(chosen)chosen.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
const dateLabel=x=>new Date(x).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
function slots(){
 const saving=page==='save'
 el('#tabs').innerHTML=(archiveStory()?tab('page:save','存档',saving):'')+tab('page:load','读档',!saving)
 el('#content').innerHTML='<div class="slotgrid">'+Array.from({length:9},(_,i)=>{
 let x=i?db.slots[i]:db.auto,o=x?scenes[x.id]:null
 return '<button class="slot" data-do="slot:'+i+'" '+(i===0&&saving||!x&&!saving?'disabled':'')+'>'+(o?'<img src="'+art(o.bg)+'" alt="">':'<span class="empty">＋</span>')+'<div><small>'+(i?'存档 0'+i:'自动存档')+'</small><h4>'+(o?titleOf(x):'空位')+'</h4>'+(o?'<small>'+dateLabel(x.time)+' · '+(x.i+1)+' / '+o.lines.length+'</small>':'')+'</div></button>'}).join('')+'</div><footer class="storage">'+(storageOK?'进度保存在此浏览器':'本机存储不可用，请导出备份')+'　'+btn('export','导出进度','save')+btn('import','导入进度','load')+'</footer>'
}
function slot(i){
 const old=i?db.slots[i]:db.auto
 if(page==='save'){
 if(view==='home'||!s||!i)return toast('请先开始探案')
 function save(){db.slots[i]=clone({...s,time:Date.now()});store();Sound.fx('save');slots();toast(storageOK?'已保存至 0'+i:'请导出进度')}
 if(old)ask('覆盖存档？','原位置的「'+titleOf(old)+'」将被替换。',save,'覆盖')
 else save()
 }else if(old)ask('读取这段旅程？','将从「'+titleOf(old)+'」继续。当前自动存档会随之更新。',()=>start(old),'读取')
}
function chapters(){
 el('#content').innerHTML='<div class="chaptergrid">'+chapterIds.map((id,i)=>{
 const x=db.points[id]
 return '<button data-do="chapter:'+id+'" '+(!x?'disabled':'')+' class="checkpoint" '+(x?'style="background-image:linear-gradient(90deg,#03131bee,#06172144),url('+art(scenes[id].bg)+')"':'')+'>'+(x?icon('time')+scenes[id].title:icon('lock')+'尚未抵达')+'</button>'}).join('')+'</div><footer class="caption">从最近一次到达该场景时的选择重新出发，收藏不会丢失。</footer>'
}
function historyPage(){
 el('#content').innerHTML='<div class="logtext">'+[...s.past,s].map((x,i)=>{
 const a=scenes[x.id].lines[x.i]
 return '<button data-do="past:'+i+'" '+(i===s.past.length?'disabled':'')+'><strong>'+safe(nSpeaker(a[0],x))+'</strong><span>'+safe(a[1])+'</span>'+icon('time')+'</button>'}).join('')+'</div><footer class="caption">点击之前的对白，即可回到当时的场景。</footer>'
 const list=el('.logtext');list.scrollTop=list.scrollHeight
}
function options(){
 let ranges=[['music','背景音乐',0,100,1,Math.round(db.music*100)],['sfx','环境与音效',0,100,1,Math.round(db.sfx*100)],['speed','逐字间隔',0,70,1,db.speed],['interval','自动翻页间隔',1,6,.1,db.interval]]
 el('#content').innerHTML='<div class="preferences">'+ranges.map(([k,n,a,b,c,v])=>'<label><span>'+n+'</span><input data-set="'+k+'" type="range" min="'+a+'" max="'+b+'" step="'+c+'" value="'+v+'"><output>'+v+unit(k)+'</output></label>').join('')+'<div class="row">'+btn('mute',db.muted?'恢复声音':'关闭声音',db.muted?'mute':'sound','plain')+btn('full','全屏','full','plain')+btn('credits','制作名单','book','plain')+'</div><p>轻触画面或按空格翻页。数字键选择，Esc 返回，S 存档，L 读档。快进仅跳过已读对白。可在存档页导出进度，换设备后再导入。</p></div>'
}
const unit=k=>k==='interval'?' 秒':k==='speed'?' ms':'%'
$panel.oninput=e=>{
 const t=e.target,k=t.dataset.set;if(!k)return
 db[k]=+t.value/(unit(k)==='%'?100:1);t.nextElementSibling.textContent=t.value+unit(k);sound();store()
}
const backupFormat='orient-express.2'
function exportFile(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({format:backupFormat,progress:db})],{type:'application/json'}))
 link.download='东方快车谋杀案-雪夜审判-进度.json'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function readProgress(n){
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const unique=(a,p)=>Array.isArray(a)&&a.every(k=>typeof k==='string'&&p(k))&&new Set(a).size===a.length
 const known=k=>people.includes(k),clue=k=>Object.hasOwn(EVIDENCE,k)
 const check=ok=>{if(!ok)throw Error('bad progress')}
 function state(x,past=false){
  check(object(x)&&typeof x.id==='string'&&Object.hasOwn(scenes,x.id))
  const scene=scenes[x.id]
  check(Number.isInteger(x.i)&&!!scene.lines[x.i]&&object(x.flags))
  check(['read','choose','timing','room','wallet','end'].includes(x.mode))
  if(x.mode!=='read')check(x.i===scene.lines.length-1)
  if(x.mode==='end'||x.replay)check(scene.ending)
  if(['room','wallet','timing'].includes(x.mode))check(scene.mode===x.mode)
  if(x.mode==='choose')check(scene.choices?.some(c=>!c.when||c.when(x)))
  check(unique(x.clues,clue)&&unique(x.found,k=>['window','watch','water','silk','paper'].includes(k)))
  check(x.details===undefined||unique(x.details,known))
  check(Number.isInteger(x.round)&&x.round>=0&&x.round<=2&&Number.isInteger(x.hits)&&x.hits>=0&&x.hits<=x.round)
  check(x.time===undefined||Number.isFinite(x.time))
  if(x.past!==undefined){check(!past&&Array.isArray(x.past));x.past.forEach(y=>state(y,true))}
 }
 check(object(n)&&object(n.points)&&object(n.slots))
 check(unique(n.wins,k=>ENDINGS.some(e=>e.id===k))&&unique(n.finds,clue)&&unique(n.details,known)&&unique(n.seen,known)&&unique(n.read,k=>k.length<128))
 for(const [k,low,high] of [['speed',0,70],['interval',1,6],['music',0,1],['sfx',0,1]])check(Number.isFinite(n[k])&&n[k]>=low&&n[k]<=high)
 for(const k of ['truth','muted','ball'])check(typeof n[k]==='boolean')
 check(n.wig===undefined||typeof n.wig==='boolean')
 check(n.auto===null||object(n.auto))
 for(const [id,x] of Object.entries(n.points)){check(chapterIds.includes(id)&&x.id===id);state(x)}
 check(keys(n.slots).every(k=>/^[1-8]$/.test(k)))
 for(const x of [...(n.auto?[n.auto]:[]),...Object.values(n.slots)]){state(x);check(Array.isArray(x.past))}
 return n
}
el('#import').onchange=async e=>{
 let f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
  if(f.size>16*1024*1024)throw Error()
  const file=JSON.parse(await f.text())
  if(file?.format!==backupFormat)return toast('备份版本不兼容。请选择《雪夜审判》导出的进度文件。')
  const n=readProgress(file.progress)
  ask('导入备份？','这会替换当前浏览器中的存档和收藏。',()=>{db=n;store();sound();s=null;home();toast(storageOK?'已导入进度':'已导入，但浏览器无法保存。请保留备份文件。')},'导入')
 }catch(err){toast('无法读取，请选择本游戏导出的完整备份。')}
}

function dispatch(raw){
 if(typeof handleSceneAction==='function'&&handleSceneAction(raw))return
 const [cmd,v]=raw.split(':')
 const i=+v
 switch(cmd){
 case 'page':if(v==='save'&&view==='home'){toast('请先开始探案');return}openPage(v);break
 case 'cancel':dlg.close();break
 case 'accept':{let fn=submit;dlg.close();fn();break}
 case 'mute':db.muted=!db.muted;sound();store();if(page==='options')options();else if(view==='home'&&!page)home();if(!db.muted)unlock();break
 case 'full':fullscreen();break
 case 'close':if(returnToMenu)openPage('menu');else closePanel();break
 case 'new':if(db.auto)ask('重新开始探案？','自动存档会改为新旅程，手动存档和所有收藏都会保留。',()=>start(),'开始');else start();break
 case 'resume':if(db.auto)start(db.auto);break
 case 'home':home();break
 case 'load':case 'save':openPage(cmd);break
 case 'skip':case 'auto':toggleRun(cmd);break
 case 'pick':choose(i);break
 case 'hit':hit(false);break
 case 'help':hit(true);break
 case 'leaveRoom':leaveInvestigation();break
 case 'filter':filter=v;selection=null;items();break
 case 'item':selection=v;describe(v);break
 case 'map':if(db.ball!==(v==='ball')){db.ball=v==='ball';store();openPage('cast')}break
 case 'slots':case 'slot':slot(i);break
 case 'import':el('#import').click();break
 case 'export':exportFile();break
 case 'book':bookArticle(v);break
 case 'credits':openPage('book','music');break
 case 'end':ending(v);break
 case 'enlarge':reviewPrint(v);break
 case 'replay':if(canReview(v)){dlg.close();start({...clean(),replay:true,id:v,flags:{truth:lateEnding(v),wig:lateEnding(v)}})}break
 case 'undo':{const idx=lastDecision();if(idx<0){if(view==='story'&&s.mode==='end')openPage('chapters');else toast('此段之前还没有选择');return}goBack(idx);break}
 case 'chapter':if(db.points[v])ask('回到这一章？','将从「'+scenes[v].title+'」重新出发，替换自动存档。',()=>start({...db.points[v],past:[]}),'回到这里');break
 case 'past':if(i<s.past.length)ask('回到这句对白？','从此处重新调查，已收录的线索与结局仍在。',()=>goBack(i),'回溯');break
 }
}
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.className=''})
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-do]')
 if(b){if(!['hit','pick','spot'].includes(b.dataset.do.split(':')[0]))Sound.fx('click');dispatch(b.dataset.do);return}
 if(ev.defaultPrevented||ev.target.closest('dialog,button,input,a,summary,#panel')||dlg.open||!$panel.hidden)return
 if(view==='story'&&s.mode==='read')advance()
})
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('button')&&!e.target.closest('button').contains(e.relatedTarget))Sound.fx('hover')})
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.repeat||dlg.open)return
 const k=e.key.toLowerCase()
 if(k==='escape'){if(page==='cast'&&el('.dossier')){handleSceneAction('dismissPerson');return}if(page)dispatch('close');else if(view==='story')openPage('menu');return}
 if(page)return
 if(['enter',' '].includes(k)&&document.activeElement?.matches('button:focus-visible'))return
 if(k==='l')openPage('load')
 if(view!=='story')return
 if(k==='s')openPage('save')
 if(k==='h')openPage('history')
 if(s.mode==='room'||s.mode==='wallet')return
 if(k===' '||k==='enter'||k==='arrowright'){e.preventDefault();if(s.mode==='timing')hit(false);else advance()}
 if(k==='arrowleft'&&s.past.length)goBack(s.past.length-1)
 if(s.mode==='choose'&&/^[1-9]$/.test(k))qa('.option')[+k-1]?.click()
})
window.addEventListener('pagehide',store)
home()
if(!storageOK)toast('浏览器存储不可用，记得导出进度')

