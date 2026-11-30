export function paintBuild71(ctx,m,finishAge){

function shape(x,y,r,fill,stroke,line=.28){
 ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,Math.PI*2);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
}
const fatePoint=p=>({x:p.x,y:p.y});
const fateShift=(p,a,n)=>({x:p.x+n*Math.cos(a),y:p.y+n*Math.sin(a)});
const fateAngle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const fateClamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function avPosition(m,q){return q.cfg.lock?q.mark:m.sides[q.f.side];}
const R=4;
function facet(x,y,length,angle,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 for(const [sign,fill] of [[1,color[0]],[-1,color[2]]]){
  ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(length,0);ctx.lineTo(-length*.22,sign*length*.27);ctx.lineTo(-length*.62,0);ctx.fill();
 }
 ctx.strokeStyle=color[1];ctx.lineWidth=.12;ctx.beginPath();ctx.moveTo(-length*.25,0);ctx.lineTo(length,0);ctx.stroke();ctx.restore();
}
function segment(x,y,X,Y,color,width){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
}
const AV_PALETTE={
  stone:['#66e8e7','#edffff','#154e60'],bomb:['#ff72c1','#fff1d8','#7c2652'],
  crimson:['#ff3758','#fff0e6','#550c30'],train:['#ffd364','#ffffd5','#965417'],
  d4c:['#75d3f4','#ffdae7','#214d72'],ribs:['#b46cff','#f1cfff','#492060'],
  chidori:['#68caff','#f4ffff','#1a3d9b'],gravity:['#b5aeef','#f5efff','#4e3c81'],
  kamui:['#bd83ff','#f0cdfd','#311338'],yoru:['#59f79a','#e7ffbe','#126454'],
  ito:['#ff78a9','#fff0ed','#711d55'],dark:['#9065bf','#c4a4ed','#150d27'],
  quake:['#bceaff','#fbffff','#39718d'],cell:['#4ad9ff','#f0ffff','#1848ad'],
  buu:['#f34bc2','#ffebfa','#8c1e78'],regen:['#fa68ac','#ffeafa','#76335c'],
  stonewall:['#b7b0a0','#d9f7fa','#444456'],flame:['#ff6427','#fff7a2','#a62524'],
  kusanagi:['#82b9eb','#f1fff9','#365478'],receiver:['#c290f0','#f5defa','#181222'],
  stand_stone:['#72deff','#ccfdff','#132f56'],stand_queen:['#f4a8c5','#ffe2de','#502738'],
  stand_king:['#ff7184','#ffe2dc','#4d112e'],stand_d4c:['#a6eaff','#fcd5f8','#163954']
};
function avArc(x,y,r,start,end,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  ctx.arc(x,y,r,start,end);ctx.stroke();
}
function avPolygon(points,color){
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();
}
function avSparks(p,a,t,c,count=10){
  for(let i=0;i<count;i++){
    const theta=a+i*2.39996,d=1.1+(4+i*7%9)*t;
    const at=fateShift(p,theta,d),size=(1-t)*(.29+i%3*.13)+.09;
    ctx.fillStyle=c[i%2];
    ctx.fillRect(Math.round(at.x*5)/5,Math.round(at.y*5)/5,size,size);
  }
}
function avLightning(x,y,length,amplitude,c,t){
  for(const [stroke,width] of [[c[2],.85],[c[0],.43],[c[1],.14]]){
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);
    for(let i=1;i<=8;i++)ctx.lineTo(x+length*i/8,y+(i===8?0:amplitude*Math.sin(i*2.31+t*19)));
    ctx.stroke();
  }
}
function avThreads(span,spread,c,t,count=3){
  for(let i=0;i<count;i++){
    const y=(i-(count-1)/2)*spread;
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(span*.22,y*.6,span*.63,y+Math.sin(t*9+i)*.8,span,y*.62);
    ctx.lineWidth=.4;ctx.strokeStyle=c[2];ctx.stroke();
    ctx.lineWidth=.15;ctx.strokeStyle=i%2?c[0]:c[1];ctx.stroke();
  }
}
function avVortex(r,c,t,dark=false){
  if(dark)shape(0,0,r*.82,'#160e2de8',c[2],.18);
  for(let i=0;i<3;i++){
    const heading=t*3.7+i*2*Math.PI/3;
    ctx.beginPath();
    for(let j=0;j<=22;j++){
      const a=heading+j*.13,d=r*(.18+j*.037);
      const x=d*Math.cos(a),y=d*Math.sin(a);
      if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    ctx.strokeStyle=i%2?c[1]:c[0];ctx.lineWidth=i%2?.19:.49;ctx.stroke();
  }
}
function avFlames(r,c,t,count){
  const life=Math.max(.19,1-t*.63);
  for(let i=0;i<count;i++){
    const root=(i-(count-1)/2)*r*.44;
    const height=r*(.69+(i*7%5)*.22)*life;
    const tip=Math.sin(i*3.2+t*11)*r*.41;
    const lean=tip*.4,wide=r*(.23+(i%3)*.033);
    avPolygon([[root-wide*.85,0],[root-wide*1.18,-height*.18],
      [root-wide*.92,-height*.38],[root-wide*.34,-height*.63],
      [root+lean,-height*.81],[root+tip,-height],
      [root+tip+.19,-height*.76],[root+lean+wide*.41,-height*.54],
      [root+wide*.80,-height*.46],[root+wide*.89,-height*.21],[root+wide*.64,0]],c[2]);
    avPolygon([[root-wide*.73,0],[root-wide*.83,-height*.20],
      [root-wide*.45,-height*.42],[root+lean,-height*.61],[root+tip,-height*.9],
      [root+tip*.8,-height*.69],[root+lean+wide*.55,-height*.48],
      [root+wide*.61,-height*.38],[root+wide*.73,-height*.16],[root+wide*.40,0]],c[0]);
    avPolygon([[root-wide*.42,0],[root-wide*.45,-height*.16],
      [root+lean*.44,-height*.43],[root+tip*.36,-height*.63],
      [root+wide*.29,-height*.38],[root+wide*.47,-height*.17],[root+wide*.16,0]],c[1]);
    const ox=Math.round((root+tip*.6)*5)/5,oy=Math.round((-height*.80-(i%3)*.38-t*1.8)*5)/5;
    ctx.fillStyle=c[i%2];ctx.fillRect(ox,oy,.28,.42);
    if(height>3)ctx.fillRect(ox-.62,oy-1.1,.19,.25);
  }
}
function avEarth(r,c,t){
  for(let i=0;i<3;i++){
    const x=(i-1)*r*.55,w=r*.5,h=r*(1.05+(i===1?.47:0))*Math.min(1,.28+t*4);
    avPolygon([[x-w*.45,0],[x-w*.56,-h*.64],[x-w*.21,-h],[x+w*.26,-h*.84],[x+w*.47,-h*.47],[x+w*.49,0]],c[2]);
    avPolygon([[x-w*.40,0],[x-w*.21,-h],[x+w*.26,-h*.84],[x+w*.05,-h*.31],[x+w*.12,0]],c[0]);
    segment(x-w*.21,-h,x+w*.26,-h*.84,c[1],.20);
    segment(x-w*.25,-h*.43,x+w*.09,-h*.32,c[2],.18);
  }
}
function avFissures(r,c,t){
  for(let i=0;i<7;i++){
    const a=i*2.4;
    ctx.save();ctx.rotate(a);
    const l=r*(.5+(i%4)*.16)*Math.min(1,.18+t*5);
    avLightning(0,0,l,.22+(i%3)*.15,c,i);
    segment(l*.54,0,l*.76,(i%2?1:-1)*2,c[1],.17);
    ctx.restore();
  }
}
function avCrescent(c,r,t){
  ctx.save();
  ctx.scale(r,r);
  ctx.beginPath();
  ctx.moveTo(-.38,-1);
  ctx.bezierCurveTo(.39,-.81,.72,-.37,.72,0);
  ctx.bezierCurveTo(.72,.37,.39,.81,-.38,1);
  ctx.bezierCurveTo(.04,.64,.25,.34,.25,0);
  ctx.bezierCurveTo(.25,-.34,.04,-.64,-.38,-1);
  ctx.fillStyle=c[2];ctx.fill();
  ctx.beginPath();ctx.moveTo(-.38,-1);
  ctx.bezierCurveTo(.39,-.81,.72,-.37,.72,0);
  ctx.bezierCurveTo(.72,.37,.39,.81,-.38,1);
  ctx.strokeStyle=c[0];ctx.lineWidth=.12;ctx.stroke();
  ctx.beginPath();ctx.moveTo(-.15,-.86);
  ctx.bezierCurveTo(.48,-.64,.65,-.22,.65,0);
  ctx.bezierCurveTo(.65,.22,.48,.64,-.15,.86);
  ctx.strokeStyle=c[1];ctx.lineWidth=.037;ctx.stroke();
  for(const side of [-1,1]){
    segment(-.98,side*.64,-.19,side*.60,c[2],.08);
    segment(-.74,side*.40,-.05,side*.35,c[0],.045);
    segment(-.52,side*.77,-.21,side*.73,c[1],.023);
  }
  ctx.restore();
  avSparks({x:r*.35,y:0},Math.PI,(t%1)*.52,c,7);
}
function avGuardArt(fx,t,c){
  if(fx==='ribs'){
    for(let i=-2;i<=2;i++){
      const y=i*1.25;
      ctx.beginPath();ctx.moveTo(-4.9,y-.50);
      ctx.bezierCurveTo(-2.4,y+2,2.4,y+2,4.9,y-.50);
      ctx.lineWidth=.7;ctx.strokeStyle=c[2];ctx.stroke();
      ctx.lineWidth=.23;ctx.strokeStyle=c[0];ctx.stroke();
    }
  }else if(fx==='crimson'){
    for(let i=0;i<8;i++){
      ctx.fillStyle=c[i%3];
      const a=i*2.4+t*3;
      ctx.fillRect(Math.cos(a)*5.5,Math.sin(a)*5,1.35+(i%3)*.5,.31);
    }
  }else if(fx==='kamui'){
    avVortex(5.8,c,t);
  }else if(fx==='regen'){
    for(let i=0;i<7;i++){
      const a=i*2.4+t*Math.PI,r=6+Math.sin(t*9+i);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      avPolygon([[x,y-1],[x+.57,y],[x+.3,y+.6],[x-.36,y+.6],[x-.55,y]],c[i%2]);
    }
    avArc(0,0,5,0,2*Math.PI,c[0],.22);
  }else if(fx==='stonewall'){
    for(let i=0;i<4;i++){
      ctx.save();ctx.rotate(i*Math.PI/2+t);
      ctx.translate(0,-5.1);avEarth(1.6,c,.26);ctx.restore();
    }
  }
}
function avRenderEffect(m,e,endAge){
  const c=AV_PALETTE[e.fx],t=fateClamp((m.t-e.born+endAge)/e.duration,0,1);
  if(t>=1)return;
  const follow=e.follow&&m.combat.present(e.follow)&&m.sides[e.follow.side].team[m.sides[e.follow.side].slot]===e.follow;
  const p=follow?m.sides[e.follow.side]:e;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.globalAlpha=Math.min(1,(1-t)*2.1);
  if(e.phase==='guard'||e.phase==='evade')avGuardArt(e.fx,t,c);
  else if(e.phase==='redirect'){
    ctx.rotate(e.angle);
    avLightning(0,0,7+t*10,.7,c,t);
    avSparks({x:0,y:0},0,t,c,12);
  }else if(e.phase==='area'){
    const r=e.radius,open=Math.min(1,.26+t*3);
    if(e.fx==='kamui'||e.fx==='dark')avVortex(r*open,c,t,e.fx==='dark');
    else if(e.fx==='gravity'){
      for(let i=0;i<3;i++)avArc(0,0,r*(.30+t*.61+i*.08),0,2*Math.PI,c[i],i===0?.62:.26);
      avSparks({x:0,y:0},e.angle,t,c,16);
    }else if(e.fx==='quake')avFissures(r,c,t);
    else if(e.fx==='flame')avFlames(r*.73,c,t,5);
    else if(e.fx==='stonewall')avEarth(r,c,t);
    else{
      shape(0,0,r*open,c[2],c[0],.34);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+t*.44;
        facet(0,0,r*(.5+t*.43),a,c);
      }
      avSparks({x:0,y:0},0,t,c,15);
    }
  }else{
    ctx.rotate(e.angle);
    if(e.phase==='punch'&&AV_STAND_ART[e.fx]){
      const hand=e.hand??1;
      ctx.translate(3.4+t*4,hand*.93);
      avStandFist(e.fx,.82,t);
      avSparks({x:1.8,y:0},0,t,c,6);
    }else if(e.phase==='release'&&e.fx==='kusanagi'){
      for(let i=0;i<3;i++)avArc(1.1,-.7,5.1+i*.83+t*3.3,-1.19,1.13,c[i],i===0?.58:.23);
      avSparks({x:4,y:0},0,t,c,8);
    }else if(e.phase==='release'&&e.fx==='receiver'){
      segment(-1,0,6.2,0,c[2],.59);
      segment(-1,-.17,6,-.18,c[0],.17);
    }else if(e.phase==='release'&&e.fx==='yoru')avCrescent(c,(e.radius??4.4)*(.65+t*.38),t);
    else if(e.phase==='release'&&e.fx==='ito')avThreads(8,1.15,c,t,5);
    else if(e.fx==='chidori')avLightning(-1.2,0,5+t*5,1.48,c,t);
    else if(e.fx==='flame')avFlames(3.3,c,t,4);
    else if(e.fx==='quake')avFissures(7,c,t);
    else{
      avSparks({x:0,y:0},0,t,c,e.phase==='impact'?14:7);
      if(e.phase==='impact')avArc(0,0,1+t*5,0,2*Math.PI,c[1],.27);
    }
  }
  ctx.restore();
}
function avTelegraph(m,q,zones){
  if(q.at<=m.t)return;
  const {cfg,angle}=q,c=AV_PALETTE[cfg.fx],p=avPosition(m,q);
  const t=fateClamp(1-(q.at-m.t)/(cfg.delay||1),0,1);
  ctx.save();
  if(cfg.type==='area'){
    shape(p.x,p.y,cfg.radius,zones?c[2]+'2c':null,c[0]+(zones?'be':'57'),.16);
    avArc(p.x,p.y,cfg.radius,-Math.PI/2,-Math.PI/2+Math.PI*2*t,c[1],.27);
    const r=1.4+1.2*t;
    for(let i=0;i<4;i++){
      const a=Math.PI/4+i*Math.PI/2+t*.6;
      const v=fateShift(p,a,r);
      facet(v.x,v.y,.85,a+Math.PI,c);
    }
  }else{
    ctx.translate(p.x,p.y);ctx.rotate(angle);
    if(zones){
      const n=cfg.range??(cfg.speed*cfg.duration);
      ctx.setLineDash([.75,.62]);
      segment(R,0,n,0,c[0]+'80',.16);
      ctx.setLineDash([]);
    }
    if(cfg.fx==='chidori')avLightning(2.8,0,3+4*t,1.6,c,t);
    else if(cfg.fx==='stone'||cfg.fx==='ito')avThreads(4+6*t,.8,c,t,4);
    else if(cfg.fx==='crimson')avGuardArt('crimson',t,c);
    else if(cfg.fx==='yoru')avCrescent(c,(cfg.radius??4.4)*(.45+t*.45),t);
    else shape(4,0,1.2+t*1.5,c[2],c[1],.26);
  }
  ctx.restore();
}
function avDraw(m,zones,endAge){
  for(const q of m.avQueue??[])avTelegraph(m,q,zones);
  for(const q of m.avBasicQueue??[]){
    if(q.barrage)avStandManifest(m,q);
    else avTelegraph(m,{...q,at:q.next},zones);
  }
  for(const e of m.avEffects??[])avRenderEffect(m,e,endAge);
  for(const w of m.avBarriers??[]){
    if(w.used)continue;
    const c=AV_PALETTE.train;
    ctx.save();ctx.translate(w.x,w.y);ctx.rotate(w.angle);
    for(let i=-2;i<=2;i++){
      const x=i*.43+.16*Math.sin(m.t*20+i);
      segment(x,-w.radius+Math.abs(i)*.6,x,w.radius-Math.abs(i)*.6,c[Math.abs(i)%3],i===0?.45:.22);
    }
    avSparks({x:0,y:w.radius*.74},-Math.PI/2,(m.t*2)%1,c,8);
    ctx.restore();
  }
  for(const l of m.avLines??[]){
    const c=AV_PALETTE[l.q.cfg.fx];
    ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.angle);
    if(l.q.cfg.type==='wire'){
      avThreads(l.range,l.radius*1.3,c,m.t);
      for(const x of [0,l.range]){
        shape(x,0,1.10,c[2],c[1],.15);
        avArc(x,0,1.65,m.t*3,m.t*3+3,c[0],.18);
      }
    }else{
      avPolygon([[0,-.8],[l.range*.24,-l.radius],[l.range,0],[l.range*.24,l.radius],[0,.8]],c[2]);
      avLightning(0,0,l.range,l.radius*.64,c,m.t);
      segment(0,0,l.range,0,c[0],1.3);segment(0,0,l.range,0,c[1],.44);
    }
    ctx.restore();
  }
  for(const s of m.sides){
    const d=s.dash?.av;
    if(!d)continue;
    const c=AV_PALETTE[d.cfg.fx];
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(d.angle);
    if(d.cfg.fx==='chidori'){
      avLightning(-11,0,17,2.1,c,m.t);
      avLightning(0,0,6,-1.8,c,m.t+.1);
    }else{
      for(let i=0;i<6;i++){
        ctx.fillStyle=c[i%3];ctx.fillRect(-12+i%3*1.7,i-3,9-i*.65,.34);
      }
    }
    ctx.restore();
  }
  for(const s of m.shots){
    if(s.kind!=='avShot')continue;
    const fx=s.q.cfg.fx,c=AV_PALETTE[fx];
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);
    if(AV_STAND_ART[fx])avStandFist(fx,s.radius*.92,m.t%1);
    else if(fx==='receiver'){
      avPolygon([[-6,.19],[-5.7,-.18],[1.95,-.39],[2.45,0],[1.96,.39]],c[2]);
      segment(-5.65,-.14,2.08,-.25,c[0],.13);
    }else if(fx==='dark'){
      avVortex(s.radius*1.7,c,m.t,true);
      facet(-1.4,0,2.7,Math.PI,c);
    }else if(fx==='yoru')avCrescent(c,s.radius,m.t-s.born);
    else if(fx==='ito'){ctx.translate(-6.2,0);avThreads(7,1.02,c,m.t,5);}
    else if(fx==='chidori')avLightning(-5,0,7,.76,c,m.t);
    else if(fx==='flame'){ctx.rotate(Math.PI/2);avFlames(2.7,c,m.t%1,3);}
    else if(fx==='d4c'){
      avPolygon([[-4,-1.3],[-1.6,-1.6],[-.4,-2],[1.5,-1.7],[2.3,-.45],[2.1,1.3],[.5,2],[-2.5,1.4]],c[2]);
      avPolygon([[-1.7,-1.2],[.9,-1.6],[1.8,-.3],[1.6,1.2],[-.9,1.4]],c[0]);
      for(const y of [-.75,.10,.9])segment(.15,y,1.73,y+.17,c[1],.16);
    }else{
      const r=s.radius;
      shape(0,0,r,c[2],c[0],.28);
      shape(.25,-.26,r*.63,c[0],c[1],.16);
      for(let i=0;i<3;i++)facet(-r,0,r*(1.3+i*.27),Math.PI+(i-1)*.26,c);
    }
    if(zones)shape(0,0,s.radius,null,c[1]+'95',.10);
    ctx.restore();
  }
}
function avDrawDot(m,f,p){
  const dot=f.dots?.get('av_roy_burn');
  if(!dot)return;
  const age=m.t-dot.start,flash=dot.lastTick!==null&&m.t-dot.lastTick<.15;
  ctx.save();ctx.translate(p.x,p.y+2.4);
  ctx.globalAlpha=flash?1:.77;
  avFlames(flash?4.1:3.25,AV_PALETTE.flame,age%.36,5);
  ctx.restore();
}

