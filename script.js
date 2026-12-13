const audio = document.querySelector('#audio');
const stage = document.querySelector('#stage');

const pause = document.querySelector('#pause');
const lyrics = document.querySelector('#lyrics');
// Tempos estimados em segundos, relativos ao início do recorte.
const original = [
  [[2.35,'I'],[2.63,'remember'],[3.45,'his'],[3.95,'hands']],
  [[6.05,'And'],[6.35,'the'],[6.6,'way'],[7.25,'the'],[7.55,'mountains'],[8.95,'looked']],
  [[11.55,'The'],[11.83,'light'],[12.63,'shot'],[13.45,'diamonds'],[14.79,'from'],[15.09,'his'],[15.32,'eyes']],
  [[17.85,'Hungry'],[18.58,'for'],[18.85,'life']],
  [[20.94,'And'],[21.12,'thirsty'],[21.57,'for'],[21.81,'the'],[22.13,'distant'],[24.96,'river']]
];
const crimeLines = [
  [[5.57,'My'],[5.78,'love'],[6.05,'is'],[6.43,'wider'],[6.94,'than'],[7.16,'Victoria'],[7.93,'Lake']],
  [[9.28,'Taller'],[10.39,'than'],[10.55,'the'],[10.77,'Empire'],[11.39,'State']],
  [[12.06,'It'],[12.23,'dives'],[13.05,'and'],[13.32,'it'],[13.53,'jumps']],
  [[17.57,'I'],[17.81,"can't"],[18.22,'give'],[18.72,'you'],[19.09,'more'],[19.62,'than'],[19.93,'that']],
  [[21.89,'Surely'],[22.48,'you'],[22.71,'want'],[23.14,'me'],[23.57,'back']],
  [[27.8,'Is'],[28.37,'it'],[28.73,'a'],[29.19,'crime?']],
  [[33.86,'Is'],[34.39,'it'],[34.72,'a'],[35.2,'crime?']]
];
const tracks=[
  {title:'Is It a Crime',file:'is-it-a-crime.mp3',lines:crimeLines},
  {title:'Like a Tattoo',file:'musica.mp3',lines:original}
];
let lines=original;

let current=-1, frame;
// [linha, palavra, início da sustentação, fim vocal], em segundos do MP3.
// Índices começam em zero. As entradas da letra continuam independentes.
const holds=new Map([
  [original,[
    [0,3,4.94,5.82],  // hands
    [2,6,15.42,16.72], // eyes
    [3,2,19.00,20.38], // life
    [4,4,22.54,23.68], // distant
    [4,5,25.12,26.94]  // river
  ]],
  [crimeLines,[
    [2,4,13.72,17.12], // jumps
    [3,6,20.12,21.62], // that
    [4,4,23.76,27.08], // back
    [5,3,29.36,30.74], // crime?
    [6,3,35.36,36.82]  // crime?
  ]]
]);
function phrase(t){
  const quiet=motionPreference.matches;
  for(const [row,column,start,end] of holds.get(lines)){
    if(row!==current)continue;
    const span=lyrics.children[column];
    if(!span)continue;
    const phase=(t-start)/(end-start);
    if(quiet||phase<=0||phase>=1){
      if(span.style.scale)span.style.scale='';
      continue;
    }
    // Crescendo e relaxamento com velocidade nula nas duas pontas.
    const u=phase<.59?phase/.59:(1-phase)/.41;
    span.style.scale=String(1+.022*u*u*(3-2*u));
  }
}

