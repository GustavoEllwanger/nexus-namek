import {secretEffectURLs} from './private-art.js';
import {TOKYO_KITS} from './mundo-15-kits.js';

const images=new Map();
const fateClamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const fateShift=(p,a,n)=>({x:p.x+Math.cos(a)*n,y:p.y+Math.sin(a)*n});
const fateAngle=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);

export function paintMundo15(ctx,match,finishAge=0){
  function standFrame(art,p,age,width,angle=0,opacity=1){
    const url=secretEffectURLs.get('art/mundo15/'+art+'.png');
    if(!url)return;
    let img=images.get(art);
    if(!img||img.src!==url){img=new Image();img.src=url;images.set(art,img);}
    if(!img.complete||!img.naturalWidth)return;
    const [w,h,px,py]=art==='oh_stand'?[236,190,80,161]:[110,64,94,32];
    const frame=art==='oh_stand'?Math.min(2,Math.floor(age/.05)):0;
    const scale=width/w;
    ctx.save();
    ctx.globalAlpha*=opacity;
    ctx.translate(p.x,p.y);ctx.rotate(angle);
    ctx.drawImage(img,frame*w,0,w,h,-px*scale,-py*scale,w*scale,h*scale);
    ctx.restore();
  }
function shape(x,y,r,fill,stroke,line=.28){
 ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,2*Math.PI);
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
}
function singularPalette(f){
 if(f.kind==='oh_jotaro')return ['#ffc54a','#fff5bc','#8a5729'];
 if(f.kind==='oh_mori')return ['#30e5de','#edfff4','#087892'];
 return f.sprite?.endsWith('-shiny')?['#ff304e','#fff0e3','#801636']:['#ad78ff','#f2e8ff','#52248b'];
}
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
function drawSingular(m){
 for(const q of m.singularMoves??[]){
  const {f}=q,s=m.sides[f.side],p=q.origin,t=m.t-q.born,col=singularPalette(f);
  if(f.kind==='oh_jotaro'){
   if(!q.bench){
    const r=25*Math.min(1,.18+t/.24);
    shape(p.x,p.y,r,'#f9cb4810',col[0],.19);
    ctx.save();ctx.translate(p.x,p.y);
    for(let j=0;j<36;j++){const a=j*Math.PI/18,k=j%3===0?1.3:.42;segment(Math.cos(a)*(r-k),Math.sin(a)*(r-k),Math.cos(a)*r,Math.sin(a)*r,j%3===0?col[1]:col[0],.16);}
    const a=q.stage?-.9:t*18;segment(0,0,Math.cos(a)*r*.82,Math.sin(a)*r*.82,col[0],.28);
    segment(0,0,Math.cos(a-1.9)*r*.48,Math.sin(a-1.9)*r*.48,col[1],.35);ctx.restore();
   }
   const face=Math.cos(q.aim)>=0?1:-1;
   ctx.save();ctx.translate(s.x-face*3.8,s.y-1.4);ctx.scale(face,1);
   const dt=m.t-(q.lastPunch??-Infinity),pose=dt<.083?(q.punchIndex%2?1:2):0;
   ctx.translate(pose?.45:0,0);standFrame('oh_stand',{x:0,y:0},pose*.05+.001,24,0,Math.min(1,.28+t*4));ctx.restore();
  }else if(f.kind==='oh_aizen'){
   const r=(q.bench?10:16)*Math.min(1,.30+t/.34);
   shape(p.x,p.y,r, col[0]+'17',col[0],.19);
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3+t*.81,at=fateShift(p,a,r),next=fateShift(p,a+Math.PI/3,r);
    segment(at.x,at.y,next.x,next.y,col[0]+'98',.14);
    facet(at.x,at.y,4.2,a+Math.PI+(1-Math.min(1,t/.45))*1.5,col);
    const inner=fateShift(p,a,r*.75);facet(inner.x,inner.y,1.2,a+Math.PI,col);
   }
   facet(p.x,p.y,2.4+.3*Math.cos(t*8),t*2,col);
  }else if(!q.stage){
   shape(s.x,s.y,5.4+Math.min(1,t*4),null,col[0],.24);
  }
 }
 for(const e of m.singularFx??[]){
  const t=(m.t-e.born+finishAge)/.42,c=singularPalette(e.f);
  if(t>=1)continue;
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.globalAlpha=Math.min(1,(1-t)*2);
  if(e.kind==='basicStand'){
   const side=m.sides[e.f.side],face=Math.cos(e.angle)<0?-1:1;
   ctx.rotate(-e.angle);ctx.translate(side.x-e.x-face*3.8,side.y-e.y-1.4);ctx.scale(face,1);
   standFrame('oh_stand',{x:0,y:0},(t<.15||t>.68?0:.10)+.001,22);
  }else if(e.kind==='impact'){
   for(let i=0;i<8;i++){const a=i*Math.PI/4+.24;const d=2+7*t;facet(d*Math.cos(a),d*Math.sin(a),2*(1-t)+.4,a,c);}
  }else if(e.kind==='kick'||e.kind==='wake'){
   for(let j=0;j<3;j++){
    const r=e.kind==='wake'?4+j*1.3:e.range-j*.85;
    ctx.beginPath();ctx.arc(0,0,r,-1.25+t*.95,.35+t*.68);ctx.lineWidth=(3-j)*.36;ctx.strokeStyle=c[j];ctx.stroke();
   }
  }else if(e.kind==='thrust'||e.kind==='sweep'){
   const a=e.kind==='thrust'?0:-.85+1.7*Math.min(1,t*2);
   if(e.kind==='sweep'){ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,e.range,-.85,a);ctx.closePath();ctx.fillStyle='#29e7dc26';ctx.fill();}
   ctx.rotate(a);const len=e.range*Math.min(1,.45+t*6);
   segment(0,0,len,0,'#512947',1.8);segment(0,-.16,len,-.16,'#d97651',.9);
   for(const k of [.12,.80,.94])segment(len*k,-.09,len*k+1,-.09,'#ffe28b',1.5);
   facet(len,0,1.8,0,c);
  }else{
   const r=e.range*(e.kind==='pulse'?Math.max(.01,1-t):.55+.47*t);
   shape(0,0,r,null,c[1],.22);
   for(let j=0;j<10;j++){const a=j*Math.PI/5;facet(r*Math.cos(a),r*Math.sin(a),1.25,a+(e.kind==='pulse'?Math.PI:0),c);}
  }
  ctx.restore();
 }
}

