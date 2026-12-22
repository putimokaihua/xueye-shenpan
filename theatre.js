'use strict'
// Shot marks are one-based, inclusive. They cannot reveal a later beat on a decision page.
const filmMarks={
 a1_shot:[2,4,'shot'],a1_hotel:[4,6,'reunion'],a1_offer:[7,8,'offer'],
 a1_shadow:[1,1,'nightcall'],a1_morning:[10,12,'murder'],hatbox:[3,4,'ashlight'],
 question:[12,12,'revolver'],afterfight:[1,1,'blackout'],verdict:[5,7,'jury'],intercept:[3,4,'deflect'],
 G01:[7,8],G02:[11,12],G03:[7,8],G04:[7,8],G05:[4,5],G06:[9,12],
 G07:[6,8],G08:[8,10],G09:[5,7],B01:[5,6],B02:[2,4],B03:[7,9],
 B04:[4,7],B05:[4,6],B06:[6,6],B07:[3,4],B08:[3,5],B09:[4,5]
}
function stillFor(id,i,flags){
 if(id==='verdict'&&flags.wig&&i===scenes.verdict.lines.length-1)return 'cg-wig'
 const unit=filmMarks[id]
 if(!unit||i+1<unit[0]||i+1>unit[1])return ''
 return unit[2]?'cg-'+unit[2]:id
}
const nights=['a1_shadow','a1_checkdoor','a1_tracks','a1_compare','a1_reseal','a1_morning','B08']
function direction(){return REACTIONS[s.id]?.[s.i+1]}
function costume(k,i){
 const heard=i<s.i?direction()?.hear?.[k]:undefined
 const pose=heard??parseInt(BEATS[s.id][i],16),n=people.indexOf(k)
 if(k==='hubbard'&&(s.flags.wig||nights.includes(s.id)))return (s.flags.wig?'linda':'robe')+'-'+([1,2,3,8,9,10].includes(pose)?pose:1)
 return !pose?'p'+n:n+'-'+pose
}
const facesLeft=new Set(['p1','p4','p11','p12','p15','1-1','1-2','1-3','1-4','1-5','1-6','1-7','1-8','1-9','4-1','4-2','4-3','4-8','4-9','4-10','6-1','11-1','12-2','15-1','15-2','15-3','0-9','11-9'])
const exits={a1_morning:[4,8,13],a1_platform:[5,9],a1_arrivals:[5,8,11],a1_corridor:[5,8],a1_ladies:[4,6],a1_tail:[7],a1_supper:[6],a1_shadow:[3],riskC:[3],B02:[5],B03:[7],B04:[8],B05:[8],B07:[5],B08:[7],G02:[7],G06:[15],G07:[11]}
const departures={a1_ladies:{ratchett:11},a1_tail:{colonel:11},a1_letter:{ratchett:4,macqueen:4},a1_arrivals:{hubbard:13},a1_relief:{ratchett:3,macqueen:4}}
function blocking(){
 const lines=sc().lines, sideById={}, pair={left:null,right:null}
 const leftSeat=['poirot','schmidt','mary','tony','count','michel','macqueen','olsson']
 let boundary=(exits[s.id]||[]).filter(x=>x<=s.i+1).pop()||1
 for(let j=boundary-1;j<=s.i;j++){
  const k=lines[j][0]
  if(!people.includes(k))continue
  let side=sideById[k]||(leftSeat.includes(k)?'left':'right')
  if(k==='poirot')side='left'
  else if(pair.left?.k==='poirot'&&j-pair.left.j<=3)side='right'
  else if(pair[side]&&pair[side].k!==k){
   const alt=side==='left'?'right':'left'
   if(!pair[alt]||pair[alt].j<pair[side].j)side=alt
  }
  const other=side==='left'?'right':'left'
  if(pair[other]?.k===k)pair[other]=null
  sideById[k]=side
  pair[side]={k,j}
 }
 for(let side of ['left','right']){
  let item=pair[side]
  if(item&&(s.i-item.j>3||s.i+1>=departures[s.id]?.[item.k]))pair[side]=null
 }
 return pair
}
function acting(k,j){
 const cue=direction(),move=j===s.i?cue?.move:cue?.gesture?.[k]
 return move&&move!=='still'?move:''
}
function actors(k){
 const cg=stillFor(s.id,s.i,s.flags),pair=blocking()
 const tag=k==='n'?'note':k==='me'?'aide':pair.right?.k===k?'rightName':'leftName'
 if(cg){
  $stage.classList.add('cinematic')
  if(currentPicture!=='shot/'+cg){
   $actors.innerHTML='<div class="still" style="--film:url('+art(cg)+')"><img src="'+art(cg)+'" alt="'+safe(sc().title)+'"></div>'
   currentPicture='shot/'+cg
  }
  return tag
 }
 if(!currentPicture.startsWith('cast/')){
  $actors.innerHTML='<div class="player left"></div><div class="player right"></div>'
 }
 currentPicture='cast/'+s.id
 for(const side of ['left','right']){
  const slot=$actors.querySelector('.'+side),item=pair[side]
  if(!item){
   slot.replaceChildren()
   slot.className='player '+side
   slot.removeAttribute('data-id')
   slot.removeAttribute('data-pose')
   continue
  }
  let {k:id,j}=item
  const src=costume(id,j),speaking=j===s.i,pose=acting(id,j)
  const mirror=facesLeft.has(src)!==(side==='right')
  const old=slot.dataset.id
  slot.classList.toggle('active',speaking)
  slot.classList.toggle('listening',!speaking)
  slot.classList.toggle('muted',!people.includes(k))
  if(old!==id||slot.dataset.pose!==src){
   const original=src.startsWith('p')
   slot.dataset.pose=src;slot.dataset.id=id
   slot.innerHTML='<div class="entryMotion '+(old===id?'replace':'enter')+'"><div class="motion"><img class="'+(original?'original ':'')+(mirror?'mirror':'')+'" src="'+art((original?'':'cast/')+src)+'" alt="'+safe(nSpeaker(id))+'"></div></div>'
  }
  const motion=slot.querySelector('.motion')
  motion.className='motion'+(pose?' '+pose:'')
 }
 return tag
}
function fullStill(){
 const key=s.mode==='end'?s.id:stillFor(s.id,s.i,s.flags)
 if(!key)return
 halt()
 if(s.mode!=='end'){if(finishType)finishType();storyHud()}
 dlg.className='archive-print'
 dlg.innerHTML='<button data-do="cancel" aria-label="返回剧情"><img src="'+art(key)+'" alt="'+safe(sc().title)+'"><span>返回剧情</span></button>'
 dlg.showModal()
}
// Evidence is only credited by a successful operation. No answer leaks from the collection.
const inspections={
 window:{
  title:'敞开的窗户',prompt:'一股冷风直往屋里灌。布克说，凶手怕是从这儿逃走的。往哪里看，才好验证他的猜想？',
  choices:['窗栓朝哪一边扳','车窗正下方的积雪','玻璃内侧的水汽'],answer:1,
  feedback:['这只能说明窗户怎么开。翻窗下去的人，接下来会落在哪里？','','屋里暖，外头冷。玻璃上每天晚上都有水汽。'],
  finding:'雪没到膝盖，窗下却连个坑也没有。我把手伸出去，往车轮底下也瞧了瞧。干干净净。'},
 water:{
  title:'小桌上的水杯',prompt:'杯底还剩一口水。布克闻了闻，又叫我把昨晚那只水壶找来。他想弄清什么？',
  choices:['杯里和壶里，哪边有那股味儿','一壶水能倒满几只杯子','杯子是不是从餐车拿来的'],answer:0,
  feedback:['','壶里的水也可能拿去洗了手。光靠这点余水算不出他喝了多少。','杯底有公司的印记。整列车的玻璃杯都是一个样。'],
  finding:'壶里是清水。杯底那股气味，布克说很像鹿子草。他用干净手帕裹住杯脚，嘱咐我别倒掉。'},
 watch:{
  title:'睡衣胸袋',prompt:'一只金表露出半截，表蒙裂了。下面哪一条能原样写进验尸记录？',
  choices:['一点一刻，雷切特遇害','窗户打开时，表摔在地上','表在胸袋内，指针停在一点一刻'],answer:2,
  feedback:['我们只知道表停了。布克给的死亡时间有整整两个钟头的余地。','表是从口袋里取出来的。您可曾看见它落地？',''],
  finding:'表蒙碎了，指针停在一点一刻。我把「在胸袋里」几个字圈了起来。是表先碎，还是先放进了口袋？'},
 silk:{
  title:'床脚的一角丝绸',prompt:'我用铅笔挑开褶皱，花边里露出一个绣字。布克已经把名单摊开了。先记什么？',
  choices:['护照上名字以 H 开头的旅客','绣字的原样和发现的位置','三号房住客遗落的女用手帕'],answer:1,
  feedback:['单凭绣字，怎么分得清姓氏、教名，甚至是哪国文字？','','隔壁就是三号房。可别的旅客也走过这条过道。'],
  finding:'床脚，浅色丝帕一方。我照着那几针绣线描下来，看着很像一个花体的 H。'},
 paper:{
  title:'烟灰缸里的残片',prompt:'烟头下面压着一片纸灰，还留着信纸的边。指尖刚碰到烟灰缸，纸就裂开了一条缝。',
  choices:['拿湿手帕盖上，再整片揭起来','用镊子夹住纸角，迎着窗光看','挡住风，连烟灰缸一起平端走'],answer:2,
  feedback:['水一沾上去，灰和墨迹就糊在一起了。','连一处能下镊子的硬边都没有。再往窗口送，风一吹就散了。',''],
  finding:'我关上窗，把烟灰缸移到桌子中间。两种火柴梗，一截雪茄头，还有一根烟斗通条。雷切特抽过烟斗吗？'}
}
const spots=Object.keys(inspections).map(id=>[id])
let sceneDispose=null,castDispose=null
function clearScene(){if(sceneDispose){sceneDispose();sceneDispose=null}}
function disposeCastSpace(){if(castDispose){castDispose();castDispose=null}}
function finishWallet(){
 if(view!=='story'||s.mode!=='wallet'||!$panel.hidden)return
 push();jump(sc().next)
}
function walletScene(){
 $screen.innerHTML='<div class="world"></div>'
 sceneDispose=ExpressSpace.mount(el('.world'),{type:'wallet',onSelect:id=>{if(id==='wallet')finishWallet()}})
}
function room(){
 $screen.innerHTML='<div class="world cabinWorld"></div><div class="survey" aria-live="polite"></div>'
 sceneDispose=ExpressSpace.mount(el('.world'),{type:'room',found:s.found,onSelect:inspectObject})
 survey()
}
function survey(){
 const bar=el('.survey')
 if(!bar)return
 const count=spots.filter(([id])=>s.found.includes(id)).length
 bar.innerHTML='<span>二号房　'+count+' / '+spots.length+'</span>'+(count===spots.length?btn('leaveRoom','核对笔录','log','gold'):'<small>点击闪光处，查验现场</small>')
}
function recordInspection(id,answer){
 const q=inspections[id]
 if(!q||s.mode!=='room'||!Number.isInteger(answer)||answer<0||answer>=q.choices.length)return {ok:false}
 if(q.answer!==answer)return {ok:false,text:q.feedback[answer]}
 if(!s.found.includes(id)){
  s.found=s.found.concat(id)
  if(id!=='paper')unlockItem(id,false)
  Sound.fx('collect');remember();sceneDispose?.updateFound(s.found);survey()
 }
 return {ok:true,text:q.finding}
}
function leaveInvestigation(){
 if(s?.mode==='room'&&spots.every(([id])=>s.found.includes(id))){push();jump(sc().next)}
}
function inspectObject(id,result){
 const q=inspections[id]
 if(s.mode!=='room'||!q)return
 const done=s.found.includes(id)
 const text=done?q.finding:q.prompt
 const illustration=id==='paper'?'ash':id
 dlg.className='inspection'
 dlg.setAttribute('aria-label',q.title)
 if(!dlg.open)dlg.addEventListener('close',()=>dlg.removeAttribute('aria-label'),{once:true})
 dlg.innerHTML='<div class="lab"><div class="sample">'+itemImg(illustration,false)+'</div><section><small>二号房　 /　'+(done?'现场笔录':'勘查现场')+'</small><h3>'+q.title+'</h3><p>'+text+'</p>'+
  (done?btn('cancel',id==='paper'?'保留纸灰，稍后辨认':'收好笔录','check','gold'):
   (result?'<p class="correction" role="status">'+result.text+'</p>':'')+
   q.choices.map((a,i)=>btn('inspect:'+id+':'+i,a,'','probe')).join('')+
   btn('cancel','先看别处','','defer'))+'</section></div>'
 if(!dlg.open)dlg.showModal()
 else dlg.querySelector('button')?.focus({preventScroll:true})
 dlg.scrollTop=0
}