function sync(){
  if(audio.ended || !stage.classList.contains('playing')) return;
  const t = audio.currentTime;
  const index = lines.findLastIndex(line => t >= line[0][0]);
  if(index !== current){
    current = index;
    lyrics.replaceChildren();
    if(index >= 0) lines[index].forEach(([time,word],i)=>{
      const span = document.createElement('span'); span.textContent = word;
      if(i===lines[index].length-1) span.classList.add('accent');
      lyrics.append(span);
    });
  }
  if(index>=0) [...lyrics.children].forEach((span,i)=>span.classList.toggle('visible',t>=lines[index][i][0]));
  phrase(t);
  frame=requestAnimationFrame(sync);
}
const $=id=>document.getElementById(id);
const shelf=$('shelf');
const sound=$('sound'), level=$('volume'), toggle=$('volumeButton'), panel=$('volumePanel');
function showVolume(open){
  panel.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  if(open)level.focus({preventScroll:true});
}
toggle.addEventListener('click',()=>showVolume(panel.hidden));
level.addEventListener('input',()=>{
  audio.volume=Number(level.value)/100;
  sound.classList.toggle('muted',audio.volume===0);
  level.setAttribute('aria-valuetext',level.value+'%');
});
document.addEventListener('pointerdown',e=>{
  if(!panel.hidden&&!sound.contains(e.target))showVolume(false);
});
document.addEventListener('focusin',e=>{
  if(!panel.hidden&&!sound.contains(e.target))showVolume(false);
});

const albums=[$('promise'),$('love')];
const buttons=[$('playCrime'),$('start')];
const records=[$('discCrime'),$('record')];
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let center=1,session=0,busy=false,requesting=false;
let direction=0,progress=0,goal=0,motion,drag=null,blockClick=false;
const units=[$('unitCrime'),$('unitLove')];
function flatten(){
  for(const unit of units){
    unit.classList.remove('tilting');
    unit.style.transform='';
    unit.style.boxShadow='';
  }
}
buttons.forEach((button,i)=>{
  button.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||e.buttons||drag||busy||direction||i!==center||reduced())return;
    const box=albums[i].getBoundingClientRect();
    const axis=n=>Math.max(-1,Math.min(1,n*2-1));
    const x=axis((e.clientX-box.left)/box.width);
    const y=axis((e.clientY-box.top)/box.height);
    const unit=units[i];
    unit.style.setProperty('--glint-x',(50+36*x)+'%');
    unit.style.setProperty('--glint-y',(50+33*y)+'%');
    unit.classList.add('tilting');
    unit.style.transform='perspective(1150px) rotateX('+(-y*3.2)+'deg) rotateY('+(x*3.8)+'deg)';
    unit.style.boxShadow=(-x*9)+'px '+(13-y*7)+'px 25px -8px rgba(20,14,27,.22)';
  });
  button.addEventListener('pointerleave',flatten);
});
window.addEventListener('blur',flatten);
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
motionPreference.addEventListener?.('change',()=>{
  if(stage.classList.contains('playing'))phrase(audio.currentTime);
  flatten();
  if(ending&&reduced())leave();
});