const AV_STAND_ART={
  stand_stone:{dark:'#132f56',middle:'#216eaa',light:'#72deff',glow:'#ccfdff',eyes:'#96fa6c',
    head:[[-1.9,-1.9],[-1.4,-2.7],[.82,-2.7],[1.7,-2],[1.91,-.42],[1.45,.43],[.49,1.11],[-.88,.92],[-1.77,.03]]},
  stand_queen:{dark:'#502738',middle:'#ba6488',light:'#f4a8c5',glow:'#ffe2de',eyes:'#f84f72',
    head:[[-2.05,-2.95],[-.94,-2],[.89,-2],[2,-2.92],[1.82,-.68],[1.18,.29],[.5,1.11],[-.70,.92],[-1.7,.02]]},
  stand_king:{dark:'#4d112e',middle:'#aa2046',light:'#ff7184',glow:'#ffe2dc',eyes:'#b9f568',
    head:[[-2,-.62],[-1.83,-2],[-.99,-2.62],[.78,-2.53],[1.73,-1.61],[1.88,-.36],[1.07,.78],[.26,1.15],[-1.13,.70]]},
  stand_d4c:{dark:'#163954',middle:'#306e9c',light:'#a6eaff',glow:'#fcd5f8',eyes:'#f695c4',
    head:[[-2,-.59],[-1.76,-1.83],[-1.58,-4.2],[-.97,-4.93],[-.49,-2.05],[.26,-2.24],[.91,-4.91],[1.55,-4.55],[1.61,-2.03],[1.89,-.47],[.91,.83],[.27,1.11],[-1.29,.66]]}
};
const AV_STAND_FIST=[[-3,-1.05],[-1.98,-1.36],[-1.54,-1.89],[.75,-1.89],[1.64,-1.49],[2.03,-.77],
  [2.16,.76],[1.58,1.38],[.46,1.48],[-.66,1.26],[-1.84,1.49],[-3,1.03]];