// The dossier sits inside the same live room. Browse the cast without leaving the viewpoint.
function presentGuests(){return db.ball?people.filter(id=>id!=='horton'):people}
function showCastSpace(){
 disposeCastSpace()
 const root=el('#content'),type=db.ball?'ball':'station'
 root.innerHTML='<div class="castWorld"></div>'+btn('directory',db.ball?'宾客名录':'站台名录','user','directory')
 const actors=presentGuests().map(id=>({id,name:archiveTruth()&&id==='hubbard'?'琳达·阿顿':CAST[id].name,src:art('cast/'+type+'-'+people.indexOf(id))}))
 castDispose=ExpressSpace.mount(root.querySelector('.castWorld'),{type,people:actors,onSelect:showPerson})
}
function placeDossier(html){
 const area=el('#content')
 area.querySelector('.dossier')?.remove()
 area.insertAdjacentHTML('beforeend','<section class="dossier" tabindex="-1">'+btn('dismissPerson','','cross','dismiss','合上名录')+html+'</section>')
 const b=area.querySelector('.dossier')
 b.focus({preventScroll:true})
}
function rosterList(){
 const guests=presentGuests()
 placeDossier('<small>'+(db.ball?'舞会':'锡尔凯吉车站')+'　 /　共 '+guests.length+' 人</small><h3>人物名录</h3><div class="castIndex">'+guests.map((id,i)=>btn('person:'+id,'<em>'+String(i+1).padStart(2,'0')+'</em>'+(archiveTruth()&&id==='hubbard'?'琳达·阿顿':safe(CAST[id].name)))).join('')+'</div>')
}
function showPerson(id){
 const guests=presentGuests(),n=guests.length,i=guests.indexOf(id)
 if(page!=='cast'||i<0)return
 const a=CAST[id],known=archiveDetail(id),reveal=archiveTruth(),linda=id==='hubbard'&&reveal
 const prev=guests[(i+n-1)%n],next=guests[(i+1)%n]
 const title=linda?'琳达·阿顿':a.full
 placeDossier('<small>'+(db.ball?'舞会':'锡尔凯吉车站')+'　 /　'+String(i+1).padStart(2,'0')+'　 /　'+n+'</small><h3>'+safe(title)+'</h3><div class="identity">'+safe(linda?'Linda Arden':a.en)+'　·　'+safe(linda?'舞台演员':a.role)+'</div>'+
 '<p>'+safe(a.base)+'</p>'+
 (known?'<h4>沿途见闻</h4><p>'+safe(a.detail)+'</p>':'<p class="future">'+icon('log')+'　'+safe(a.hint)+'</p>')+
 (reveal?'<h4>终幕笔记</h4><p>'+safe(a.truth)+'</p>':'')+
 '<nav>'+btn('person:'+prev,'上一位')+btn('directory','名录','user')+btn('person:'+next,'下一位')+'</nav>')
}
function handleSceneAction(raw){
 const [cmd,v,idx]=raw.split(':')
 if(cmd==='inspect'&&dlg.open&&s?.mode==='room'){inspectObject(v,recordInspection(v,+idx));return true}
 if(cmd==='printCG'&&view==='story'){fullStill();return true}
 if(page!=='cast')return false
 if(cmd==='directory'){rosterList();return true}
 if(cmd==='person'){if(presentGuests().includes(v)){castDispose?.focus(v);showPerson(v)}return true}
 if(cmd==='dismissPerson'){el('.dossier')?.remove();return true}
 return false
}

