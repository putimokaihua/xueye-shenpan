'use strict'
const el=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)]
const $stage=el('#stage'),$screen=el('#screen'),$panel=el('#panel'),$draw=el('#scenery'),$actors=el('#actors'),$hud=el('#hud'),dlg=el('#dialog')
const keys=Object.keys,people=['poirot','bouc','ratchett','hubbard','colonel','mary','macqueen','olsson','schmidt','princess','count','countess','hardman','tony','michel','horton']
const art=k=>'images/'+k+'.webp', portrait=k=>art('p'+people.indexOf(k))
const paths={
 sound:'M2 9h4l5-4v14l-5-4H2z M15 8q4 4 0 8M18 5q7 7 0 14',
 mute:'M2 9h4l5-4v14l-5-4H2z M16 9l6 6m0-6-6 6',
 settings:'M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10 M6 4h4v4H6zM14 10h4v4h-4zM8 16h4v4H8z',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 play:'M6 3l14 9-14 9z',save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',
 load:'M2 19V5h8l2 3h9v3M2 19l3-8h18l-3 8z',home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
 user:'M7.5 7a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0 M3 21v-2q0-5 9-5t9 5v2z',
 clue:'M2 10h20v10H2zM2 10V6h20v4M8 6V3h8v3M6 6v14m12-14v14M10 10v3h4v-3',
 prize:'M8 15l-2 7 6-3 6 3-2-7M5 9a7 7 0 1 0 14 0A7 7 0 1 0 5 9M12 5l1.3 2.6 2.7.4-2 2 .5 2.8L12 11.5 9.5 13l.5-3-2-2 2.7-.4z',
 book:'M2 4q6-2 10 1 4-3 10-1v15q-6-2-10 1-4-3-10-1zM12 5v15M5 8h4m-4 4h4M15 8h4m-4 4h4',
 log:'M6 3h15v18H6zM3 7h5M3 12h5M3 17h5M11 8h6M11 12h6M11 16h4',
 auto:'M3 5l10 7-10 7zM13 5l9 7-9 7z',stop:'M6 4h4v16H6zM14 4h4v16h-4z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3', cross:'M5 5l14 14M5 19 19 5',menu:'M3 5h18M3 12h18M3 19h18',
 time:'M2 5v6h6M2.5 11a9.5 9.5 0 1 1 2 7M12 6v6l4 2',
 check:'M3 12l6 6L21 5',bulb:'M9 21h6M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z',
 search:'M2 10a8 8 0 1 0 16 0 8 8 0 1 0-16 0M16 16l6 6',
 rail:'M6 18h12V5Q12 1 6 5v13zM6 11h12m-6-7v7M7 18l-3 4m13-4 3 4M9 15h1m4 0h1'
}
const icon=k=>k?'<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="'+paths[k]+'"/></svg>':''
function btn(action,label,k='',cl='',title=''){return '<button class="'+cl+'" data-do="'+action+'" '+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+icon(k)+(label?'<span>'+label+'</span>':'')+'</button>'}
const tool=(a,k,t)=>btn(a,'',k,'round',t)
const wings=`<svg class="wings" viewBox="0 0 300 60" fill="none" stroke="currentColor" stroke-width="1.35"><path id="wing" d="M125 23H12l11 5h100m0 6H38l12 5h75m3 5H69l10 4h54"/><use href="#wing" transform="translate(300) scale(-1 1)"/><circle cx="150" cy="32" r="25"/><path d="M136 48l7-8h14l7 8m-28-4V23q1-12 14-12t14 12v21M142 24v-6q8-5 16 0v6zM150 15v9m-7 26h14m-16-5h18"/><circle cx="150" cy="32" r="5"/><circle cx="150" cy="32" r="2" fill="currentColor"/><path d="M126 18l-5-7 8 3m45 4 5-7-8 3M150 1l4 5h-8z"/></svg>`
const edge='<i></i><i></i><i></i><i></i>'
const safe=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const clone=x=>JSON.parse(JSON.stringify(x))
const key='orient.cks.v2'
let storageOK=true
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch(e){storageOK=false;return {}}}
let db=Object.assign({auto:null,slots:{},finds:[],seen:[],details:[],wins:[],read:[],truth:false,wig:false,points:{},music:.43,sfx:.62,muted:false,speed:24,interval:2.3,assist:false,ball:false},read())
function store(){try{localStorage.setItem(key,JSON.stringify(db));storageOK=true}catch(e){if(storageOK)toast('浏览器无法保存，请导出进度');storageOK=false}}
let toastTimer
function toast(t){const b=el('#toast');b.innerHTML=t;b.classList.add('up');clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.classList.remove('up'),2400)}
let submit
function ask(title,content,fn,confirm='确定'){
 submit=fn;dlg.innerHTML='<h3>'+title+'</h3><p>'+content+'</p><div class="row">'+btn('cancel','取消','','plain')+btn('accept',confirm,'','gold')+'</div>';if(!dlg.open)dlg.showModal()
}
function sound(){Sound.set(db.muted?0:db.music,db.muted?0:db.sfx)}
function unlock(){Sound.unlock();sound()}
sound()
document.addEventListener('pointerdown',unlock,{once:true})
document.addEventListener('keydown',unlock,{once:true})
document.addEventListener('visibilitychange',()=>{Sound.pause(document.hidden);if(document.hidden){halt();store()}else if(view==='story'&&$panel.hidden&&s.mode!=='end'){storyHud();if(s.mode==='timing')timing()}})
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>toast('当前浏览器不支持全屏'))
 else toast('请横放设备，或将网页添加至主屏幕')
}
const canvas=el('#snow'),ctx=canvas.getContext('2d')
let snowing=false,flakes=[],previous=0
function weather(on){
 if(snowing===on)return
 snowing=on
 canvas.hidden=!on
 if(on){flakes=Array.from({length:innerWidth>950?155:68},()=>[Math.random(),Math.random(),.28+Math.random()*.94,Math.random()*6]);requestAnimationFrame(fall)}
}
function fall(t){
 if(!snowing)return
 requestAnimationFrame(fall)
 if(t-previous<25)return
 const dt=Math.min(.08,(t-previous)/1000);previous=t
 if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
 ctx.clearRect(0,0,canvas.width,canvas.height)
 if(document.hidden||!$panel.hidden)return
 ctx.fillStyle='#f2faff'
 for(const f of flakes){
 f[0]=(1+f[0]-(.022+Math.sin(t*.001+f[3])*.012)*dt*f[2])%1;f[1]=(f[1]+.057*dt*f[2])%1
 ctx.globalAlpha=Math.min(.76,f[2]*.56)*Math.min(1,f[0]*2.1);ctx.beginPath();ctx.arc(f[0]*canvas.width,f[1]*canvas.height,f[2]*1.67,0,7);ctx.fill()
 }
}
function backArt(bg){
 if($draw.dataset.bg!==bg){$draw.style.backgroundImage='url("'+art(bg)+'")';$draw.dataset.bg=bg}
 weather(['cover','snow','station'].includes(bg)&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
}
function home(){
 clearScene();
 clearType();el('#toast').classList.remove('up');halt();closePanel(false);view='home';$stage.className='home';$actors.innerHTML='';backArt('cover');Sound.scene('home')
 const cont=db.auto
 $screen.innerHTML=`<div class="frame">${edge}</div>
 <div class="mast">
 <div class="brand">${wings}<h1>东方快车<span>谋杀案</span></h1>
 <div class="en">MURDER ON THE ORIENT EXPRESS</div><div class="edition">雪 夜 审 判</div></div>
 <div class="playmenu">
 ${btn(cont?'resume':'new',cont?'继续探案':'开始探案','rail','start')}
 <div class="subnav">${cont?btn('new','重新开始','play'):''}${btn('page:load','读取存档','load')}${btn('page:chapters','章节回溯','time')}</div>
 </div></div>
 <nav class="collection">${[['cast','人物档案','user'],['items','线索证物','clue'],['endings','结局荣誉','prize'],['book','作品介绍','book']].map(([k,t,i])=>btn('page:'+k,t,i)).join('')}</nav>
 <div class="byline">原著　阿加莎·克里斯蒂　　剧本改编　陈匡时</div><div class="vertical">请将手机横放，体验宽屏画面</div>`
 $hud.innerHTML='<div class="homebar">'+tool('mute',db.muted?'mute':'sound',db.muted?'开启声音':'关闭声音')+tool('full','full','全屏')+tool('page:options','settings','设置')+'</div>'
}