function theme(amount){
  const mix=(a,b)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*amount)).join(',')+')';
  // Promise: tecido #344155, sombra #221A29.
  stage.style.setProperty('--shade','rgba(34,26,41,'+(amount*.72)+')');
  stage.style.setProperty('--light',mix([255,255,255],[68,90,123]).replace('rgb(','rgba(').replace(')',',0.659)'));
  stage.style.setProperty('--ink',mix([51,41,31],[249,249,246]));
  stage.style.setProperty('--rule',mix([99,70,38],[201,223,233]).replace('rgb(','rgba(').replace(')',',0.35)'));
  stage.style.setProperty('--paper',mix([246,239,222],[52,65,85]));
  stage.style.setProperty('--accent',mix([136,57,37],[218,232,240]));
}
function rest(index){
  const transfer=buttons.includes(document.activeElement);
  center=index;
  theme(1-center);
  direction=progress=goal=0;
  albums.forEach((album,i)=>{
    album.hidden=i!==center;
    album.inert=i!==center;
    album.style.transform='';
    album.style.zIndex='';
    album.style.setProperty('--lift',0);
  });
  $('selection').textContent=tracks[center].title+' — Sade';
  if(transfer)buttons[center].focus({preventScroll:true});
}
rest(1);
function position(p){
  progress=p;
  theme(center===1?p:1-p);
  const width=$('scene').offsetWidth;
  const edge=innerWidth/2+width*.68+64;
  const outgoing=albums[center],incoming=albums[1-center];
  incoming.hidden=false;
  incoming.style.zIndex='2';
  outgoing.style.zIndex='1';
  const lift=Math.sin(Math.PI*p);
  incoming.style.setProperty('--lift',lift);
  incoming.style.setProperty('--cast',(-direction*width*.045)+'px');
  // Both sleeves overlap at mid-travel, regardless of viewport width.
  const travel=t=>width*.61*t+(edge-width*.61)*Math.pow(Math.max(0,(t-.54)/.46),2.4);
  outgoing.style.transform='translateX('+(-direction*travel(p))+'px) rotate('+(-direction*4*lift)+'deg) scale('+(1-.055*lift)+')';
  incoming.style.transform='translate('+direction*travel(1-p)+'px,'+(-width*.055*lift)+'px) rotate('+direction*3*lift+'deg) scale('+(1+.025*lift)+')';
}
function settle(target){
  cancelAnimationFrame(motion);
  goal=target;
  const from=progress,begin=performance.now();
  const duration=1050*Math.sqrt(Math.abs(target-from));
  function step(now){
    const t=Math.min(1,Math.max(0,(now-begin)/duration));
    if(t===1){rest(target?1-center:center);return}
    position(from+(target-from)*(.5-.5*Math.cos(Math.PI*t)));
    motion=requestAnimationFrame(step);
  }
  if(reduced()||duration<1)rest(target?1-center:center);
  else motion=requestAnimationFrame(step);
}
function navigate(sign){
  if(busy||drag)return;
  flatten();
  if(!direction)direction=sign;
  const target=sign===direction?1:0;
  if(target!==goal)settle(target);
}
$('prev').addEventListener('click',()=>navigate(-1));
$('next').addEventListener('click',()=>navigate(1));
document.addEventListener('keydown',e=>{
  if(e.target===level||busy||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  if(!e.repeat)navigate(e.key==='ArrowLeft'?-1:1);
});
buttons.forEach((button,index)=>{
  button.addEventListener('pointerdown',e=>{
    flatten();
    blockClick=true;
    if(e.button!==0||!e.isPrimary||busy||direction||index!==center||drag)return;
    blockClick=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!blockClick&&Math.hypot(dx,dy)<8)return;
    blockClick=true;
    if(!direction&&Math.abs(dx)<Math.abs(dy))return;
    drag.dx=dx;
    direction=dx<0?1:-1;
    if(!reduced())position(Math.min(1,Math.abs(dx)/($('scene').offsetWidth*.9)));
  });
  function finish(e){
    if(!drag||drag.id!==e.pointerId)return;
    const commit=e.type==='pointerup'&&Math.abs(drag.dx)>Math.min(85,$('scene').offsetWidth*.23);
    if(e.type!=='pointerup'||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=8)blockClick=true;
    drag=null;
    if(direction)settle(commit?1:0);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,finish);
  button.addEventListener('click',e=>{
    if(direction||drag||index!==center||(blockClick&&e.detail>0))return;
    return activate();
  });
});

async function arrive(){
  if(reduced())return;
  const moves=[buttons[center],$('scene'),records[center]].flatMap(el=>el.getAnimations()).filter(a=>a.transitionProperty==='transform'||a.animationName==='extract');
  await Promise.allSettled(moves.map(a=>a.finished));
}

