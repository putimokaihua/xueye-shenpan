'use strict'
let view='home',s=null,page='',goAuto=false,fast=false,stepTimer,typingTimer,finishType,frame=0,currentPicture='',meterPosition=.2
const scenes=STORY
const chapterIds=['intro','a1_hotel','a1_platform','a1_guests','a1_corridor','a1_tail','a1_supper','a1_night','a1_morning','inspect','daisy','paths','trackA','trackB','trackC','blackout','tempest','struggle','case','truth','verdict','gun','pair','aim','intercept','write']
const locations={office:'军营',hotel:'伊斯坦布尔',station:'锡尔凯吉车站',diner:'餐车',hall:'走廊',cabin:'二号房',night:'卧铺车厢',snow:'风雪中',ball:'舞厅',wine:'餐车'}
const sc=()=>scenes[s.id],at=()=>s.id+'@'+s.i
const line=()=>sc().lines[s.i]
const titleOf=p=>scenes[p.id].title
const when=o=>!o.when||o.when(s)
const addOne=(a,k)=>!a.includes(k)&&!!a.push(k)
function remember(){if(s){s.time=Date.now();if(!s.replay)db.auto=s;store()}}
const clean=()=>({id:'intro',i:0,mode:'read',flags:{},details:[],clues:[],past:[],found:[],round:0,hits:0})
function start(save){
 closePanel(false);halt();view='story';s=save?clone(save):clean();currentPicture='';$actors.innerHTML='';$stage.className='story'
 if(!save)Sound.fx('whistle')
 present(!save)
}
function mark(){
 const {past,time,...core}=s
 return core
}
function push(){s.past.push(mark())}
function jump(id,set){
 s={...s,id,i:0,mode:'read',found:[],round:0,hits:0,flags:{...s.flags,...set}}
 present(true)
}
function unlockItem(k,notify=true){
 if(!s.clues.includes(k))s.clues=s.clues.concat(k)
 const first=addOne(db.finds,k)
 if(first&&notify){Sound.fx('collect');toast(icon('clue')+' 收录　'+EVIDENCE[k][0])}
}
function reveal(){
 const [who,txt,m={}]=line()
 if(people.includes(who))addOne(db.seen,who)
 if(m.info){addOne(db.seen,m.info);addOne(db.details,m.info);if(!s.details?.includes(m.info))s.details=[...(s.details||[]),m.info]}
 if(m.flag){s.flags={...s.flags,[m.flag]:true};if(m.flag==='truth')db.truth=true;if(m.flag==='wig')db.wig=true}
 if(m.clue)unlockItem(m.clue,m.flag!=='truth')
 if(m.fx&&!fast)Sound.fx(m.fx)
}
function halt(){
 clearTimeout(stepTimer);goAuto=fast=false
 cancelAnimationFrame(frame)
 qa('[data-do=auto],[data-do=skip]').forEach(b=>b.classList.remove('active'))
}
function clearType(){clearInterval(typingTimer);finishType=null;clearTimeout(stepTimer)}
function queue(){
 clearTimeout(stepTimer)
 if(finishType||!$panel.hidden||dlg.open||s.mode!=='read'||view!=='story')return
 if(goAuto||fast)stepTimer=setTimeout(()=>advance(true),fast?55:db.interval*1000+line()[1].length*46)
}
function writeLine(text,fresh){
 clearType()
 let out=el('#words'),i=0
 if(!fresh||!db.speed||fast){out.textContent=text;queue();return}
 let done=()=>{clearInterval(typingTimer);out.textContent=text;finishType=null;queue()}
 finishType=done
 typingTimer=setInterval(()=>{i++;out.textContent=text.slice(0,i);if(i>=text.length)done()},db.speed)
}
const nSpeaker=(k,x=s)=>k==='n'?'手记':k==='me'?'我 · 侦探助手':k==='hubbard'&&x.flags.wig?'琳达·阿顿':CAST[k]?.name||k
function present(fresh){
 clearScene()
 clearType();cancelAnimationFrame(frame)
 const o=sc()
 if(s.mode!=='read'){halt();el('#toast').classList.remove('up')}
 if(fast&&!db.read.includes(at()))halt()
 if(s.mode==='read'){
 if(fresh)reveal()
 const revisiting=(s.id==='paths'&&['A','B','C'].some(k=>s.flags[k]))||(s.id==='a1_guests'&&['a1Hat','a1Tags','a1Motor'].some(k=>s.flags[k]))
 if(!revisiting&&s.i===0&&chapterIds.includes(s.id)&&fresh)db.points[s.id]=clone({...mark(),time:Date.now()})
 }
 if(s.mode==='end'){award();return}
 remember()
 const place=locations[o.bg]||'东方快车'
 $stage.className='story '+s.mode;backArt(o.bg)
 Sound.scene(o.music)
 storyHud()
 if(['room','wallet','timing'].includes(s.mode)){
 $actors.innerHTML='';currentPicture=''
 return s.mode==='room'?room():s.mode==='wallet'?walletScene():timing()
 }
 const [speaker,words]=line()
 const side=actors(speaker)
 const opts=(o.choices||[]).map((c,i)=>when(c)?btn('pick:'+i,safe(c.text),'','option'):'').join('')
 $screen.innerHTML=(s.mode==='choose'?'<section class="picks">'+opts+'</section>':'')+
 '<article class="dialogue '+side+'"><div class="speaker">'+safe(nSpeaker(speaker))+'</div><div id="words" aria-live="polite"></div><i class="turn"></i></article>'
 writeLine(words,fresh)
}
function storyHud(){
 let basic=btn('page:items','手记','clue')+btn('page:history','回顾','log')+btn('page:save','存档','save')+btn('page:load','读档','load')
 let reading=s.mode==='read'
 $hud.innerHTML='<div class="where">'+icon('rail')+'<span>'+safe(s.replay?'重温　'+sc().title:sc().title)+'</span></div><nav class="tools">'+(reading?btn('auto',goAuto?'暂停':'自动',goAuto?'stop':'play',goAuto?'active':'')+btn('skip','快进','auto',fast?'active':''):'')+basic+tool('page:menu','menu','菜单')+'</nav>'
 if((reading||s.mode==='choose')&&stillFor(s.id,s.i,s.flags))$hud.insertAdjacentHTML('beforeend',btn('printCG','全图','search','viewprint'))
}
function toggleRun(mode){
 if(s.mode!=='read')return
 const yes=mode==='auto'?!goAuto:!fast
 halt()
 if(yes){
 if(mode==='skip'&&!db.read.includes(at())){toast('仅快进已读对白');return}
 goAuto=mode==='auto';fast=!goAuto
 if(fast&&finishType)finishType()
 }
 storyHud();queue()
}
function advance(timer=false){
 if(view!=='story'||!$panel.hidden||dlg.open||s.mode!=='read')return
 if(!timer&&(goAuto||fast)){halt();storyHud();return}
 if(finishType){finishType();return}
 addOne(db.read,at())
 if(!timer)Sound.fx('page')
 const o=sc()
 if(s.i<o.lines.length-1){push();s.i++;present(true);return}
 if(o.mode||o.choices){s.mode=o.mode||'choose';present(false);return}
 push()
 if(o.ending){s.mode='end';present(false)}else jump(o.next)
}
function choose(i){
 if(s.mode!=='choose')return
 const option=sc().choices[i];if(!option||!when(option))return
 push();jump(option.to,option.set)
}
function goBack(i){
 if(i<0||i>=s.past.length)return
 closePanel(false);halt();s={...s.past[i],past:s.past.slice(0,i)};present(false)
}
function lastDecision(){for(let i=s.past.length-1;i>=0;i--)if(['choose','timing','room','wallet'].includes(s.past[i].mode))return i;return -1}
function timing(){
 const labels=['扶稳桌沿','挪开餐椅','给布克让路']
 $screen.innerHTML='<div class="challenge"><small>餐车　 /　 '+(s.round+1)+'　・　3</small><h2>'+labels[s.round]+'</h2><p>指针经过金色区时，点击或按空格</p><div class="track"><b></b><i></i></div>'+btn('hit','配合布克','','gold')+btn('help','由布克接手','','plain')+'</div>'
 meterPosition=0;let start=performance.now()
 function tick(t){
 if(s.mode!=='timing'||!$panel.hidden||view!=='story')return
 meterPosition=(1-Math.cos((t-start)*(.00235+s.round*.00043)))/2
 el('.track i').style.left=meterPosition*100+'%';frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
function hit(help){
 if(s.mode!=='timing')return
 const ok=meterPosition>=.31&&meterPosition<=.69
 cancelAnimationFrame(frame)
 if(!help){s.round++;if(ok)s.hits++;Sound.fx(ok?'solve':'error')}
 if(!help&&s.round<3){toast(ok?'及时接应':'错过了时机');remember();timing();return}
 s.past.push({...mark(),round:0,hits:0})
 let win=s.hits===3
 if(win)unlockItem('nerve')
 else toast(help?'布克赶到了，波罗脱险':'布克护住了波罗　·　及时接应 '+s.hits+'/3')
 s.flags={...s.flags,steady:win};s.round=0;s.hits=0;jump(sc().next)
}
function award(){
 const o=ENDINGS.find(e=>e.id===s.id)
 if(addOne(db.wins,o.id))Sound.fx('reveal')
 remember();backArt(o.id);Sound.scene(sc().music)
 $stage.className='conclusion';$hud.innerHTML='';$actors.innerHTML='';currentPicture=''
 $screen.innerHTML=btn('printCG','查看全图','search','fullprint')+'<section class="last"><div class="en">FIN　 /　 '+o.id+'　·　'+(o.id[0]==='G'?'晨光':'长夜')+'</div><h1>'+o.name+'</h1><p>'+o.line+'</p><small>结局已收录　　'+db.wins.length+' / '+ENDINGS.length+'</small><div class="row">'+(s.replay&&db.auto?btn('resume','继续探案','play','gold'):btn('undo','重选分支','time','gold'))+btn('page:endings','结局荣誉','prize','plain')+btn('page:save','存档','save','plain')+btn('home','标题画面','home','plain')+'</div></section>'
}