function avStandFist(fx,scale,t){
  const p=AV_STAND_ART[fx],a=1.4+t*3.5;
  ctx.save();ctx.scale(scale,scale);
  avPolygon([[-7.8,-.15],[-2.3,-1.34],[-.7,-1.54],[-1,.9],[-7.8,.28]],p.dark);
  segment(-6.3,-.53,-2.18,-.58,p.middle,.30);
  segment(-4.8,.42,-2.08,.43,p.light,.16);
  avPolygon(AV_STAND_FIST.map(([x,y])=>[x*1.12,y*1.14]),p.dark);
  avPolygon(AV_STAND_FIST,p.middle);
  avPolygon([[-2.7,-.88],[-1.56,-1.54],[.67,-1.54],[1.72,-1.15],[1.89,-.30],[-.01,-.49],[-1,.30],[-2.7,.34]],p.light);
  for(const y of [-.89,-.39,.11,.61])segment(.41,y,1.68,y+.18,p.dark,.16);
  segment(-1.8,-1.29,.63,-1.49,p.glow,.17);
  if(fx==='stand_king'){
    for(const x of [-2.15,-1.42,-.69]){
      segment(x,-1.4,x+.68,.81,p.glow,.17);
      segment(x,.81,x+.68,-1.4,p.glow,.17);
    }
  }else if(fx==='stand_stone'){
    for(const y of [-.61,-.04,.52])shape(-1.94,y,.15,p.glow,p.dark,.07);
  }else if(fx==='stand_d4c'){
    for(const y of [-.64,.04,.68])segment(-2.30,y,-1.79,y+.16,p.glow,.22);
  }else{
    shape(-1.97,0,.43,p.dark,p.glow,.12);
    shape(-1.97,-.08,.16,p.glow,null);
  }
  ctx.globalAlpha*=.72;
  segment(-a,-2.1,-a-2.3,-2.1,p.glow,.13);
  segment(-a-1.9,1.88,-a+.5,1.88,p.light,.16);
  ctx.restore();
}
function avStandManifest(m,q){
  const side=m.sides[q.f.side],p=AV_STAND_ART[q.fx];
  const age=m.t-q.born,built=fateClamp(age/.11,0,1);
  const direction=Math.cos(q.angle)>=0?1:-1;
  ctx.save();
  ctx.translate(side.x-direction*(2.9+built*.7),side.y-4.25-built*.48);
  ctx.scale(direction,1);
  ctx.globalAlpha=.74*built;
  avPolygon([[-4,3.25],[-3.29,1.52],[-1.4,.82],[1.05,.68],[3.15,1.48],[3.79,3.13],[2.76,3.52],[-1.38,3.59]],p.dark);
  avPolygon([[-3.29,2.72],[-2.85,1.63],[-1.52,1.12],[-.08,1.61],[-.38,2.93],[-1.54,3.22],[-2.84,3.05]],p.middle);
  avPolygon([[.3,1.64],[1.45,1.00],[2.91,1.67],[3.46,2.72],[2.23,3.06],[.65,2.79]],p.middle);
  segment(-2.86,1.74,-1.65,1.18,p.light,.21);
  segment(1.5,1.18,2.83,1.70,p.light,.21);
  avPolygon(p.head.map(([x,y])=>[x*1.14,y*1.08]),p.dark);
  avPolygon(p.head,p.middle);
  avPolygon([[.08,-2.22],[1.16,-1.79],[1.63,-1.07],[1.43,-.22],[.47,.81],[-.56,.78],[-.71,.38],[-.40,-.05]],p.light);
  if(q.fx==='stand_d4c'){
    segment(-1.29,-4.32,-.96,-2.20,p.glow,.23);
    segment(1.10,-4.48,.87,-2.19,p.glow,.23);
  }else if(q.fx==='stand_king'){
    shape(.17,-1.97,.39,p.light,p.dark,.10);
    segment(.01,-2.02,.30,-2.02,p.glow,.10);
    segment(-1.64,-1.65,-.63,-.72,p.glow,.16);
    segment(-1.60,-.83,-.67,-1.87,p.glow,.16);
  }
  avPolygon([[-1.53,-.98],[-.41,-1.10],[1.52,-.86],[1.36,-.39],[-.46,-.32],[-1.33,-.48]],p.dark);
  if(q.fx==='stand_stone')segment(-1.36,-.69,1.35,-.61,p.eyes,.24);
  else{
    segment(-1.13,-.72,-.47,-.62,p.eyes,.18);
    segment(.42,-.62,1.20,-.64,p.eyes,.21);
  }
  segment(-.47,.42,.67,.53,p.dark,.19);
  if(q.fx==='stand_stone')avThreads(4.8,.45,[p.light,p.glow,p.dark],age,3);
  if(q.fx==='stand_king'){
    ctx.fillStyle=p.light;
    for(let i=0;i<4;i++)ctx.fillRect(-3.9-i*.65,-2+i*1.2,1.0,.17);
  }
  ctx.restore();
}