function tokyoArc(x,y,r,start,end,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke();
}

function tokyoTendril(from,angle,length,bend,palette,width=2.4){
  ctx.save();ctx.translate(from.x,from.y);ctx.rotate(angle);
  ctx.fillStyle=palette[2];ctx.strokeStyle='#140918';ctx.lineWidth=.35;
  ctx.beginPath();
  ctx.moveTo(-1,-width*.55);
  ctx.bezierCurveTo(length*.26,bend-width,length*.65,-bend-width,length,0);
  ctx.bezierCurveTo(length*.72,-bend+width*.72,length*.38,bend+width,0,width*.6);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle=palette[0];ctx.lineWidth=width*.42;
  ctx.beginPath();ctx.moveTo(.3,0);
  ctx.bezierCurveTo(length*.26,bend-.34,length*.65,-bend+.16,length*.98,0);
  ctx.stroke();
  ctx.strokeStyle=palette[1];ctx.lineWidth=.13;
  ctx.beginPath();ctx.moveTo(length*.41,bend*.2);
  ctx.quadraticCurveTo(length*.74,-bend*.55,length*.97,-.04);ctx.stroke();
  ctx.restore();
}

function tokyoParticles(p,angle,age,palette,count=12,spread=Math.PI){
  for(let i=0;i<count;i++){
    const heading=angle+(i/(count-1)-.5)*spread*2;
    const distance=1+age*(4.5+(i*7%8)*1.6);
    const v=fateShift(p,heading,distance);
    ctx.fillStyle=palette[i%2];
    const size=Math.max(.12,(.38+i%3*.13)*(1-age));
    ctx.fillRect(Math.round(v.x*5)/5,Math.round(v.y*5)/5,size,size);
  }
}

