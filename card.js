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

  // 배경 별빛 또한 브라우저에서 직접 생성되므로 서버/API가 필요 없습니다.
  const canvas=document.getElementById('stars'),ctx=canvas.getContext('2d');
  if(ctx){
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stars=Array.from({length:140},(_,i)=>({x:Math.random(),y:Math.random(),r:i%17===0?1.1:.25+Math.random()*.6,a:.18+Math.random()*.53,seed:Math.random()*10}));
    let w=0,h=0;
    function resize(){const d=Math.min(devicePixelRatio||1,2);w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=Math.max(1,w*d);canvas.height=Math.max(1,h*d);ctx.setTransform(d,0,0,d,0,0)}
    resize();window.addEventListener('resize',resize);
    let last=0;
    function draw(t){if(t-last>=50||reduce){last=t;ctx.clearRect(0,0,w,h);for(const s of stars){let a=s.a*(reduce?1:.68+.32*Math.sin(t*.001+s.seed));ctx.fillStyle='rgba(198,228,255,'+Math.max(.05,a)+')';ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill();}}if(!reduce)requestAnimationFrame(draw)}
    requestAnimationFrame(draw);
  }
})();