const angles=[0,0];
let ending=false,brake,returnSlide;
function clearEnding(){
  ending=false;
  brake?.cancel();
  returnSlide?.cancel();
  brake=returnSlide=null;
  stage.classList.remove('returning');
}
async function finishTrack(){
  if(!busy||ending)return;
  if(reduced()){leave();return}
  const id=session;
  ending=true;
  cancelAnimationFrame(frame);
  pause.hidden=true;
  lyrics.replaceChildren();
  const record=records[center],press=record.querySelector('.press');
  const spin=press.getAnimations().find(a=>a.animationName==='spin');
  stage.classList.add('paused');
  if(spin){
    spin.pause();
    const {progress,duration}=spin.effect.getComputedTiming();
    const angle=angles[center]+(progress||0)*360;
    const ms=1400;
    // Constant angular deceleration from the current spin speed to zero.
    const stopAngle=angle+180*ms/duration;
    brake=press.animate([{transform:'rotate('+angle+'deg)'},{transform:'rotate('+stopAngle+'deg)'}],
      {duration:ms,easing:'cubic-bezier(0.333333,0.666667,0.666667,1)',fill:'both'});
    await brake.finished.catch(()=>{});
    if(id!==session)return;
    angles[center]=stopAngle%360;
    press.style.setProperty('--angle',angles[center]+'deg');
  }
  stage.classList.add('returning');
  stage.classList.remove('open');
  returnSlide=record.animate([
    {transform:'translateX(0)',easing:'cubic-bezier(.5,0,.6,1)'},
    {transform:'translateX(var(--reach,57%))',easing:'ease-in-out'},
    {transform:'translateX(10%)'}
  ],{duration:1550,fill:'both'});
  const moves=[buttons[center],$('scene')].flatMap(el=>el.getAnimations()).filter(a=>a.transitionProperty==='transform');
  await Promise.allSettled([returnSlide.finished,...moves.map(a=>a.finished)]);
  if(id===session)leave();
}

function leave(){
  if(stage.classList.contains('playing')&&!ending&&!reduced()){
    stage.classList.add('relighting');
    setTimeout(()=>stage.classList.remove('relighting'),1450);
  }
  clearEnding();
  session++;
  busy=requesting=false;
  cancelAnimationFrame(frame);
  audio.pause();
  audio.currentTime=0;
  lyrics.replaceChildren();
  stage.classList.remove('playing','paused','open');
  $('controls').hidden=true;
  $('error').textContent='';
  shelf.hidden=false;
  buttons[center].inert=false;
  buttons[center].focus({preventScroll:true});
}
async function requestPlay(id){
  if(requesting||id!==session)return;
  requesting=true;
  $('error').textContent='';
  try{
    await audio.play();
    if(id!==session)return;
    stage.classList.remove('paused');
    stage.classList.add('playing');
    pause.textContent='Pausar';
    cancelAnimationFrame(frame);
    sync();
  }catch(error){
    if(id!==session)return;
    pause.textContent='Tocar';
    $('error').textContent=error.name==='NotAllowedError'?'Toque em Tocar para liberar o áudio.':'Não foi possível tocar. Tente novamente.';
  }finally{
    if(id===session){
      requesting=false;
      pause.hidden=false;
      pause.focus({preventScroll:true});
    }
  }
}

async function activate(){
  if(busy)return;
  flatten();
  busy=true;
  const index=center;
  const id=++session;
  stage.classList.remove('relighting');
  stage.classList.toggle('cool',index===0);
  const track=tracks[index];
  lines=track.lines;
  if(audio.getAttribute('src')!==track.file)audio.src=track.file;
  pause.hidden=true;
  buttons[center].inert=true;
  shelf.hidden=true;
  $('title').textContent=track.title;
  $('controls').hidden=false;
  $('back').focus({preventScroll:true});
  if(id!==session)return;
  stage.classList.add('open');
  if(!reduced())await arrive();
  if(id!==session)return;
  current=-1;
  audio.currentTime=0;
  await requestPlay(id);
}

pause.addEventListener('click',()=>{
  if(ending||requesting||!busy)return;
  if(audio.paused)return requestPlay(session);
  audio.pause();
  phrase(audio.currentTime);
  cancelAnimationFrame(frame);
  stage.classList.add('paused');
  pause.textContent='Continuar';
});
audio.addEventListener('ended',finishTrack);
$('back').onclick=leave;
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!panel.hidden){showVolume(false);toggle.focus({preventScroll:true});return}
  if(busy)leave();
});


