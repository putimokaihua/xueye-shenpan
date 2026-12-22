/* Original Web Audio sound design. Music credits and licenses are also in audio/credits.txt. */
(() => {
  'use strict';
  const tracks = {
 "home": [
  "Ghost Dance",
  "1100573",
  "标题画面"
 ],
 "station": [
  "Frost Waltz (Alternate)",
  "1100531",
  "车站"
 ],
 "lounge": [
  "Night on the Docks - Sax",
  "1100137",
  "餐车"
 ],
 "suspense": [
  "Unnatural Situation",
  "1100464",
  "悬疑"
 ],
 "night": [
  "Aftermath",
  "1100575",
  "雪夜"
 ],
 "search": [
  "Comfortable Mystery 3",
  "1100536",
  "调查"
 ],
 "crisis": [
  "Constance",
  "1100850",
  "危机"
 ],
 "truth": [
  "Dark Dance",
  "1100398",
  "揭案"
 ],
 "ballroom": [
  "Grand Dark Waltz Allegretto",
  "2100019",
  "舞会"
 ],
 "good": [
  "Long Road Ahead",
  "1100588",
  "余韵"
 ],
 "bad": [
  "Lost Time",
  "1500032",
  "落幕"
 ],
 "library": [
  "Comfortable Mystery 2",
  "1100537",
  "卷宗"
 ]
};
  const credits = Object.entries(tracks).map(([key,[title,id,label]])=>({
    title,info:label+'　Kevin MacLeod (incompetech.com) · CC BY 4.0',
    url:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN'+id
  }));
  credits.push({title:'音乐授权与制作',info:'CC BY 4.0　音乐已裁剪、转码、调整响度，部分合并声道，舞会采用节选。交互及环境音效由 Web Audio 合成。',url:'https://creativecommons.org/licenses/by/4.0/'});
  const base=new URL('audio/',document.currentScript?.src||document.baseURI);
  let music=.54,sfx=.62,paused=false,open=false,key='home',ctx,bus,noise,air,transit,frame,lastHover=-1;
  let current=null;
  const decks=[];
  const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
  const stopped=()=>paused||document.hidden;
  function init(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC||ctx)return;
    ctx=new AC();
    bus=ctx.createGain();
    bus.gain.value=sfx;
    bus.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const breeze=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),lfo=ctx.createOscillator(),depth=ctx.createGain();
    breeze.buffer=noise; breeze.loop=true;filter.type='bandpass';filter.frequency.value=340;filter.Q.value=.9;
    lfo.frequency.value=.12;depth.gain.value=150;lfo.connect(depth);depth.connect(filter.frequency);
    air=ctx.createGain();air.gain.value=0;
    breeze.connect(filter);filter.connect(air);air.connect(bus);lfo.start();breeze.start();
  }
  function deck(){
    const el=new Audio();
    el.loop=true;el.preload='auto';el.volume=0;el.playsInline=true;
    const d={el,level:0,route:null,key:''};
    // file:// media are opaque to Web Audio. Keep the element directly audible there.
    if(ctx&&(location.protocol!=='file:'||window.XIII_AUDIO)){
      try{
        const gain=ctx.createGain();
        gain.gain.value=0;
        ctx.createMediaElementSource(el).connect(gain);gain.connect(ctx.destination);
        d.route=gain;el.volume=1;
      }catch{}
    }
    return d;
  }
  function level(d){
    const v=clamp(d.level*music*.67);
    if(d.route)d.route.gain.setTargetAtTime(v,ctx.currentTime,.016);
    else {d.el.muted=v===0;d.el.volume=v;}
  }
  function play(d){
    if(!stopped()&&d.el.paused&&music>0)d.el.play()?.catch(()=>{});
  }
  function mix(){
    if(!open||stopped())return;
    if(!current||current.key!==key){
      const d=decks.find(e=>e!==current);
      if(d.key!==key){
        d.el.pause();d.level=0;d.key=key;
        if(d.route)d.route.gain.value=0;
        level(d);
        d.el.src=window.XIII_AUDIO?.[key]||new URL((key==='search'?'mystery':key)+'.mp3',base).href;
      }
      current=d;
      play(current);
      cancelAnimationFrame(frame);
      const start=performance.now(),from=decks.map(v=>v.level);
      function fade(t){
        const p=clamp((t-start)/1000);
        decks.forEach((v,i)=>{
          v.level=v===current?from[i]+(1-from[i])*Math.sin(p*Math.PI/2):from[i]*Math.cos(p*Math.PI/2);
          level(v);
          if(p>=1&&v!==current)v.el.pause();
        });
        if(p<1)frame=requestAnimationFrame(fade);
      }
      frame=requestAnimationFrame(fade);
      if(air)air.gain.setTargetAtTime(({home:.045,station:.025,night:.116,search:.04,suspense:.063,bad:.045})[key]||0,ctx.currentTime,.55);
    }else play(current);
  }
  function unlock(){
    if(stopped())return;
    if(!open){
      try{init()}catch{}
      decks.push(deck(),deck());
      open=true;
    }
    if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
    mix();
  }
  function sync(){
    if(!open)return;
    if(stopped()){
      decks.forEach(d=>d.el.pause());
      ctx?.suspend().catch(()=>{});
    }else unlock();
  }
  function scene(k){key=Object.hasOwn(tracks,k)?k:'home';mix();}
  function set(m,v){
    music=clamp(m);sfx=clamp(v);
    if(bus)bus.gain.setTargetAtTime(sfx,ctx.currentTime,.02);
    decks.forEach(d=>{level(d);if(!music)d.el.pause();});
    mix();
  }
  function pause(v){paused=!!v;sync();}
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  // Short envelopes, resonant partials and pitch glides for foley and cues.
  function burst(offset,hz,amp,len,kind='sine',end=hz,attack=.003){
    const t=ctx.currentTime+offset,g=ctx.createGain();
    let src,pitch;
    if(kind==='noise'){
      src=ctx.createBufferSource();src.buffer=noise;
      const filter=ctx.createBiquadFilter();filter.type='bandpass';pitch=filter.frequency;
      filter.Q.value=.65;src.connect(filter);filter.connect(g);
    }else{src=ctx.createOscillator();src.type=kind;pitch=src.frequency;src.connect(g);}
    pitch.setValueAtTime(hz,t);
    pitch.exponentialRampToValueAtTime(end,t+len);
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(amp,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+len);
    g.connect(bus);
    if(kind==='noise')src.start(t,Math.random());else src.start(t);
    src.stop(t+len+.01);
  }
  const hiss=(t,h,a,l,r=h,at)=>burst(t,h,a,l,'noise',r,at);
  function ring(t,h,a,len){
    burst(t,h,a,len);burst(t,h*2.71,a*.24,len*.62);burst(t,h*4.22,a*.12,len*.38);
  }
  function thump(t,a){
    hiss(t,700,a,.145,150);
    burst(t,145,a*.56,.26,'sine',60);
  }
  function fx(k){
    if(!open||!ctx||!bus||!sfx||stopped())return;
    const tick=()=>hiss(0,2700,.12,.049,1200);
    switch(k){
      case 'hover':
        if(ctx.currentTime-lastHover<.095)return;
        lastHover=ctx.currentTime;hiss(0,2800,.048,.055);burst(0,775,.023,.08);break;
      case 'click':tick();burst(0,480,.079,.091,'triangle',255);hiss(.052,1200,.063,.071);break;
      case 'page':hiss(0,2600,.12,.22,800,.03);hiss(.042,1100,.21,.26,5300,.06);hiss(.132,3900,.07,.1,900);break;
      case 'save':thump(0,.16);ring(.08,698,.11,.8);ring(.2,1046,.079,1);break;
      case 'collect':tick();[523,784,1046].forEach((f,i)=>ring(i*.075,f,.084,.95));break;
      case 'bell':ring(0,685,.19,2.3);ring(.34,685,.116,2.2);break;
      case 'door':tick();burst(.065,250,.05,.64,'triangle',470,.08);hiss(.08,620,.185,.51,1500);thump(.41,.33);break;
      case 'whistle':
        hiss(0,920,.2,2.21,1740,.12);
        [311,372,454,623].forEach(f=>burst(.06,f*.968,.079,2.88,'triangle',f*1.055,.31));break;
      case 'shot':hiss(0,3200,.42,.22,440);hiss(.016,650,.58,.62,120);burst(.005,181,.28,.63,'sine',40);hiss(.19,780,.22,1.18,290);break;
      case 'train':hiss(0,138,.43,2.8,415,.52);for(let i=0;i<5;i++){thump(i*.37,.16);thump(i*.37+.12,.12);}break;
      case 'glass':ring(0,1362,.107,1.28);ring(.076,1608,.072,1.2);break;
      case 'wind':hiss(0,270,.22,2.8,810,.38);hiss(.24,710,.14,2.5,205,.51);break;
      case 'stamp':thump(0,.29);hiss(.07,2400,.18,.085);break;
      case 'solve':[392,523,622,784].forEach((f,i)=>ring(.104*i,f,.097,1.5));break;
      case 'error':burst(0,213,.08,.24,'triangle',146);burst(.12,182,.07,.28,'triangle',127);break;
      case 'reveal':hiss(0,310,.21,1.7,4400,.44);[196,293,415,587].forEach((f,i)=>burst(.06*i,f,.091,2.9,'sine',f,.28));ring(.42,1046,.077,2);break;
    }
  }
  window.Sound={unlock,scene,fx,set,pause,credits};
})();
