(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);
  const ui = {
    foodBar:$("foodBar"), cleanBar:$("cleanBar"), waterBar:$("waterBar"),
    foodValue:$("foodValue"), cleanValue:$("cleanValue"), waterValue:$("waterValue"),
    levelBadge:$("levelBadge"), overlay:$("overlay"), overlayTitle:$("overlayTitle"),
    overlayText:$("overlayText"), overlayEyebrow:$("overlayEyebrow"), mainBtn:$("mainBtn"),
    pauseCover:$("pauseCover"), pauseBtn:$("pauseBtn"), soundBtn:$("soundBtn"),
    status:$("statusText"), timer:$("timer"), score:$("score")
  };

  let state, running=false, paused=false, lastTime=0, elapsed=0, score=0, level=1;
  let fish=[], bubbles=[], particles=[], hazards=[], soundOn=true, animationId=0;
  const W=canvas.width, H=canvas.height;

  function resetLevel(n) {
    level=n; elapsed=0;
    state={food: n===1?78:72, clean: n===1?82:76, water: n===1?86:78};
    score=0;
    fish=[
      {x:210,y:205,speed:42,size:1.0,color:"#ffb64d",dir:1,phase:0},
      {x:430,y:310,speed:32,size:.82,color:"#ff78a9",dir:-1,phase:2},
      {x:680,y:190,speed:36,size:.9,color:"#71e0c7",dir:1,phase:4}
    ];
    bubbles=Array.from({length:23},()=>({x:Math.random()*W,y:Math.random()*H,r:2+Math.random()*5,s:12+Math.random()*25}));
    particles=[]; hazards=[];
    if(n===2){
      hazards=[
        {x:300,y:390,r:27,vx:32,vy:0,type:"algae"},
        {x:760,y:280,r:22,vx:-28,vy:15,type:"debris"}
      ];
    }
    updateHud();
    ui.levelBadge.textContent="LEVEL "+level;
  }

  function updateHud(){
    [["food",ui.foodBar,ui.foodValue],["clean",ui.cleanBar,ui.cleanValue],["water",ui.waterBar,ui.waterValue]].forEach(([k,bar,label])=>{
      const v=Math.max(0,Math.min(100,state[k]));
      bar.style.width=v+"%"; label.textContent=Math.round(v)+"%";
      bar.style.background = v<30 ? "linear-gradient(90deg,#ff7777,#e84c67)" : "";
    });
    ui.score.textContent="Score: "+score;
    const mins=String(Math.floor(elapsed/60)).padStart(2,"0"), secs=String(Math.floor(elapsed%60)).padStart(2,"0");
    ui.timer.textContent=mins+":"+secs;
  }

  function startGame(){
    if(level===1 && !running && elapsed===0) resetLevel(1);
    ui.overlay.classList.add("hidden"); paused=false; running=true;
    ui.pauseCover.classList.add("hidden"); ui.pauseBtn.textContent="Ⅱ Pause";
    lastTime=performance.now(); cancelAnimationFrame(animationId); loop(lastTime);
  }
  function showOverlay(title,text,button,eyebrow="AQUARIUM UPDATE"){
    running=false; paused=false; ui.pauseCover.classList.add("hidden");
    ui.overlayTitle.textContent=title; ui.overlayText.textContent=text;
    ui.mainBtn.textContent=button; ui.overlayEyebrow.textContent=eyebrow;
    ui.overlay.classList.remove("hidden"); ui.pauseBtn.textContent="Ⅱ Pause";
  }
  function care(key,amount){
    if(!running||paused)return;
    state[key]=Math.min(100,state[key]+amount); score+=10;
    const label={food:"Food topped up!",clean:"Tank cleaned!",water:"Water filtered!"}[key];
    ui.status.textContent=label+" Keep watching the other meters.";
    burst(W/2+Math.random()*100-50,H-65,"#b9f5ff");
    updateHud(); checkWin();
  }
  $("feedBtn").addEventListener("click",()=>care("food",25));
  $("cleanBtn").addEventListener("click",()=>care("clean",24));
  $("filterBtn").addEventListener("click",()=>care("water",25));

  ui.pauseBtn.addEventListener("click",()=>{
    if(!running&&!paused)return;
    paused=!paused;
    if(paused){running=false;ui.pauseCover.classList.remove("hidden");ui.pauseBtn.textContent="▶ Resume";}
    else{ui.pauseCover.classList.add("hidden");running=true;lastTime=performance.now();ui.pauseBtn.textContent="Ⅱ Pause";loop(lastTime);}
  });
  ui.soundBtn.addEventListener("click",()=>{soundOn=!soundOn;ui.soundBtn.textContent=soundOn?"🔊 Sound":"🔇 Muted";});
  ui.mainBtn.addEventListener("click",()=>{
    if(level===1 && ui.mainBtn.textContent==="Start Level 1"){resetLevel(1);}
    else if(level===1 && ui.mainBtn.textContent==="Play Level 2"){resetLevel(2);}
    else if(level===2 && ui.mainBtn.textContent==="Play Again"){resetLevel(1);}
    startGame();
  });

  function checkWin(){
    if(state.food<=0||state.clean<=0||state.water<=0){
      showOverlay("Oh no! Aquarium needs care","One of the aquarium meters reached zero. Try again and check each meter regularly.","Try Again","KEEP PRACTISING");
      ui.mainBtn.onclick=null;
      ui.mainBtn.addEventListener("click",()=>{resetLevel(level);startGame();},{once:true});
      return;
    }
    if(elapsed>= (level===1?45:60)){
      if(level===1){
        showOverlay("Level 1 complete! 🎉","Great work! You learned the basics. Level 2 adds moving hazards, so keep an eye on your aquarium.","Play Level 2","WELL DONE, KEEPER");
      }else{
        showOverlay("Aquarium saved! 🏆","You balanced all three needs and handled the hazards. Your fish are happy!","Play Again","CHAMPION AQUARIUM KEEPER");
      }
      ui.mainBtn.onclick=null;
      ui.mainBtn.addEventListener("click",()=>{
        if(level===1)resetLevel(2);else resetLevel(1);
        startGame();
      },{once:true});
    }
  }

  function burst(x,y,color){
    for(let i=0;i<10;i++)particles.push({x,y,vx:(Math.random()-.5)*100,vy:(Math.random()-.5)*100,life:.7,color});
  }
  function update(dt){
    elapsed+=dt;
    state.food-= (level===1?0.36:0.48)*dt;
    state.clean-= (level===1?0.25:0.42)*dt;
    state.water-= (level===1?0.30:0.43)*dt;
    fish.forEach(f=>{
      f.phase+=dt*2; f.x+=f.speed*f.dir*dt;
      if(f.x>W-75||f.x<75)f.dir*=-1;
      f.y+=Math.sin(f.phase)*.25;
    });
    bubbles.forEach(b=>{b.y-=b.s*dt;if(b.y<-10){b.y=H+10;b.x=Math.random()*W;}});
    hazards.forEach(h=>{
      h.x+=h.vx*dt;h.y+=h.vy*dt;
      if(h.x<h.r||h.x>W-h.r)h.vx*=-1;
      if(h.y<160||h.y>H-45)h.vy*=-1;
      fish.forEach(f=>{
        const dx=f.x-h.x,dy=f.y-h.y;
        if(Math.hypot(dx,dy)<h.r+18){state.clean=Math.max(0,state.clean-5*dt);state.water=Math.max(0,state.water-4*dt);}
      });
    });
    particles=particles.filter(p=>p.life>0);
    particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});
    updateHud(); checkWin();
  }

  function drawBackground(){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#0a7198");g.addColorStop(.55,"#075477");g.addColorStop(1,"#052e50");
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // Sun rays
    ctx.save();ctx.globalAlpha=.08;ctx.fillStyle="#b6ffff";
    for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(100+i*170,0);ctx.lineTo(40+i*170,H);ctx.lineTo(120+i*170,H);ctx.closePath();ctx.fill();}ctx.restore();
    // Sand
    ctx.fillStyle="#d6bd79";ctx.beginPath();ctx.moveTo(0,H-48);
    for(let x=0;x<=W;x+=40)ctx.lineTo(x,H-48+Math.sin(x*.025)*8);
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    // Plants
    for(let i=0;i<8;i++){
      const x=35+i*130;ctx.strokeStyle=i%2?"#36b78e":"#4cce9b";ctx.lineWidth=8;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(x,H-45);ctx.quadraticCurveTo(x-25,H-105,x+Math.sin(elapsed+i)*15,H-155-(i%3)*12);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x+3,H-65);ctx.quadraticCurveTo(x+35,H-105,x+25,H-125);ctx.stroke();
    }
    // rocks
    ctx.fillStyle="#647f91";for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(70+i*145,H-48,23,12,0,0,Math.PI*2);ctx.fill();}
    bubbles.forEach(b=>{ctx.strokeStyle="#b9f4ff88";ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.stroke();});
  }
  function drawFish(f){
    ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir*f.size,f.size);
    ctx.fillStyle=f.color;ctx.beginPath();ctx.ellipse(0,0,30,19,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(-25,0);ctx.lineTo(-48,-17);ctx.lineTo(-48,17);ctx.closePath();ctx.fill();
    ctx.fillStyle="#fff2d8";ctx.beginPath();ctx.arc(17,-5,5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#15364c";ctx.beginPath();ctx.arc(19,-5,2.3,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#ffffff66";ctx.lineWidth=2;ctx.beginPath();ctx.arc(-3,0,12,-1,1);ctx.stroke();
    ctx.restore();
  }
  function draw(){
    drawBackground();
    fish.forEach(drawFish);
    hazards.forEach(h=>{
      ctx.save();ctx.translate(h.x,h.y);
      if(h.type==="algae"){ctx.fillStyle="#70bd55";ctx.beginPath();ctx.arc(0,0,h.r,0,Math.PI*2);ctx.fill();ctx.fillStyle="#387f42";for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(Math.cos(i*1.25)*13,Math.sin(i*1.25)*13,5,0,Math.PI*2);ctx.fill();}}
      else{ctx.fillStyle="#a4b7bd";ctx.beginPath();ctx.moveTo(-h.r,0);ctx.lineTo(-5,-h.r);ctx.lineTo(h.r,3);ctx.lineTo(2,h.r);ctx.closePath();ctx.fill();}
      ctx.restore();
    });
    particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;});
    // Level instructions inside scene
    ctx.fillStyle="#ffffffcc";ctx.font="800 17px Nunito,Arial";ctx.fillText(level===1?"LEVEL 1  •  LEARN THE BASICS":"LEVEL 2  •  WATCH OUT FOR HAZARDS",24,34);
    ctx.font="600 13px Nunito,Arial";ctx.fillText(level===1?"Keep every meter above zero for 45 seconds":"Avoid the moving hazards and last 60 seconds",24,55);
    if(level===2){ctx.fillStyle="#ffe39a";ctx.font="900 14px Nunito,Arial";ctx.fillText("⚠ Moving algae & debris!",W-220,34);}
  }
  function loop(now){
    if(!running)return;
    const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;
    update(dt);draw();
    if(running)animationId=requestAnimationFrame(loop);
  }

  resetLevel(1);draw();
})();