/* 离线实景。单位是布景像素。摄影视点位于世界原点，+Y 向下，初始视线朝 -Z。
 * 舞台几何、贴图、演员和物品均参与浏览器原生三维透视及命中检测。 */
(function (global) {
'use strict'
const faces = {
  station:['候车月台','列车旁','候车厅','临海长廊'],
  ball:['舞池','旋梯','回廊','观景窗']
}
const labels = {window:'窗沿',water:'玻璃杯',paper:'烟灰缸',watch:'睡衣口袋',silk:'床脚'}
const saved = Object.create(null)
const clamp = (n,min,max)=>Math.max(min,Math.min(max,n))
const delta = (a,b)=>((a-b+540)%360+360)%360-180
const angle = (x,d)=>Math.atan2(x,d)*180/Math.PI
const file = n=>'spaces/'+n+'.webp'
const tr = (x=0,y=0,z=0)=>'translate3d('+x+'px,'+y+'px,'+z+'px)'
const ry = d=>' rotateY('+d+'deg)'
const rx = d=>' rotateX('+d+'deg)'
const rz = d=>' rotateZ('+d+'deg)'
function add(parent,tag,cls,txt) {
  const e=document.createElement(tag)
  e.className=cls
  if (txt!==undefined) e.textContent=txt
  parent.appendChild(e)
  return e
}
function group(parent,x=0,y=0,z=0,rotation='') {
  const e=add(parent,'div','sp-group')
  e.style.transform=tr(x,y,z)+rotation
  return e
}
function plane(parent,cls,x,y,z,w,h,rotation='',src='') {
  const e=add(parent,'div','sp-plane '+cls)
  Object.assign(e.style,{width:w+'px',height:h+'px',left:(-w/2)+'px',top:(-h/2)+'px',transform:tr(x,y,z)+rotation})
  if(src)e.style.backgroundImage='url("'+file(src)+'")'
  return e
}
function btn(parent,action,text,label) {
  const b=add(parent,'button','sp-btn sp-'+action,text)
  b.type='button'
  b.dataset.spAction=action
  if(label){b.title=label;b.setAttribute('aria-label',label)}
  return b
}
function pic(parent,src,cls=''){
  const im=add(parent,'img',cls)
  im.alt='';im.draggable=false;im.decoding='async';im.src=src
  return im
}
function glow(parent,x,y,z,w,h,warm=true) {
  return plane(parent,warm?'sp-light':'sp-frost',x,y,z,w,h)
}
function decking(world,d,y,mat) {
  const g=group(world)
  const floor=plane(g,'sp-floor',0,y,0,2*d+4,2*d+4,rx(90),mat)
  floor.style.backgroundSize='100% 100%'
  floor.style.backgroundRepeat='repeat'
  return floor
}
// The painted room and its targets share one coordinate system. No camera,
// dragging or view transform can move a clue outside the visible scene.
function cabin(root,{found,onSelect}) {
  const wrap=add(root,'section','sp-room')
  wrap.setAttribute('aria-label','勘查二号房')
  const scene=add(wrap,'div','cabin-map')
  const suit=add(scene,'div','cabin-pajamas')
  pic(suit,file('watch'))
  pic(scene,file('silk'),'cabin-silk')
  const points=Object.entries(labels).map(([id,label])=>{
    const b=btn(scene,'inspect','',label)
    b.dataset.spId=id
    b.classList.add('sp-glint')
    add(b,'i','sp-star').setAttribute('aria-hidden','true')
    add(b,'span','sp-caption',label)
    b.addEventListener('click',e=>{
      e.stopPropagation()
      if(!wrap.isConnected||wrap.closest('[inert],[hidden]')||document.querySelector('dialog[open]'))return
      onSelect?.(id)
    })
    return b
  })
  function updateFound(ids=[]){
    for(const b of points) {
      const id=b.dataset.spId,done=ids.includes(id)
      b.classList.toggle('sp-found',done)
      b.setAttribute('aria-label',labels[id]+(done?'，已查验':''))
    }
  }
  updateFound(found)
  function dispose(){wrap.remove()}
  dispose.updateFound=updateFound
  dispose.focus=id=>points.find(b=>b.dataset.spId===id)?.focus({preventScroll:true})
  return dispose
}
function gathering(world,nav,type,cast,targets) {
  const gala=type==='ball', depth=1690
  const files=gala?['ball','stairs','gallery','terrace']:['station','rail','portico','harbor']
  decking(world,depth,299,gala?'marble':'concourse')
  plane(world,'sp-roof',0,-1550,0,3400,3400,rx(-90))
  for(let i=0;i<4;i++){
    const dir=i*90,w=group(world,0,0,0,ry(-dir))
    const backdrop=plane(w,'sp-scene',0,-619,-depth,2*depth+12,1848)
    backdrop.style.backgroundImage='url("'+(!i?'images/'+files[i]+'.webp':file(files[i]))+'")'
    if(!i)backdrop.classList.add('sp-main-scene')
    const warm=gala||i===2
    plane(w,'sp-col',1534,-598,-1534,221,1794,ry(-45))
    if(gala){
      plane(w,'sp-candle',1481,-6,-1481,213,583,ry(-45),'candle')
      glow(w,1433,-156,-1433,890,1107)
    }else{
      plane(w,'sp-pendant',1435,-739,-1435,176,401,ry(-45),'pendant')
      glow(w,1389,-656,-1389,617,601)
    }
    if(!gala&&i!==1)plane(w,'sp-luggage',i===2?1102:-1152,83,-1371,303,425,ry(i===2?-17:20),'luggage')
    if(gala&&i===1)plane(w,'sp-candle',-145,-42,-1538,217,651,'','candle')
    if(!gala&&i===1)plane(w,'sp-luggage',546,144,-1421,221,309,ry(-7),'luggage')
    glow(w,gala?0:451,-103,-1581,2311,1426,warm)
    // Stagger the guests in depth. Centre the smaller group by the terrace.
    const partial=gala && i===3
    const xs=partial?[-652,0,653]:[-686,-248,272,710]
    const ds=partial?[1155,1074,1165]:[1176,1049,1207,1106]
    for(let j=0;j<xs.length;j++){
      const n=i*4+j,p=cast[n]
      if(!p)continue
      const x=xs[j],d=ds[j]
      const hero=group(w,x,296,-d,ry(-angle(x,d)*.45))
      const h=p.bust?482:({poirot:613,bouc:652,colonel:729,olsson:640,princess:597,ratchett:695,mary:653,schmidt:642,tony:693,horton:664}[p.id]||670)
      plane(hero,'sp-shadow',0,0,11,452,231,rx(90))
      const pool=plane(hero,'sp-reflect',0,-2,100,398,316,rx(90))
      pic(pool,p.src)
      const person=btn(hero,'guest','',p.name)
      person.dataset.spId=p.id
      person.dataset.gesture=(['poirot','bouc','count','michel','tony'].includes(p.id)?'bow':
        ['mary','hubbard','olsson','princess','countess','schmidt'].includes(p.id)?'nod':'turn')
      person.style.height=h+'px'
      person.style.top=(-h)+'px'
      if(p.bust)person.classList.add('sp-bust')
      const im=pic(person,p.src,'sp-costume')
      im.style.setProperty('--tempo',(5+n%6*.75)+'s')
      im.style.setProperty('--start',(-n*.87)+'s')
      im.style.setProperty('--sway',((n%2?1:-1)*.55)+'deg')
      if(n%2)person.classList.add('sp-right-lit')
      const tag=btn(nav,'name',p.name)
      tag.tabIndex=-1;tag.setAttribute('aria-hidden','true')
      tag.dataset.spName=p.id
      targets.push({id:p.id,node:person,tag,radius:Math.hypot(x,d),head:dir+angle(x,d),tilt:1.5})
    }
  }
}
function mount(root,options) {
  if(!root)throw Error('ExpressSpace needs a container')
  const {type,onSelect}=options
  if(type==='room')return cabin(root,options)
  if(type==='wallet')return wallet(root,options)
  if(!faces[type])throw Error('Unknown scene '+type)
  const targets=[]
  const wrap=add(root,'section','sp-space sp-'+type)
  wrap.setAttribute('aria-label',type==='station'?'车站旅客':'舞会来宾')
  const lens=add(wrap,'div','sp-lens')
  const world=add(lens,'div','sp-world')
  const nav=add(wrap,'div','sp-nav')
  const left=btn(nav,'prev','‹','向左转')
  const right=btn(nav,'next','›','向右转')
  const locator=add(nav,'div','sp-location')
  const place=add(locator,'span','sp-place')
  const ticks=add(locator,'div','sp-ticks')
  const pins=faces[type].map((n,i)=>btn(ticks,'goto','',n))
  const tools=add(nav,'div','sp-tools')
  btn(tools,'minus','−','拉远')
  btn(tools,'reset','⌖','回到初始视角')
  btn(tools,'plus','＋','靠近')
  const helper=add(nav,'div','sp-hint','拖动环视，点人物查看档案')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const cast=(options.people||[]).filter(p=>type!=='ball'||p.id!=='horton')
  gathering(world,nav,type,cast,targets)
  let raf=0,hintTimer=0,dead=false
  let f=800,w=1200,h=720
  const initial={yaw:0,pitch:0,zoom:1}
  const eye={...(saved[type]||initial)}
  const target={...eye}
  const step=272
  function draw(){
    if(dead)return
    const {yaw,pitch,zoom}=eye
    const shift=(zoom-1)*step
    const distance=f*(1+(zoom-1)*.61)
    lens.style.perspective=distance+'px'
    world.style.transform=tr(0,0,distance+shift)+rx(pitch)+ry(yaw)
    const sector=((Math.round(yaw/90)%4)+4)%4
    if(place.textContent!==faces[type][sector]){
      place.textContent=faces[type][sector]
      pins.forEach((p,i)=>p.setAttribute('aria-pressed',String(i===sector)))
    }
    const cone=Math.atan2(w*.52,distance)*180/Math.PI
    const rad=Math.PI/180
    const cp=Math.cos(pitch*rad),sp=Math.sin(pitch*rad)
    for(const t of targets){
      const rel=delta(t.head,yaw)
      const visible=Math.abs(rel)<cone+3
      t.node.tabIndex=visible?0:-1
      t.node.style.pointerEvents=visible?'auto':'none'
      if(!t.tag)continue
      // Project the foot position into the HUD so the 3D floor does not
      // cut through the captions, and keep type legible at every distance.
      const depth=t.radius*Math.cos(rel*rad)
      const ratio=distance/(cp*depth-sp*296-shift)
      const x=w/2+ratio*t.radius*Math.sin(rel*rad)
      const y=h/2+ratio*(cp*296+sp*depth)
      const show=visible&&ratio>0&&x>14&&x<w-14&&y>30&&y<h-43
      t.tag.hidden=!show
      if(show){
        const pad=Math.min(w*.215,25+t.tag.textContent.length*(h<500?6.5:8))
        t.tag.style.transform=tr(Math.round(clamp(x,pad,w-pad)),Math.round(y+4))+' translateX(-50%)'
      }
    }
  }
  function animate(){
    raf=0
    if(dead)return
    let changing=false
    for(const k in target){
      const d=target[k]-eye[k]
      if(!reduce&&Math.abs(d)>.005){eye[k]+=d*.19;changing=true}
      else eye[k]=target[k]
    }
    draw()
    if(changing)raf=requestAnimationFrame(animate)
  }
  function move(changes,instant=false){
    Object.assign(target,changes)
    target.pitch=clamp(target.pitch,-21,25)
    target.zoom=clamp(target.zoom,.78,1.65)
    if(instant)Object.assign(eye,target)
    if(!raf)raf=requestAnimationFrame(animate)
    helper.classList.add('sp-hide')
  }
  function focus(id){
    const t=targets.find(t=>t.id===id)
    if(t)move({yaw:target.yaw+delta(t.head,target.yaw),pitch:t.tilt,zoom:1.1})
  }
  function resize(){
    if(dead)return
    w=lens.clientWidth||innerWidth;h=lens.clientHeight||innerHeight
    f=Math.min(w*1.08,clamp(w*.556,h*.665,h*.95))
    draw()
  }
  function turn(by){
    const amount=w<h*1.08?45:90
    const y=Math.round(target.yaw/amount)*amount+by*amount
    move({yaw:y,pitch:initial.pitch,zoom:1})
  }
  const abort=new AbortController()
  const listen=(node,k,fn,opts={})=>node.addEventListener(k,fn,{signal:abort.signal,...opts})
  const blocked=()=>dead||!wrap.isConnected||wrap.closest('[inert],[hidden]')||document.querySelector('dialog[open]')
  const gesture=drag(wrap,lens,listen,(x,y)=>{
    move({yaw:target.yaw-x*64/f,pitch:target.pitch+y*55/f},true)
  },amount=>move({zoom:target.zoom+amount},true))
  listen(wrap,'animationend',e=>{
    if(e.target.classList.contains('sp-guest'))e.target.classList.remove('sp-greet')
  })
  listen(wrap,'click',e=>{
    e.stopPropagation()
    if(gesture(e)||blocked())return
    const b=e.target.closest('[data-sp-action]')
    if(!b)return
    const selected=b.dataset.spId||b.dataset.spName
    if(selected){
      saved[type]={...target}
      if(!reduce)targets.find(t=>t.id===selected)?.node.classList.add('sp-greet')
      focus(selected)
      onSelect?.(selected)
      return
    }
    switch(b.dataset.spAction){
      case 'prev':return turn(-1)
      case 'next':return turn(1)
      case 'goto':return move({yaw:target.yaw+delta(pins.indexOf(b)*90,target.yaw),pitch:initial.pitch,zoom:1})
      case 'plus':return move({zoom:target.zoom+.23})
      case 'minus':return move({zoom:target.zoom-.23})
      case 'reset':return move({...initial,yaw:target.yaw+delta(0,target.yaw)})
    }
  })
  listen(wrap,'wheel',e=>{
    if(blocked()||e.ctrlKey||e.metaKey)return
    e.preventDefault();move({zoom:target.zoom-clamp(e.deltaY/650,-.22,.22)})
  },{passive:false})
  listen(window,'keydown',e=>{
    if(blocked()||e.altKey||e.metaKey||e.ctrlKey)return
    const k=e.key
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','+','=','-','Home'].includes(k))return
    e.preventDefault();e.stopPropagation()
    if(e.repeat&&['ArrowLeft','ArrowRight','Home'].includes(k))return
    if(k==='ArrowLeft'||k==='ArrowRight')turn(k==='ArrowLeft'?-1:1)
    else if(k==='Home')move({...initial,yaw:target.yaw+delta(0,target.yaw)})
    else if(k==='ArrowUp'||k==='ArrowDown')move({pitch:target.pitch+(k==='ArrowUp'?6:-6)})
    else move({zoom:target.zoom+(k==='-'?-.2:.2)})
  },{capture:true})
  const watcher=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null
  watcher?.observe(wrap)
  listen(window,'resize',resize)
  resize()
  hintTimer=setTimeout(()=>helper.classList.add('sp-hide'),5500)
  function dispose(){
    if(dead)return
    dead=true;saved[type]={...target}
    clearTimeout(hintTimer);cancelAnimationFrame(raf);abort.abort();watcher?.disconnect()
    wrap.remove()
  }
  dispose.focus=focus
  return dispose
}
// A drag beginning over an interactive item may turn the view, but it may
// never activate the item on release. Pinches change the viewing distance.
function drag(wrap,surface,listen,pan,zoom){
  const fingers=new Map()
  let moved=false,span=0,total=0
  function distance(){
    const a=Array.from(fingers.values())
    return a.length===2?Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y):0
  }
  listen(surface,'pointerdown',e=>{
    if(e.button!==0)return
    if(!fingers.size){moved=false;total=0}
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    span=distance()
  })
  listen(window,'pointermove',e=>{
    const last=fingers.get(e.pointerId)
    if(!last)return
    const dx=e.clientX-last.x,dy=e.clientY-last.y
    last.x=e.clientX;last.y=e.clientY
    total+=Math.hypot(dx,dy)
    if(total<5&&!moved)return
    moved=true;wrap.classList.add('sp-grabbing')
    if(surface.hasPointerCapture&&!surface.hasPointerCapture(e.pointerId)&&e.buttons)surface.setPointerCapture(e.pointerId)
    if(fingers.size===2){
      const next=distance()
      if(span&&next)zoom((next-span)*.003)
      span=next
    }else if(fingers.size===1)pan(dx,dy)
  })
  function release(e){
    fingers.delete(e.pointerId)
    if(!fingers.size)wrap.classList.remove('sp-grabbing')
  }
  listen(window,'pointerup',release)
  listen(window,'pointercancel',release)
  listen(window,'blur',()=>{fingers.clear();wrap.classList.remove('sp-grabbing')})
  return e=>!!e.detail&&moved&&surface.contains(e.target)
}
function wallet(root,{onSelect}){
  const wrap=add(root,'section','sp-space sp-wallet-space')
  wrap.setAttribute('aria-label','米歇尔的皮夹')
  const stage=add(wrap,'div','sp-wallet-view')
  add(stage,'div','sp-wallet-rug')
  add(stage,'div','sp-wallet-shade')
  const rig=add(stage,'div','sp-wallet-rig')
  const spine=add(rig,'div','sp-wallet-spine')
  const right=group(spine,104),left=group(spine,-104)
  left.classList.add('sp-wing')
  for(const wing of [right,left]){
    for(let i=-5;i<=5;i+=2)plane(wing,'sp-hide-leather',0,0,i,209,294)
    plane(wing,'sp-leaf sp-outer',0,0,-7,209,294,ry(180),wing===left?'wallet-cover':'leather')
    plane(wing,'sp-leaf sp-inner',0,0,7,209,294,'',wing===left?'wallet-left':'leather')
  }
  const card=group(right,0,4,9,rz(6))
  card.classList.add('sp-photo-rig')
  plane(card,'sp-photo-back',0,0,-1,146,188,ry(180))
  plane(card,'sp-photo',0,0,0,146,188,'','photograph')
  plane(right,'sp-fold',0,63,11,186,141,'','lip')
  const box=add(wrap,'div','sp-wallet-controls')
  const note=add(box,'div','sp-wallet-note')
  const button=btn(box,'wallet','','查看')
  const labels=['拾起皮夹','掀开封面','轻拉照片','交还米歇尔']
  const notes=['地毯上掉了一只旧皮夹。','封面上压着两个字母，依稀能看出是 P 和 M。','夹层里露出一角相纸。','照片对折着，露出一位年轻姑娘的脸。']
  const helper=add(wrap,'div','sp-wallet-tip','拖动皮夹翻看正反面')
  const turn=btn(wrap,'reverse','↻','翻看另一面')
  const home=btn(wrap,'face','⌖','回到正面')
  let phase=0,yaw=0,pitch=0,zoom=1,dead=false,waiting=false,t=0
  const abort=new AbortController()
  const listen=(node,k,fn,opts={})=>node.addEventListener(k,fn,{signal:abort.signal,...opts})
  const blocked=()=>dead||!wrap.isConnected||wrap.closest('[inert],[hidden]')||document.querySelector('dialog[open]')
  function resize(){
    const w=wrap.clientWidth||innerWidth,h=wrap.clientHeight||innerHeight
    const scale=Math.min(w*.77/(phase<2?330:460),h*.49/340)*zoom
    stage.style.perspective=Math.max(690,h*1.4)+'px'
    rig.style.transform='scale3d('+scale+','+scale+','+scale+')'+rx((phase===0?54:phase===1?7:0)+pitch)+ry(yaw+(phase===0?-16:phase===1?12:phase===3?-5:-9))+rz(phase===0?-17:phase===1?5:-3)
  }
  function refresh(){
    wrap.dataset.step=phase
    note.textContent=notes[phase];button.textContent=labels[phase]
    button.title=labels[phase];button.setAttribute('aria-label',labels[phase])
    helper.textContent=phase===0?'拖动皮夹翻看正反面':phase<3?'拖动旋转，点击皮夹继续':'照片边上有一道磨白的折痕'
    left.style.transform=tr(-104,0,phase<2?16:0)+ry(phase<2?178:10)
    spine.style.transform=tr(phase<2?-104:0,phase===3?38:0,0)
    card.style.transform=phase===3?tr(4,-95,78)+rz(3)+' scale(1.21)':tr(0,4,9)+rz(6)
    yaw=0;pitch=0;zoom=1
    resize()
  }
  function act(){
    if(waiting||blocked())return
    if(phase===3){onSelect?.('wallet');return}
    phase++
    refresh()
    waiting=true
    t=setTimeout(()=>waiting=false,matchMedia('(prefers-reduced-motion: reduce)').matches?0:365)
  }
  const suppress=drag(wrap,stage,listen,(dx,dy)=>{
    yaw+=dx*.53;pitch=clamp(pitch-dy*.36,-72,72);resize()
  },a=>{zoom=clamp(zoom+a,.74,1.23);resize()})
  listen(wrap,'click',e=>{
    e.stopPropagation()
    if(blocked()||suppress(e))return
    const b=e.target.closest('button')
    if(b===turn){yaw+=180;resize();return}
    if(b===home){pitch=yaw=0;zoom=1;resize();return}
    if(b===button||rig.contains(e.target))act()
  })
  listen(window,'keydown',e=>{
    if(blocked()||e.ctrlKey||e.altKey||e.metaKey)return
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown',' ','Enter','Home'].includes(e.key))return
    if([' ','Enter'].includes(e.key)&&document.activeElement?.matches('button:focus-visible'))return
    e.preventDefault();e.stopPropagation()
    if(e.key==='Home'){yaw=pitch=0;zoom=1}
    else if(e.key===' '||e.key==='Enter'){if(!e.repeat)act();return}
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')yaw+=e.key==='ArrowRight'?22:-22
    else pitch=clamp(pitch+(e.key==='ArrowUp'?-8:8),-72,72)
    resize()
  },{capture:true})
  const watcher=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null
  watcher?.observe(wrap);listen(window,'resize',resize)
  refresh()
  return ()=>{dead=true;clearTimeout(t);watcher?.disconnect();abort.abort();wrap.remove()}
}
global.ExpressSpace={mount}
})(window)
