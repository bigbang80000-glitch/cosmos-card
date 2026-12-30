/* Texture-deformation character rig, shared by the film renderer and the website.
   Feet stay planted. Local eye, head, antenna, ear, tail and arm controls act independently. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CosmosRig=api})(typeof window==='object'?window:globalThis,function(){
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
 const P=[{name:'alpha',cx:.155,foot:.918,w:.155,delay:0},{name:'tina',cx:.376,foot:.909,w:.209,delay:.18},{name:'nuri',cx:.619,foot:.918,w:.190,delay:.34},{name:'laika',cx:.836,foot:.92,w:.151,delay:.52}];
 const config={
  alpha:{neck:.741,eye:[.340,.680,.537,.052,.040],antenna:true,phase:.7},
  tina:{neck:.755,eye:[.367,.636,.530,.052,.041],antenna:true,arm:true,phase:2.1},
  nuri:{neck:.711,eye:[.349,.655,.414,.030,.053],phase:3.3},
  laika:{neck:.765,eye:[.359,.643,.515,.050,.041],ears:true,phase:4.8}
 };
 function armPath(x,w,h){x.beginPath();const pts=[[.694,.776],[.721,.782],[.740,.801],[.760,.829],[.769,.852],[.765,.876],[.753,.895],[.724,.911],[.697,.911],[.675,.889],[.678,.855],[.682,.817]];pts.forEach((p,i)=>i?x.lineTo(p[0]*w,p[1]*h):x.moveTo(p[0]*w,p[1]*h));x.closePath()}
 function makeRig(im,name,createCanvas,desiredW=220){
  const cfg=config[name],w=desiredW,h=Math.round(w*im.height/im.width),px=Math.round(w*.22),py=Math.round(h*.10),pb=Math.round(h*.025);
  const src=createCanvas(w,h),sx=src.getContext('2d',{willReadFrequently:true});sx.drawImage(im,0,0,w,h);
  const normal=sx.getImageData(0,0,w,h).data;
  let arm=null, armless=null;
  if(cfg.arm){
   arm=createCanvas(w,h);let a=arm.getContext('2d');a.save();armPath(a,w,h);a.clip();a.drawImage(src,0,0);a.restore();
   sx.save();sx.globalCompositeOperation='destination-out';armPath(sx,w,h);sx.fill();sx.restore();armless=sx.getImageData(0,0,w,h).data;
  }
  const surface=createCanvas(w+2*px,h+py+pb),ctx=surface.getContext('2d');
  const deform=createCanvas(w+2*px,h+py+pb),dx=deform.getContext('2d',{willReadFrequently:true}),output=dx.createImageData(deform.width,deform.height);
  const stride=deform.width,rows=deform.height;
  // Blink maps each eyelid region separately; its skin/facial texture remains in place.
  function eyeY(u,v,ex,ey,rx,ry,blink){
   let hx=Math.abs(u-ex)/(rx*1.5),vy=Math.abs(v-ey);
   if(hx>=1||vy>=ry*1.75||blink<.002)return v;
   const edge=1-smooth((hx-.58)/.42),compression=1-.94*blink*edge,core=ry*compression,outer=ry*1.75;
   let d=vy<core?vy/compression:ry+(vy-core)*(outer-ry)/(outer-core);
   return ey+Math.sign(v-ey)*d;
  }
  function draw(state={}){
   const head=state.head||0,headY=state.headY||0,ear=state.ear||0,tail=state.tail||0,blink=clamp(state.blink||0),breath=state.breath||0,wave=state.wave||0;
   const data=arm&&Math.abs(wave)>.008?armless:normal, out=output.data, [ex1,ex2,ey,rx,ry]=cfg.eye;
   let cos=Math.cos(head),sin=Math.sin(head),aspect=h/w;
   // A continuous inverse warp over the source texture with separate local deformers.
   for(let j=0;j<rows;j++){
    let v0=(j-py)/h, headBlend=1-smooth((v0-cfg.neck+.07)/.15),torsoBlend=smooth((v0-cfg.neck+.02)/.13)*(1-smooth((v0-.87)/.13));
    for(let i=0;i<stride;i++){
     let u0=(i-px)/w, u=u0, v=v0, idx=(j*stride+i)*4;
     let xx=u-.5,yy=(v-cfg.neck)*aspect;
     u+=headBlend*((xx*cos+yy*sin)-xx);
     v+=headBlend*((-xx*sin+yy*cos)/aspect-(v-cfg.neck)-headY);
     // Breathing deforms the torso but leaves head/feet planted.
     u-=torsoBlend*breath*(u-.5)*.5;
     if(cfg.antenna||cfg.ears){
       const top=1-smooth((v-.045)/(cfg.ears?.245:.14));let left=1-smooth((u-.40)/.17);
       u-=top*ear*(left-(1-left)*.82);
     }
     if(cfg.ears){
       const weight=smooth((u-.68)/.17)*smooth((v-.755)/.045)*(1-smooth((v-.88)/.09));
       v-=tail*weight;u-=Math.abs(tail)*weight*.18;
     }
     if(blink>.002){v=eyeY(u,v,ex1,ey,rx,ry,blink);v=eyeY(u,v,ex2,ey,rx,ry,blink)}
     // Slight widening of Nuri's smile on acknowledgement.
     if(name==='nuri'&&state.smile){const g=(1-smooth(Math.abs(u-.50)/.19))*(1-smooth(Math.abs(v-.44)/.10));v-=state.smile*.012*g;}
     let xf=u*w-.5,yf=v*h-.5,ix=Math.floor(xf),iy=Math.floor(yf),fx=xf-ix,fy=yf-iy;
     if(ix<0||iy<0||ix>=w-1||iy>=h-1){out[idx]=out[idx+1]=out[idx+2]=out[idx+3]=0;continue}
     let a=(iy*w+ix)*4,b=a+4,c=a+w*4,d=c+4,wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;
     let aa=data[a+3]*wa,ab=data[b+3]*wb,ac=data[c+3]*wc,ad=data[d+3]*wd,A=aa+ab+ac+ad;
     if(A<.7){out[idx]=out[idx+1]=out[idx+2]=out[idx+3]=0;continue}
     for(let ch=0;ch<3;ch++)out[idx+ch]=(data[a+ch]*aa+data[b+ch]*ab+data[c+ch]*ac+data[d+ch]*ad)/A;
     out[idx+3]=A;
    }
   }
   dx.putImageData(output,0,0);
   ctx.clearRect(0,0,surface.width,surface.height);
   if(arm&&Math.abs(wave)>.008){
    // Original shoulder-and-hand texture pivots around its own joint, behind torso.
    ctx.save();ctx.translate(px+w*.704,py+h*.787);ctx.rotate(wave);ctx.drawImage(arm,-w*.704,-h*.787);ctx.restore();
   }
   ctx.drawImage(deform,0,0);
   return surface;
  }
  return {draw,surface,w,h,px,py,pb,name};
 }
 const pulse=(t,center,dur)=>{let d=Math.abs(t-center)/dur;return d<1?Math.cos(d*Math.PI/2)**2:0};
 function pose(name,t,event=-99,active=true){
  let cfg=config[name],p=cfg.phase,elapsed=t-event;
  if(!active)return {};
  let cyc=(t+p*.97)%5.65,blink=pulse(cyc,2.23,.16)+pulse(cyc,2.58,.10)*.77;
  let reaction=elapsed>=0&&elapsed<2.05?smooth(elapsed/.17)*(1-smooth((elapsed-1.32)/.7)):0;
  let turn=Math.sin(t*.78+p)*.020+(name==='alpha'?.034*Math.sin(t*1.18+p):0);
  let ear=name==='laika'?Math.sin(t*2.45+p)*.013+reaction*Math.sin(elapsed*11)*.025:Math.sin(t*1.75+p)*.006;
  let tail=name==='laika'?(Math.sin(t*3.6+p)*.015+reaction*Math.sin(elapsed*15)*.026):0;
  let wave=0;
  if(name==='tina'){
    let a=((t+1.5)%9.0);let auto=smooth((a-5.5)/.35)*(1-smooth((a-7.0)/.35));
    let amp=Math.max(auto*.75,reaction);
    wave=amp*(-1.48+.22*Math.sin(t*9));
  }
  if(reaction){turn+=reaction*(name==='alpha'?Math.sin(elapsed*7)*.065:Math.sin(elapsed*5)*.035); if(name==='nuri')blink=Math.max(blink,pulse(elapsed,.30,.15),pulse(elapsed,1.00,.12))}
  return {head:turn,headY:Math.sin(t*1.9+p)*.004,ear,tail,blink:clamp(blink),breath:Math.sin(t*2+p)*.018,wave,smile:name==='nuri'?reaction:0,hop:name==='laika'?reaction*Math.max(0,Math.sin(elapsed*8.5))*0.052:0};
 }
 function paint(ctx,rig,cx,foot,w,pos={},opacity=1){
  if(opacity<.001)return;
  const scale=w/rig.w, h=rig.h*scale,hop=(pos.hop||0)*h;
  ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(rig.draw(pos),cx-w/2-rig.px*scale,foot-h-rig.py*scale-hop,rig.surface.width*scale,rig.surface.height*scale);ctx.restore();
 }
 function shadow(ctx,cx,y,w,alpha=.7,stretch=1){
  if(alpha<.002)return;ctx.save();ctx.translate(cx,y);ctx.scale(1,.17*stretch);let r=w*.66,g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(0,5,13,'+alpha*.88+')');g.addColorStop(.45,'rgba(0,5,13,'+alpha*.53+')');g.addColorStop(1,'rgba(0,5,13,0)');ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
 }
 return {makeRig,pose,paint,shadow,P,clamp,smooth,mix,pulse};
});
