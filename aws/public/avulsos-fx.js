import {avSheets} from './avulsos-fx-data.js';
import {avFieldsHold} from './duel.js';

const R=4;
const fateAngle=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x);
const fateShift=(point,angle,d)=>({x:point.x+d*Math.cos(angle),y:point.y+d*Math.sin(angle)});
const avDotArt={itachi_chamas:'itachi_estado',akame_maldicao:'akame_estado',geralt_brasas:'geralt_estado'};
const avImages=new Map();
function avDraw(ctx,motion,key,point,age,width,angle=0){
 const d=avSheets[key];if(!d||age<0)return;
 const i=Math.floor(age*1000/d.ms);
 if(!d.loop&&i>=d.frames)return;
 if(!avImages.has(key)){
  const image=new Image();avImages.set(key,image);image.src='art/avulsos-fx/'+key+'.png';
 }
 const image=avImages.get(key);
 if(!image.complete||!image.naturalWidth)return;
 const [w,h]=d.cell,[x,y]=d.pivot,k=width/w;
 ctx.save();ctx.translate(point.x,point.y);ctx.rotate(angle);
 ctx.drawImage(image,(motion?i%d.frames:Math.floor(d.frames/2))*w,0,w,h,-x*k,-y*k,w*k,h*k);
 ctx.restore();
}
function avOutline(ctx,p,cfg,a=0){
 ctx.save();ctx.beginPath();ctx.translate(p.x,p.y);
 if(cfg.shape==='sector'){
  ctx.rotate(a);ctx.moveTo(0,0);ctx.arc(0,0,cfg.radius,-cfg.half,cfg.half);ctx.closePath();
 }else ctx.arc(0,0,cfg.radius,0,2*Math.PI);
 ctx.strokeStyle=cfg.shape==='sector'?'#ffd688c2':'#cbb8ffd4';
 ctx.fillStyle=cfg.shape==='sector'?'#ad5c331f':'#6a58a828';
 ctx.lineWidth=.18;ctx.fill();ctx.stroke();ctx.restore();
}
export function paintAvulsos(ctx,m,motion,finish=0){
 const t=m.t;
 if(!m.result){
  for(const field of m.avIceFields??[]){
   avOutline(ctx,field.p,field.cfg);
   avDraw(ctx,motion,'esdeath_campo',field.p,t-field.born,2.14*field.cfg.radius);
  }
  for(const trap of m.avTraps??[]){
   avOutline(ctx,trap.p,{shape:'circle',radius:trap.cfg.radius});
   avDraw(ctx,motion,'esdeath_armadilha',trap.p,t-trap.born,2.16*trap.cfg.radius);
  }
  for(const q of m.avMoves??[]){
   const side=m.sides[q.f.side],other=m.sides[1-q.f.side];
   if(q.cfg.trap)avOutline(ctx,q.p,{shape:'circle',radius:q.cfg.radius});
   if(q.cfg.shape){
    const a=q.angle??fateAngle(side,other);
    avOutline(ctx,q.p??side,q.cfg,a);
   }
   const at=q.origin??side;
   if(q.origin)avDraw(ctx,motion,q.f.kind==='av_jinwoo'?'jinwoo_sombra':'kurumi_relogio',at,t-q.born,9);
   else avDraw(ctx,motion,q.cfg.charge,at,t-q.born,q.f.kind==='av_kurumi'?18:11);
  }
  for(const side of m.sides){
   const u=side.team[side.slot];if(!u)continue;
   if(u.avWard?.until>t)avDraw(ctx,motion,u.avWard.cfg.wardArt,side,t-u.avWard.born,15);
   if(u.avExposedUntil>m.combat.time)avDraw(ctx,motion,'lelouch_marca',side,t,13);
   if(u.avFreeze?.until>m.combat.time&&u.stunUntil>m.combat.time)avDraw(ctx,motion,u.avFreeze.art,side,t-u.avFreeze.born,15);
   if(u.avBoostUntil>m.combat.time)avDraw(ctx,motion,'lelouch_comando',side,t-u.avBoostStart,15);
   if(u.avRushUntil>m.combat.time)avDraw(ctx,motion,'baki_velocidade',side,t-u.avRushStart,12);
   if(u.avSlowUntil>m.combat.time)avDraw(ctx,motion,'esdeath_frio',side,t-u.avSlowStart,13);
   for(const [key,state] of u.dots??[])avDraw(ctx,motion,avDotArt[key],side,t-state.start,14.4);
   const checkpoint=u.avRewind;
   if(checkpoint?.until>t){
    if(checkpoint.position)avDraw(ctx,motion,'kurumi_ancora',checkpoint.checkpoint,t-checkpoint.start,11);
    avDraw(ctx,motion,'kurumi_aleph',side,t-checkpoint.start,15);
   }
   if(u.avBlackFlash?.until>t)avDraw(ctx,motion,'yuji_pulso',side,t-u.avBlackFlash.born,13);
   const d=side.dash;
   if(d?.avulsos)avDraw(ctx,motion,d.art,fateShift(side,d.angle,R),t-d.born,19,d.angle);
  }
  for(const s of m.shots){
   if(avFieldsHold(m,s))avDraw(ctx,motion,'esdeath_congelado',s,0,8);
   if(!s.avulsos)continue;
   const width=s.art==='jinwoo_igris'||s.art==='jinwoo_beru'?23:s.art==='yuji_sangue'?22:16;
   avDraw(ctx,motion,s.art,s,t-s.born,width,s.angle);
  }
 }
 for(const e of m.avFx??[]){
  const p=e.follow?m.sides[e.follow.side]:e;
  if(e.follow&&!m.combat.present(e.follow))continue;
  const age=t-e.born+finish;
  if(e.cfg&&age<.15)avOutline(ctx,p,e.cfg,e.aim);
  avDraw(ctx,motion,e.art,p,age,e.width,e.angle);
 }
}
