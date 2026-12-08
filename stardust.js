// Continuous tapered silk and light bands, projected along space curves.
function band(points, core, edge){
  if(points.length<2)return;
  const left=[],right=[];
  for(let i=0;i<points.length;i++){const p=points[i],n=points[Math.min(i+1,points.length-1)],prev=points[Math.max(i-1,0)];
    const dx=n.x-prev.x,dy=n.y-prev.y,inv=p.r/(Math.hypot(dx,dy)||1);
    left.push([p.x-dy*inv,p.y+dx*inv]);right.push([p.x+dy*inv,p.y-dx*inv])
  }
  ctx.beginPath();ctx.moveTo(...left[0]);for(const p of left)ctx.lineTo(...p);
  for(let j=right.length-1;j>=0;j--)ctx.lineTo(...right[j]);ctx.closePath();ctx.fillStyle=core;ctx.fill();
  ctx.beginPath();ctx.moveTo(...left[0]);for(const p of left)ctx.lineTo(...p);ctx.strokeStyle=edge;ctx.lineWidth=.8;ctx.stroke()
}
function silk(L,t,e){
  const k=ease(.4,4.6,e)*(1-ease(9.5,14,e));if(k<.01)return;
  const o=ease(2.7,8.1,e),s=L.giftSize;
  for(const sign of [-1,1]){const points=[];
    for(let i=0;i<=40;i++){const u=i/40,twist=u*7-t*.85;
      points.push({x:L.x-o*s*.23+sign*s*(.12+u*.48+sin(twist)*u*.12),
        y:L.giftY-s*(.195+.28*o)+s*(u*.36+sin(u*6+t*.8)*u*.19),
        r:s*.032*(.7+.3*sin(u*4))*(.22+.78*Math.abs(cos(twist)))*Math.min(1,(1-u)*12)})
    }
    const grad=ctx.createLinearGradient(0,L.giftY-s*.3,0,L.giftY+s*.2);
    grad.addColorStop(0,'#fce1f0');grad.addColorStop(.31,'#b75182');grad.addColorStop(.54,'#ffe5eb');grad.addColorStop(.75,'#bb568e');grad.addColorStop(1,'#f8b0ca');
    ctx.globalAlpha=k*.85;band(points,grad,'#ffdfac');
  }
}
function streamLight(L,t,e){
  const k=ease(3,6,e)*(1-ease(15,21,e));if(k<.01)return;
  const len=between(.14,.67,ease(3,9.8,e))*H;
  const y0=L.giftY-L.giftSize*.10,r=unit*between(.08,.37,ease(3,9,e));
  ctx.globalCompositeOperation='lighter';
  for(let j=0;j<8;j++){const ps=[];
    for(let i=0;i<=88;i++){const u=i/88,a=u*12.7-t*.88+j*.12+sin(u*18+j+t*.3)*.075;
      const rr=r*(.02+.95*Math.pow(u,.74));ps.push({x:L.x+cos(a)*rr+sin(u*6-t*.25)*rr*.24,
      y:y0-u*len+sin(a)*rr*.21,r:(j%3===0?unit*.015:unit*.003)*(Math.sin(u*Math.PI)**.66)*(.25+.75*Math.abs(sin(a)))})}
    ctx.globalAlpha=k*(j%3===0?.16:.27);band(ps,j%2?'#ff84c3':'#ecb8ff',j%3?'#ffd3a6':'#fff0e2')
  }
  // Diverging shafts inside the mouth of the crystal box.
  for(let i=0;i<9;i++){const p=particles[i];const xx=L.x+(p.u-.5)*r*1.22,yy=y0-len*(.15+.38*p.b);
    const g=ctx.createLinearGradient(L.x,y0,xx,yy);g.addColorStop(0,'#ffedc5');g.addColorStop(1,'#ff80c800');
    ctx.fillStyle=g;ctx.globalAlpha=k*.21;ctx.beginPath();ctx.moveTo(L.x+(p.v-.5)*12,y0);ctx.lineTo(xx-4,yy);ctx.lineTo(xx+4,yy);ctx.closePath();ctx.fill()}
  ctx.globalCompositeOperation='source-over'
}
function dustDot(x,y,r,color,a,cross){
  if(cross||r>4){spark(x,y,r,color,a,cross);return}
  ctx.fillStyle=colors[color];ctx.globalAlpha=clamp(a);ctx.fillRect(x,y,Math.max(.72,r*.57),Math.max(.72,r*.57))
}
function groundLight(x,y,w,a){
  if(a<.01)return;ctx.save();ctx.translate(x,y);ctx.scale(1,.15);
  const gr=ctx.createRadialGradient(0,0,0,0,0,w);gr.addColorStop(0,'#5e274ccf');gr.addColorStop(.52,'#c06e9699');gr.addColorStop(.83,'#ffabe44d');gr.addColorStop(1,'#fbb1db00');ctx.fillStyle=gr;ctx.globalAlpha=a;ctx.fillRect(-w,-w,w*2,w*2);ctx.restore()
}
function foot(L,t,e){
  const k=ease(17,24,e);if(!k)return;const w=L.tw*.85;
  if(art.foot){const h=w*art.foot.height/art.foot.width;draw(art.foot,L.x,L.base-h*.28,w,h,k)}
  else for(let i=0;i<3;i++){const s=L.tw*(i===1?.25:.20),xx=L.x+(i-1)*L.tw*.19,yy=L.base-s*.15;draw(art.box,xx,yy,s,s,k);draw(art.lid,xx,yy,s,s,k)}
  for(let i=0;i<22;i++){const p=particles[8+i],a=p.a+t*.19;spark(L.x+cos(a)*w*.65,L.base+sin(a)*w*.10,1.5+p.b*4,i%4,k*(.4+.4*sin(p.a+t)),i%3===0)}
}
function smallHearts(L,t,e){
  const k=ease(5,9,e);if(!k)return;
  for(let i=0;i<8;i++){const p=particles[12+i],u=(p.u+t*.045)%1;
    const a=TAU*u+t*.17+p.a,r=L.tw*(.51-.26*u),x=L.x+cos(a)*r,y=L.base-u*L.th;
    const s=unit*(.012+p.z*.015);ctx.save();ctx.translate(x,y);ctx.rotate(.22*sin(a));
    draw(art.heart,0,0,s,s*.94,k*.76*(Math.sin(Math.PI*u)**.5));ctx.restore()}
}

function treeLights(L,t,e){
  const formed=ease(9,23,e);if(!formed)return;
  for(let i=0;i<62;i++){
    const p=particles[i+19],u=p.u;if(u>formed)continue;
    const a=p.a+.11*sin(t*.19),r=L.tw*.45*(1-u);
    const x=L.x+cos(a)*r*.96,y=L.base-L.th*u+sin(a)*r*.10;
    const v=Math.pow(Math.max(0,sin(t*(.7+p.b)+p.a*4)),9);
    if(v>.06)spark(x,y,(4+19*v)*unit/420,i%4,v*.94,true);
  }
}