const primeColors = {
 prime_tenchi:['#9ee6ff','#f4fcff','#486bff'],
 prime_truth:['#a4aecc','#fff9ee','#262037'],
 prime_zeno:['#f1adff','#fff5df','#a72bff'],
 erase:['#ed8aff','#fff5df','#a72bff'],
};
function primeRing(point,radius,color,width){
 shape(point.x,point.y,radius,null,color,width);
}
function primeMotes(point,radius,age,count,colors,collapse=false){
 for(let i=0;i<count;i++){
  const a = i*Math.PI*2/count+(collapse?-1:1)*age*2.8;
  const dist = radius*(.78+(i%4)*.08);
  const p = fateShift(point,a,dist), size = i%4===0?.72:.30;
  ctx.fillStyle = colors[i%3];
  ctx.fillRect(p.x-size/2,p.y-size/2,size,size);
  if(i%4===0){
   ctx.fillRect(p.x-.1,p.y-size,.2,size*2);
   ctx.fillRect(p.x-size,p.y-.1,size*2,.2);
  }
 }
}
function drawPrimeGate(p, amount, age){
 ctx.save();
 ctx.translate(p.x,p.y);
 const w = 5+amount*6, h = 15+amount*10;
 ctx.fillStyle = '#070611';
 ctx.fillRect(-w,-h/2,2*w,h);
 ctx.strokeStyle = '#d5cce5';
 ctx.lineWidth = .24;
 ctx.strokeRect(-w,-h/2,2*w,h);
 ctx.strokeRect(-w+.8,-h/2+.8,2*w-1.6,h-1.6);
 const opening = .3+amount*2.7;
 ctx.fillStyle = '#f1e9ff';
 ctx.fillRect(-opening,-h/2+.9,2*opening,h-1.8);
 for(let i=0;i<6;i++){
  const y = (i-2.5)*h/8, dir = i%2===0?1:-1;
  const far = 4+amount*10+Math.sin(age*18+i)*1.5;
  ctx.beginPath();ctx.moveTo(dir*opening,y);
  ctx.bezierCurveTo(dir*far*.48,y-5,dir*far*.78,y+3,dir*far,y-2);
  ctx.strokeStyle = '#100b21';ctx.lineWidth = .85;ctx.stroke();
  ctx.strokeStyle = '#e2d7fb';ctx.lineWidth = .15;ctx.stroke();
  ctx.fillStyle = '#090510';ctx.fillRect(dir*far-.42,y-2.48,.84,.96);
 }
 ctx.restore();
}
function drawPrime(m,zones){
 for(const q of m.primeMoves??[]){
  const kind = q.f.kind, col = primeColors[kind], age = m.t-q.born;
  const p = kind==='prime_tenchi'?m.sides[q.f.side]:q.origin;
  const t = fateClamp(age/q.cfg.delay,0,1), radius = q.cfg.radius;
  ctx.save();
  if(zones){
   ctx.setLineDash([.55,.65]);primeRing(p,radius,col[0]+'b0',.15);ctx.setLineDash([]);
  }
  if(kind==='prime_truth'){
   ctx.globalAlpha = .38+t*.56;
   drawPrimeGate(p,t,age);
   primeMotes(p,4+t*radius*.7,age,16,col);
  }else if(kind==='prime_tenchi'){
   const halo = 4+4*t;
   primeRing(p,halo,col[0],.22);
   primeRing(p,halo+1.3,col[1]+'bc',.1);
   primeMotes(p,halo+1,age,20,col);
   for(let i=0;i<6;i++){
    const tip = fateShift(p,age+i*Math.PI/3,halo*1.48);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(tip.x,tip.y);
    ctx.strokeStyle = col[0]+'88';ctx.lineWidth = .15;ctx.stroke();
   }
  }else{
   const origin = m.sides[q.f.side];
   const link = fateShift(origin,fateAngle(origin,p),4);
   ctx.strokeStyle = col[0]+'aa';ctx.lineWidth = .15;
   ctx.setLineDash([.3,.6]);ctx.beginPath();ctx.moveTo(link.x,link.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
   shape(p.x,p.y,1+t*4,'#0c051a',col[1],.23);
   primeRing(p,Math.max(2,radius*(1-t)),col[0],.23);
   primeMotes(p,Math.max(3,radius*(1-t)),age,24,col,true);
  }
  ctx.restore();
 }
 for(const fx of m.primeFx??[]){
  const t = fateClamp((m.t-fx.born)/.68,0,1), p = fx.point, col = primeColors[fx.kind];
  ctx.save();
  ctx.globalAlpha = 1-t;
  if(fx.kind==='prime_truth'){
   drawPrimeGate(p,1-t,m.t);
   primeRing(p,fx.radius,col[0]+'88',.38*(1-t)+.10);
   primeMotes(p,fx.radius*(.5+.5*t),m.t,26,col);
  }else{
   const erasure = fx.kind==='prime_zeno'||fx.kind==='erase';
   const wave = fx.radius*(erasure?1-.45*t:.46+.54*t);
   shape(p.x,p.y,fx.radius,erasure?'#10052266':col[0]+'20');
   primeRing(p,wave,col[0],.72*(1-t)+.13);
   primeRing(p,Math.max(0,wave-1.2),col[1]+'b8',.18);
   primeMotes(p,wave,m.t,erasure?24:18,col,erasure);
   if(erasure){
    shape(p.x,p.y,Math.max(.25,fx.radius*.42*(1-t)), '#05020e',col[1],.22);
   }
  }
  ctx.restore();
 }
}


 if(m.avQueue||m.avBasicQueue||m.avEffects||m.avBarriers||m.avLines){
   avDraw(m,false,finishAge);
   for(const side of m.sides)avDrawDot(m,side.team[side.slot],side);
 }
 if(m.primeMoves||m.primeFx)drawPrime(m,false);
}
