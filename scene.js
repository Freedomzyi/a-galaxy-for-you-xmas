'use strict';
const $ = id => document.getElementById(id);
const canvas = $('film'), back = canvas.getContext('2d', {alpha:false});
const frontLayer=document.createElement('canvas');frontLayer.id='foreground';frontLayer.setAttribute('aria-hidden','true');canvas.after(frontLayer);frontLayer.hidden=true;
const fore=frontLayer.getContext('2d');let ctx=back,relief=null;
const backdrop=document.createElement('canvas');let skyKey='';
const openButton = $('open'), sound = $('sound'), replay = $('again'), music = $('music');
const nav = document.querySelector('nav'), wish = $('wish');
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const clamp = x => Math.min(1, Math.max(0, x));
function ease(a,b,t){const k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
function between(a,b,k){return a+(b-a)*k}
let seed=174821;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const particles=Array.from({length:1550},()=>({u:random(),v:random(),z:random(),a:random()*TAU,b:random(),j:random()-.5}));
const colors=['#ffe4ec','#ffe0a8','#ff9dcf','#e4c8ff','#fffaf0'];
function stamp(color,cross){
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),rad=g.createRadialGradient(32,32,0,32,32,32);
  rad.addColorStop(0,'white');rad.addColorStop(.08,color);rad.addColorStop(.25,color+'86');rad.addColorStop(1,color+'00');g.fillStyle=rad;g.fillRect(0,0,64,64);
  if(cross){g.translate(32,32);g.fillStyle='#fff5e9';for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(-1.4,0);g.quadraticCurveTo(-.55,-5,0,-30);g.quadraticCurveTo(.55,-5,1.4,0);g.fill()}}
  return c;
}
const mist=colors.map(c=>stamp(c,false)), gems=colors.map(c=>stamp(c,true));
const art={};
function loadArt(name){return new Promise(resolve=>{const img=new Image();img.onload=()=>{art[name]=img;resolve(true)};img.onerror=()=>resolve(false);img.src='art/'+name+'.webp'})}
const assets=Promise.all(['sky','box','lid','tree','heart','butterfly'].map(loadArt));
let W,H,unit,dpi,quality=1,slow=0,last=0,clock=0,elapsed=-1,raf=0,wasPlaying=false,driftX=0,targetX=0,announced=false;
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;unit=Math.min(W,H*.77);
  dpi=Math.min(window.devicePixelRatio||1,quality<.6?.72:quality<.7?.88:quality<.85?1.2:1.65,Math.sqrt(2200000/(W*H)));
  canvas.width=Math.round(W*dpi);canvas.height=Math.round(H*dpi);frontLayer.width=canvas.width;frontLayer.height=canvas.height;skyKey='';
}
window.addEventListener('resize',resize);resize();
window.addEventListener('pointermove',e=>{targetX=(e.clientX/W-.5)*2},{passive:true});
function draw(img,x,y,w,h,alpha=1){if(!img||alpha<=0||w<=0||h<=0)return;ctx.globalAlpha=clamp(alpha);ctx.drawImage(img,x-w/2,y-h/2,w,h)}
function spark(x,y,r,color,alpha,cross=false){if(r<.12||alpha<.025)return;draw((cross?gems:mist)[color],x,y,r*2,r*2,alpha)}
function snowflake(x,y,r,angle,opacity){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle='#fff2ef';ctx.lineWidth=Math.max(.6,r*.09);ctx.globalAlpha=opacity;ctx.beginPath();
  for(let j=0;j<6;j++){ctx.rotate(TAU/6);ctx.moveTo(0,0);ctx.lineTo(0,-r);ctx.moveTo(-r*.25,-r*.5);ctx.lineTo(0,-r*.72);ctx.lineTo(r*.25,-r*.5)}ctx.stroke();ctx.restore();
}
function heavens(t){
  const n=Math.floor((W>H?153:96)*quality);
  for(let i=0;i<n;i++){
    const p=particles[i],x=(p.u*W+sin(t*.17+p.a)*9+driftX*(2+8*p.z)+W)%W;
    const y=((p.v*H+t*(2+p.z*9))%(H+28))-14;
    let a=.36+.32*sin(p.a+t*(.45+p.b));
    if(i%19===0)snowflake(x,y,3+5*p.z,t*.08+p.a,.27+p.z*.35);
    else spark(x,y,(1.4+p.z*3)*(i%9===0?2.3:1),i%5,.23+a,i%9===0)
  }
}
function layout(e){
  const zoom=ease(0,3.8,e)*.064-ease(5,12,e)*.064,depart=ease(8,17,e);
  const giftSize=Math.min(unit*1.02,H*.59)*(1+zoom)*(1-.63*depart);
  const giftY=between(H*.765-giftSize*.365,H*.79,depart),x=W/2+driftX*3;
  const ratio=art.tree?art.tree.width/art.tree.height:.82;
  const th=Math.min(H*.625,unit*.94/ratio),tw=th*ratio,base=H*.771;
  return {x,giftSize,giftY,base,th,tw,tip:base-th};
}
function ground(x,y,w,a,t){
  if(a<.01)return;ctx.save();ctx.translate(x,y);ctx.scale(1,.17);
  for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(0,0,w*(.92+k*.05),w*(.88+k*.05),0,0,TAU);ctx.strokeStyle=['#fbd2e7','#fff0c0','#ffaddc'][k];ctx.globalAlpha=a*(.22+.08*sin(t+k));ctx.lineWidth=1.2;ctx.stroke()}ctx.restore();
}
function gift(L,t,e){
  const {x,giftSize:s,giftY:y}=L,fade=1-ease(12,17,e),open=ease(2.7,8.1,e),slip=ease(0,4,e);
  if(fade<=0)return;
  groundLight(x,y+s*.365,s*.54,fade);ground(x,y+s*.37,s*.46,fade*.6,t);
  draw(art.box,x,y,s,s,fade);
  silk(L,t,e);const seam=y-.10*s;
  spark(x,seam,s*(.09+.23*open),0,fade*(.12+.66*slip));
  ctx.save();ctx.translate(x-open*s*.23,y-open*s*.265+sin(t*1.3)*.6);ctx.rotate(open*-.32+slip*.02*sin(t*1.3));
  const lid=art.lid;
  if(lid){
    // Warping individual ribbon rows lets the silk relax before the lid lifts.
    for(let i=0;i<24;i++){const f=i/24,h=lid.height/24,wave=sin(f*11+t*1.3)*slip*s*.011*(1-f);ctx.globalAlpha=fade;ctx.drawImage(lid,0,i*h,lid.width,h,-s/2+wave,(f-.5)*s,s,s/24+.4)}
  }
  ctx.restore();
  for(let i=0;i<23;i++){const p=particles[100+i],ang=t*.19+p.a;const px=x+cos(ang)*s*(.34+p.z*.14),py=y+s*(p.v-.5)*.71+sin(ang)*s*.05;
    spark(px,py,(2+9*Math.pow(Math.max(0,sin(t*1.9+p.a)),10))*unit/420,i%5,fade*(.27+.53*p.b),true)}
}
function plume(L,t,e){
  const power=ease(2.5,5.4,e)*(1-ease(13.5,21,e));if(power<.005)return;
  const len=between(.09,.64,ease(3,10,e))*H;
  const y0=L.giftY-L.giftSize*.10;const radius=unit*between(.045,.36,ease(3,11,e));
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<Math.floor(660*quality);i++){
    const p=particles[i],u=(p.u+t*(.095+.018*p.b))%1,ang=u*10.5-t*.85+p.j*(.42+p.z);
    const bend=sin(u*7.8-t*.28)*u*radius*.38;
    const rad=radius*(.05+.83*u)*(.78+.25*p.z);
    const x=L.x+bend+cos(ang)*rad+p.j*unit*.06*u,y=y0-u*len+sin(ang)*rad*.23+p.j*12;
    const a=power*(.42+.45*p.z)*Math.min(1,(1-u)*7);
    dustDot(x,y,(1.4+p.b*3.4+(i%31===0?5:0))*unit/420,i%5,a,i%31===0)
  }
  spark(L.x,y0,L.giftSize*.22,1,power*.86);ctx.globalCompositeOperation='source-over';
}
function treeBody(L,t,e){
  const tree=art.tree,formed=ease(9,23,e);if(!tree||!formed)return;
  // Each horizontal band comes into focus at its own height. Its lateral phase
  // follows the projected depth of a slowly turning decorated branch layer.
  const slices=64;const row=tree.height/slices;
  for(let i=0;i<slices;i++){const f=(i+.5)/slices;const reveal=ease(1-f-.12,1-f+.10,formed*1.13);if(!reveal)continue;
    const sway=sin(t*.19+f*.85)*L.tw*(.004+f*.012),float=(1-reveal)*L.th*.065;
    ctx.globalAlpha=reveal;ctx.drawImage(tree,0,i*row,tree.width,row,L.x-L.tw/2+sway+(1-reveal)*sin(f*14+t)*12,L.tip+i*L.th/slices-float,L.tw,L.th/slices+.55)
  }
}
function orbit(L,t,e,front){
  const grown=ease(8.7,22.3,e);if(!grown)return;
  const density=Math.floor(860*quality), spin=t*.155;
  for(let i=0;i<density;i++){
    const p=particles[320+i],v=p.u;
    if(v>grown+.045)continue;
    const ang=v*TAU*3.65+spin+(p.j*.4),depth=sin(ang);
    if((depth>0)!==front)continue;
    const radius=L.tw*(.505*Math.pow(1-v,.85)+.018)*(1+(p.v-.5)*.115);
    const x=L.x+cos(ang)*radius,y=L.base-v*L.th+depth*(radius*.204)+(p.b-.5)*L.th*.018;
    const age=clamp((grown+.045-v)*17);const glint=Math.pow(Math.max(0,sin(t*2.4+p.a*3)),12);
    dustDot(x,y,(1.6+p.z*3.9+(i%16===0?glint*7:0))*unit/400,i%4,(.31+.42*p.b)*age*(front?1:.72),i%16===0)
  }
}
function crown(L,t,e){
  const gather=ease(21.8,25.8,e),pulse=Math.exp(-Math.pow((e-25.8)/.85,2));if(gather<=0)return;
  const size=Math.min(L.tw*.196,L.th*.177),x=L.x,y=L.tip-size*.31;
  for(let i=0;i<72;i++){const p=particles[100+i],a=p.a;const k=1-gather;
    const hx=sin(a)**3,hy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16;
    spark(x+hx*size*.45+k*cos(a+t)*L.tw*.44,y+hy*size*.48+k*sin(a+t)*L.th*.20,1.6+p.b*2,i%4,.64*gather)}
  spark(x,y,size*(.68+pulse*.85),2,.32*gather+pulse*.46);
  const h=art.heart?size*art.heart.height/art.heart.width:size;
  draw(art.heart,x,y,size*gather,h*gather,gather);
  spark(x-size*.18,y-h*.21,size*(.13+.19*Math.pow(Math.max(0,sin(t*1.3)),8)),1,gather,true);
}
function life(L,t,e){
  const k=ease(4,8,e);if(!k)return;
  for(let i=0;i<5;i++){
    const p=particles[42+i],ang=t*(.18+i*.016)+p.a+i*1.4,r=L.tw*(.41+.10*p.z);
    const x=L.x+cos(ang)*r,y=L.base-L.th*(.17+i*.174)+sin(ang*1.4)*L.th*.081;
    const w=unit*(.045+p.z*.045);ctx.save();ctx.translate(x,y);ctx.rotate(sin(ang)*.27);
    draw(art.butterfly,0,0,w*(.45+.55*Math.abs(sin(t*2.8+p.a))),w*.87,k*(.68+.25*p.z));ctx.restore()
  }
}
function render(t,e){
  ctx=back;ctx.setTransform(dpi,0,0,dpi,0,0);ctx.globalAlpha=1;
  if(art.sky){
    const key=W+'x'+H+'@'+dpi;if(key!==skyKey){
      backdrop.width=canvas.width;backdrop.height=canvas.height;
      const g=backdrop.getContext('2d'),w=backdrop.width,h=backdrop.height;
      if(W/H<1){g.drawImage(art.sky,0,0,w,h)}
      else{
        g.drawImage(art.sky,0,0,w,h);
        const paint=document.createElement('canvas');paint.width=w;paint.height=h;const pg=paint.getContext('2d');const sw=h*art.sky.width/art.sky.height;
        pg.drawImage(art.sky,(w-sw)/2,0,sw,h);pg.globalCompositeOperation='destination-in';const fade=pg.createLinearGradient((w-sw)/2,0,(w+sw)/2,0);fade.addColorStop(0,'transparent');fade.addColorStop(.18,'black');fade.addColorStop(.82,'black');fade.addColorStop(1,'transparent');pg.fillStyle=fade;pg.fillRect(0,0,w,h);g.drawImage(paint,0,0)
      }
      g.fillStyle='rgba(30,13,49,.24)';g.fillRect(0,0,w,h);const shadow=g.createRadialGradient(w*.5,h*.53,0,w*.5,h*.53,h*.54);shadow.addColorStop(0,'#22102e44');shadow.addColorStop(1,'#22102e00');g.fillStyle=shadow;g.fillRect(0,0,w,h);skyKey=key;document.documentElement.classList.add('painted')
    }
    const z=quality>.7?1.017+.011*sin(t*.082):1,dx=(W*z-W)/2,dy=(H*z-H)/2;
    ctx.drawImage(backdrop,-dx+dx*.33*sin(t*.073),-dy,W*z,H*z)
  }else {ctx.fillStyle='#29142b';ctx.fillRect(0,0,W,H)}
  driftX+=(targetX-driftX)*.024;heavens(t);const L=layout(e);
  groundLight(L.x,L.base,L.tw*.67,ease(10,18,e));ground(L.x,L.base,L.tw*.58,ease(10,18,e),t);
  orbit(L,t,e,false);gift(L,t,e);streamLight(L,t,e);plume(L,t,e);
  let gpu=false;
  if(relief&&quality>.7&&e>9)gpu=relief.paint(L,t,ease(9,23,e),Math.min(dpi,1.6));
  if(gpu){frontLayer.hidden=false;ctx=fore;ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,W,H)}
  else{frontLayer.hidden=true;if(relief)relief.hide();treeBody(L,t,e)}
  orbit(L,t,e,true);foot(L,t,e);treeLights(L,t,e);crown(L,t,e);life(L,t,e);smallHearts(L,t,e);
  if(e>=28&&!announced){wish.innerHTML='<span class="name">王平，</span><span class="script">Merry Christmas</span>';announced=true}
  if(announced){const k=ease(28,34,e);wish.style.opacity=k;wish.style.transform='translateY('+((1-k)*14)+'px)';if(e>=34)replay.hidden=false}
  ctx.globalAlpha=1
}
function sustain(){
  // Seek while iOS still considers this the user's active playback session.
  if(elapsed>=0&&!music.paused&&music.currentTime>=71.92)music.currentTime=36;
}
music.addEventListener('timeupdate',sustain);
function loop(now){
  sustain();
  const dt=last?Math.max(0,(now-last)/1000):0;last=now;clock+=dt;if(elapsed>=0)elapsed+=dt;
  if(dt>.034&&dt<.25)slow++;else slow=Math.max(0,slow-.3);
  if(slow>12&&quality>.55){quality=Math.max(.55,quality-.17);document.documentElement.classList.toggle('economy',quality<.7);slow=0;resize()}
  render(clock,elapsed);raf=requestAnimationFrame(loop)
}
function stateAudio(){const off=music.muted||music.paused;sound.classList.toggle('muted',off);sound.setAttribute('aria-label',off?'播放音乐':'关闭音乐');sound.setAttribute('aria-pressed',String(!off))}
function playAudio(){const result=music.play();if(result)result.catch(stateAudio)}
function start(){elapsed=0;announced=false;wish.textContent='';wish.style.opacity=0;replay.hidden=true;nav.hidden=false;$('world').classList.add('playing');openButton.classList.add('leaving');openButton.disabled=true;setTimeout(()=>{openButton.hidden=true},700);music.currentTime=0;playAudio()}
openButton.addEventListener('click',start);replay.addEventListener('click',start);
sound.addEventListener('click',()=>{if(music.muted||music.paused){music.muted=false;playAudio()}else music.muted=true;stateAudio()});
music.addEventListener('ended',()=>{music.currentTime=36;if(!document.hidden)playAudio()});
['playing','pause','volumechange'].forEach(n=>music.addEventListener(n,stateAudio));
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);wasPlaying=!music.paused;music.pause()}else{last=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);if(wasPlaying&&elapsed>=0)playAudio()}});
loadArt('foot');
assets.then(results=>{if(art.tree){try{relief=crystalRenderer(art.tree)}catch(error){relief=null}}if(results.every(Boolean))openButton.disabled=false;else{openButton.disabled=false;openButton.addEventListener('click',()=>{if(!art.box||!art.tree)location.reload()},{once:true,capture:true})}});
raf=requestAnimationFrame(loop);