function tokyoBolt(p,a,reach,palette,time){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
  for(const [width,color] of [[4,palette[2]],[1.65,palette[0]],[.48,palette[1]]]){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(0,0);
    for(let i=1;i<=18;i++){
      const x=reach*i/18;
      const y=i===18?0:Math.sin(i*2.1+time*95)*Math.min(1.1,i*.4);
      ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  for(let i=1;i<=5;i++){
    const x=reach*i/6,sign=i%2?1:-1;
    const branch=5+(i*7%6);
    segment(x,0,x+1.8,sign*2.3,palette[0],.35);
    segment(x+1.8,sign*2.3,x+branch,sign*3.4,palette[1],.17);
  }
  ctx.restore();
}

function drawTokyoWindup(m,q,zones){
  const {f,bench}=q,p=m.sides[f.side],palette=TOKYO_KITS[f.kind].palette;
  const age=fateClamp(1-(q.at-m.t)/.65,0,1);
  ctx.save();
  if(f.kind==='tg_rize'){
    const radius=bench?11:15;
    shape(q.origin.x,q.origin.y,radius,'#941b4825',palette[q.locked?1:0],q.locked?.26:.17);
    tokyoArc(q.origin.x,q.origin.y,radius,-Math.PI/2,-Math.PI/2+Math.PI*2*age,palette[1],.3);
    for(let i=0;i<4;i++){
      const a=Math.PI/4+i*Math.PI/2;
      const v=fateShift(q.origin,a,radius*.71);
      facet(v.x,v.y,1.6+age,a+Math.PI,palette);
    }
  }else if(f.kind==='tg_touka'){
    for(let i=0;i<5;i++){
      const a=q.angle+Math.PI+(i-2)*.22;
      facet(p.x,p.y,3.6+(3+Math.abs(2-i))*age,a,palette);
    }
  }else if(f.kind==='tg_juuzou'&&!bench){
    const v=fateShift(p,q.angle,37);
    if(zones){ctx.setLineDash([.65,.45]);segment(p.x,p.y,v.x,v.y,palette[0],.17);ctx.setLineDash([]);}
    tokyoArc(p.x,p.y,5.2,q.angle-1.7,q.angle+.7,palette[0],.42);
    facet(p.x,p.y,6,q.angle+.34,palette);
  }else if(f.kind==='tg_kaneki'){
    const angle=fateAngle(p,m.sides[1-f.side]);
    for(const sign of [-1,1])tokyoTendril(p,angle+Math.PI+sign*.36,5+age*2,sign*1.5,palette,1.25);
  }else if(f.kind==='tg_arima'){
    ctx.translate(p.x,p.y);ctx.rotate(q.angle);
    if(q.stage||bench){
      if(zones){
        ctx.setLineDash([.6,.45]);
        segment(5,0,bench?53:67,0,palette[0],.16);
        ctx.setLineDash([]);
      }
      for(let i=0;i<3;i++){
        const a=m.t*5+i*Math.PI*2/3;
        tokyoArc(5,0,2.3,a,a+1.09,palette[1],.62);
      }
      shape(5,0,1.1,'#5c482b',palette[0],.19);
    }else{
      facet(3,0,4.5,0,['#6d6976','#dcb76a','#181720']);
    }
  }else if(f.kind==='tg_eto'&&!bench){
    for(const sign of [-1,1])facet(p.x,p.y,8+age*3,q.angle+sign*(1.04-.33*age),palette);
    if(zones)tokyoArc(p.x,p.y,20,q.angle-.88,q.angle+.88,palette[0],.2);
  }
  ctx.restore();
}

function drawTokyoEffect(m,e,zones){
  const palette=TOKYO_KITS[e.kind].palette;
  const t=fateClamp((m.t-e.born+finishAge)/e.duration,0,1);
  if(t===1)return;
  const owner=e.follow&&m.combat.present(e.follow)&&m.sides[e.follow.side].team[m.sides[e.follow.side].slot]===e.follow;
  const p=owner?m.sides[e.follow.side]:e;
  ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*1.8);
  switch(e.phase){
    case 'wing':
      for(let i=0;i<6;i++){
        const direction=e.angle+Math.PI+(i-2.5)*.24;
        const v=fateShift(p,e.angle+Math.PI,2);
        facet(v.x,v.y,7+(2.6-Math.abs(2-i))*1.8,direction,palette);
      }
      tokyoParticles(p,e.angle+Math.PI,t,palette,11,1.2);
      break;
    case 'cage':
      for(let i=0;i<4;i++){
        const a=Math.PI/4+i*Math.PI*.5;
        const from=fateShift(p,a,e.radius*.96);
        tokyoTendril(from,a+Math.PI,e.radius*(.88+.16*t),i%2?-3:3,palette,2.3);
      }
      tokyoArc(p.x,p.y,e.radius,0,Math.PI*2,palette[2],.42);
      tokyoParticles(p,e.angle,t,palette,14);
      break;
    case 'cut':
      for(let i=0;i<3;i++)tokyoArc(p.x,p.y,5+t*6+i*.52,e.angle-.92-i*.08,e.angle+.72+i*.12,palette[i],i===0?.85:.25);
      tokyoParticles(p,e.angle,t,palette,13,1.5);
      break;
    case 'rinkaku':
      for(const sign of [-1,1]){
        const from=fateShift(p,e.angle+sign*Math.PI/2,2);
        tokyoTendril(from,e.angle+sign*.07,e.reach*(1-.35*t),sign*(e.alternate?-3.1:3.1),palette,2.7);
      }
      if(zones)tokyoArc(p.x,p.y,e.reach,e.angle-.10,e.angle+.10,palette[1],.17);
      break;
    case 'heal':
      for(let i=0;i<4;i++){
        const a=t*3+i*Math.PI/2;
        const v=fateShift(p,a,5.8+t*1.4);
        segment(v.x-.5,v.y,v.x+.5,v.y,'#99ffbf',.25);
        segment(v.x,v.y-.5,v.x,v.y+.5,'#ddffe8',.25);
      }
      break;
    case 'ixa':
      facet(p.x,p.y,e.reach*(1-t*.18),e.angle,['#a094a3','#f1ce79','#232132']);
      for(const n of [4,5.1]){
        const v=fateShift(p,e.angle,n);
        const w=fateShift(v,e.angle+Math.PI/2,1.02);
        const z=fateShift(v,e.angle-Math.PI/2,1.02);
        segment(w.x,w.y,z.x,z.y,'#e3b160',.33);
      }
      break;
    case 'beam':
      tokyoBolt(p,e.angle,e.reach,palette,m.t);
      break;
    case 'guard':
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+t*.48;
        const v=fateShift(p,a,5.1);
        facet(v.x,v.y,2.6,a-.52,palette);
      }
      tokyoArc(p.x,p.y,5.45,0,Math.PI*2,palette[1],.19);
      break;
    case 'owl':
      for(const sign of [-1,1]){
        const a=e.angle+sign*(.84-.61*Math.min(1,t*3));
        const from=fateShift(p,e.angle+sign*Math.PI/2,3.2);
        facet(from.x,from.y,e.reach*.93,a,palette);
        facet(from.x,from.y,e.reach*.92,a,['#c2bacd','#fff0e4','#62142d']);
        tokyoArc(p.x,p.y,12+t*7,e.angle+sign*.38-.33,e.angle+sign*.38+.33,palette[0],.48);
      }
      break;
    case 'impact':
      tokyoParticles(p,e.angle,t,palette,e.kind==='tg_eto'?17:12,2.3);
      tokyoArc(p.x,p.y,1+t*5,0,Math.PI*2,palette[1],.24);
      break;
    case 'fade':
      tokyoParticles(p,e.angle,t,palette,7,1.6);
      break;
  }
  ctx.restore();
}

