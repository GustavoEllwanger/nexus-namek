import {fateSheets} from './fate-fx-data.js';

const fateImages=new Map();
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function drawFate(ctx,motion,art,p,age,width,angle=0,opacity=1){
 const d=fateSheets[art];
 if(!d||age<0)return;
 if(!fateImages.has(art)){
  const im=new Image();
  fateImages.set(art,im);
  im.src='art/fate-fx/'+art+'.png';
 }
 const im=fateImages.get(art);
 if(!im.complete||!im.naturalWidth)return;
 const frame=Math.floor(age*1000/d.ms);
 const i=motion?frame%d.frames:Math.floor(d.frames/2);
 if(!d.loop&&frame>=d.frames)return;
 const [w,h]=d.cell,[px,py]=d.pivot,k=width/w;
 ctx.save();ctx.globalAlpha=opacity;
 ctx.translate(p.x,p.y);ctx.rotate(angle);
 ctx.drawImage(im,i*w,0,w,h,-px*k,-py*k,w*k,h*k);
 ctx.restore();
}
export function paintFate(ctx,m,motion,finishAge=0){
 const t=m.t;
 if(!m.result){
 for(const trap of m.fateTraps??[]){
  const armed=t>=trap.armed;
  drawFate(ctx,motion,'rin_armadilha',trap,t-trap.born,trap.r*112/50,0,armed?1:.52);
 }
 for(const move of m.fateMoves??[]){
  const {place,born,cfg,f}=move;
  if(place)drawFate(ctx,motion,'gil_portal',place,t-born,11*clamp((t-born)/.13,.16,1));
  else if(cfg.charge){
   const side=m.sides[f.side];
   drawFate(ctx,motion,cfg.charge,side,t-born,13);
  }
 }
 for(const p of m.fatePortals??[]){
  const factor=clamp(1-(t-p.born)/.14,0,1);
  drawFate(ctx,motion,'gil_portal',p,t-p.born,11*factor,0,factor);
 }
 for(const s of m.shots){
  if(!s.fate)continue;
  drawFate(ctx,motion,s.fate.shot,s,t-s.born,s.width,s.angle);
 }
 for(const s of m.sides){
  const u=s.team[s.slot];
  if(!u)continue;
  if(u.fateWard?.until>t){
   const w=u.fateWard;
   drawFate(ctx,motion,w.art,s,t-w.born,15,0,clamp((w.until-t)*8,0,1));
  }
  if(u.fateSlowUntil>m.combat.time)drawFate(ctx,motion,'rider_olhos_marca',s,t-(u.fateSlowUntil/1000-1.4),12);
  if(u.fateBoostUntil>m.combat.time)drawFate(ctx,motion,'lancer_velocidade',s,t-(u.fateBoostUntil/1000-1.4),11,Math.atan2(s.vy,s.vx));
  if(s.dash?.fate){
   const dash=s.dash,p={x:s.x+4*Math.cos(dash.angle),y:s.y+4*Math.sin(dash.angle)};
   drawFate(ctx,motion,dash.art,p,t-dash.born,19,dash.angle);
  }
 }
 }
 for(const f of m.fateFx??[]){
  const age=t-f.born+finishAge;
  if(f.sector&&f.art==='archer_corte'&&age<.14){
   const {radius,half}=f.sector;
   ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.arc(f.x,f.y,radius,f.angle-half,f.angle+half);ctx.closePath();
   ctx.strokeStyle='#f6c9e9';ctx.lineWidth=.15;ctx.stroke();
  }
  const width=f.width??24*160/126.67;
  drawFate(ctx,motion,f.art,f,age,width,f.angle);
 }
}
