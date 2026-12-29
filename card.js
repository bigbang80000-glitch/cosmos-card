(function(){
  "use strict";
  const profile=window.CARD_PROFILE;
  const text=(id,val)=>{document.getElementById(id).textContent=val};
  if(!profile){console.error('profile.js missing');return}
  document.title=profile.workplace+' | '+profile.name;
  text('nameDisplay',profile.name);
  text('organization',profile.organization+' · '+profile.team);
  text('workplace',profile.workplace);
  text('workPhone',profile.workPhone);
  text('mobilePhone',profile.mobilePhone);
  document.getElementById('workPhoneLink').href='tel:'+profile.workPhone;
  document.getElementById('mobilePhoneLink').href='tel:'+profile.mobilePhone;
  const esc=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
  function vcard(p){
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:'+esc(p.familyName)+';'+esc(p.givenName)+';;;',
      'FN:'+esc(p.name),
      'ORG:'+esc(p.organization+' '+p.team),
      'TEL;TYPE=WORK,VOICE:'+p.workPhone,
      'TEL;TYPE=CELL,VOICE:'+p.mobilePhone,
      'END:VCARD',''
    ].join('\r\n');
  }
  document.getElementById('save').addEventListener('click',function(){
    const url=URL.createObjectURL(new Blob([vcard(profile)],{type:'text/vcard;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=profile.name+'.vcf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  const status=document.getElementById('status');
  document.querySelectorAll('[data-phone]').forEach(button=>{
    button.addEventListener('click',async()=>{
      const num=profile[button.dataset.phone];const prev=button.innerHTML;
      try{
        await navigator.clipboard.writeText(num);
        status.textContent='전화번호 복사 완료';
        button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>';
        setTimeout(()=>{button.innerHTML=prev},1100);
      }catch{status.textContent='복사할 수 없습니다.';window.prompt('전화번호 복사',num);}
    })
  });
  const page=document.getElementById('page');
  function play(){page.classList.remove('playing');void page.offsetWidth;page.classList.add('playing')}
  document.getElementById('replay').addEventListener('click',play);
  const flightImages=[...document.querySelectorAll('.hero img')];
  Promise.race([Promise.allSettled(flightImages.map(img=>img.decode?img.decode():Promise.resolve())),new Promise(r=>setTimeout(r,1800))]).then(play);

  // 은하수 위의 은은한 별빛과 가끔 스치는 별똥별. 외부 서버/API가 필요 없습니다.
  const canvas=document.getElementById('stars'),ctx=canvas.getContext('2d');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if(!reduce){
    // 포인터/지원되는 모바일 방향 센서는 기기의 값만 브라우저 안에서 사용합니다.
    // 별도의 권한 요청이 필요한 브라우저에서는 자동 연출만 사용합니다.
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    function shift(x,y){
      page.style.setProperty('--parallax-x',clamp(x,-5,5).toFixed(2)+'px');
      page.style.setProperty('--parallax-y',clamp(y,-3,3).toFixed(2)+'px');
    }
    if(window.matchMedia('(pointer:fine)').matches){
      page.addEventListener('pointermove',e=>{
        const rect=page.getBoundingClientRect();
        shift((e.clientX-rect.left-rect.width/2)/rect.width*9,
              (e.clientY-rect.top-rect.height/2)/rect.height*5);
      },{passive:true});
      page.addEventListener('pointerleave',()=>shift(0,0),{passive:true});
    }
    if(window.DeviceOrientationEvent&&typeof window.DeviceOrientationEvent.requestPermission!=='function'){
      let neutral=null;
      window.addEventListener('deviceorientation',e=>{
        if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
        if(!neutral)neutral={beta:e.beta,gamma:e.gamma};
        shift((e.gamma-neutral.gamma)*.22,(e.beta-neutral.beta)*.15);
      },{passive:true});
      window.addEventListener('orientationchange',()=>{neutral=null;shift(0,0)},{passive:true});
    }
  }
  if(ctx){
    const stars=Array.from({length:52},(_,i)=>({x:Math.random(),y:Math.random()*.91,r:i%13===0?.9:.24+Math.random()*.5,a:.08+Math.random()*.38,seed:Math.random()*10}));
    let w=0,h=0;
    function resize(){
      const d=Math.min(devicePixelRatio||1,2);
      w=canvas.clientWidth;h=canvas.clientHeight;
      canvas.width=Math.max(1,w*d);canvas.height=Math.max(1,h*d);
      ctx.setTransform(d,0,0,d,0,0);
    }
    resize();window.addEventListener('resize',resize);
    let last=0,meteorStart=0,nextMeteor=4200,meteor=null;
    function draw(t){
      if(t-last>=45||reduce){
        last=t;
        ctx.clearRect(0,0,w,h);
        for(const s of stars){
          const a=s.a*(reduce?1:.55+.45*Math.sin(t*.0013+s.seed));
          ctx.fillStyle='rgba(198,228,255,'+Math.max(.025,a)+')';
          ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill();
        }
        if(!reduce){
          if(!meteor&&t>nextMeteor){
            meteor={x:.12+Math.random()*.48,y:.06+Math.random()*.28,dx:.35+Math.random()*.12,dy:.2+Math.random()*.16};
            meteorStart=t;
          }
          if(meteor){
            const p=(t-meteorStart)/950;
            if(p>=1){meteor=null;nextMeteor=t+9200+Math.random()*11500;}
            else{
              const x=(meteor.x+meteor.dx*p)*w,y=(meteor.y+meteor.dy*p)*h;
              const tailX=x-65,tailY=y-25;
              const alpha=Math.sin(Math.PI*p)*.78;
              const trail=ctx.createLinearGradient(tailX,tailY,x,y);
              trail.addColorStop(0,'rgba(118,192,255,0)');
              trail.addColorStop(.74,'rgba(145,211,255,'+(alpha*.45)+')');
              trail.addColorStop(1,'rgba(240,249,255,'+alpha+')');
              ctx.strokeStyle=trail;ctx.lineWidth=1.1;
              ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(x,y);ctx.stroke();
              ctx.beginPath();ctx.arc(x,y,1,0,Math.PI*2);ctx.fillStyle='rgba(244,251,255,'+alpha+')';ctx.fill();
            }
          }
        }
      }
      if(!reduce)requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
})();