function drawTokyo(m,zones){
  for(const q of m.tokyoMoves??[])drawTokyoWindup(m,q,zones);
  for(const e of m.tokyoFx??[])drawTokyoEffect(m,e,zones);
  for(const s of m.sides){
    const f=s.team[s.slot];
    if(!f)continue;
    if(s.dash?.tokyo){
      const a=s.dash.angle,palette=TOKYO_KITS[f.kind].palette;
      const tail=fateShift(s,a+Math.PI,10);
      facet(tail.x,tail.y,9,a,palette);
      tokyoArc(s.x,s.y,5.6,a-1.32,a+1.32,palette[0],.5);
    }
  }
  for(const s of m.shots){
    if(s.kind!=='tokyoShot')continue;
    const palette=TOKYO_KITS[s.f.kind].palette;
    const tail=fateShift(s,s.angle+Math.PI,s.f.kind==='tg_touka'?5.4:3.3);
    segment(tail.x,tail.y,s.x,s.y,palette[2],.65);
    facet(s.x,s.y,s.f.kind==='tg_touka'?2.6:1.9,s.angle,palette);
    if(zones)shape(s.x,s.y,s.attack.radius,null,palette[1],.1);
  }
}

function drawTokyoDots(m,f,s){
  for(const id of ['tg_suture','tg_kakuja']){
    const dot=f.dots?.get(id);
    if(!dot)continue;
    const palette=TOKYO_KITS[id==='tg_suture'?'tg_juuzou':'tg_eto'].palette;
    const t=m.t-dot.start,burst=dot.lastTick!==null&&m.t-dot.lastTick<.14;
    ctx.save();ctx.globalAlpha=burst?1:.78;
    if(id==='tg_suture'){
      for(const [x,y] of [[-3,-1.5],[2,.2],[-.4,2.8]]){
        segment(s.x+x-.85,s.y+y+.55,s.x+x+.85,s.y+y-.55,'#ff3c61',burst?.35:.22);
        for(const w of [-.4,.4])segment(s.x+x+w-.21,s.y+y-.39,s.x+x+w+.21,s.y+y+.39,palette[1],.18);
      }
    }else{
      for(let i=0;i<5;i++){
        const a=t*1.6+i*Math.PI*2/5;
        const v=fateShift(s,a,4.5);
        facet(v.x,v.y,burst?2.4:1.65,a+.29,palette);
      }
    }
    ctx.restore();
  }
}


  if(!match.result||finishAge<.48){
    drawTokyo(match,false);
    drawSingular(match);
    for(const shot of match.shots){
      if(shot.fate?.shot==='oh_fist')standFrame('oh_fist',shot,0,13,shot.angle);
    }
    for(const side of match.sides){
      const active=side.team[side.slot];
      if(active)drawTokyoDots(match,active,side);
    }
  }
}
