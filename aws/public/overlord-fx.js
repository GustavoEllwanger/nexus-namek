import {overlordSheets} from './overlord-fx-data.js';

const ovImages=new Map();
function ovDraw(ctx,motion,key,point,age,width,angle=0,opacity=1,height){
 const sheet=overlordSheets[key];
 if(!sheet||age<0)return;
 const frame=Math.floor(age*1000/sheet.ms);
 if(!sheet.loop&&frame>=sheet.frames)return;
 if(!ovImages.has(key)){
  const im=new Image();ovImages.set(key,im);
  im.src='art/overlord-fx/'+key+'.png';
 }
 const im=ovImages.get(key);
 if(!im.complete||!im.naturalWidth)return;
 const [w,h]=sheet.cell,[px,py]=sheet.pivot,sx=width/w,sy=(height??h*sx)/h;
 ctx.save();ctx.translate(point.x,point.y);ctx.rotate(angle);ctx.globalAlpha=opacity;
 ctx.drawImage(im,(motion?frame%sheet.frames:Math.floor(sheet.frames/2))*w,0,w,h,-px*sx,-py*sy,w*sx,h*sy);
 ctx.restore();
}
function ovOutline(ctx,cfg,zone,a,loud){
 const tint=cfg.area==='wall'?'#cc8aff':'#b0ddff';
 ctx.save();ctx.translate(zone.x,zone.y);ctx.rotate(a);
 ctx.strokeStyle=tint;ctx.globalAlpha=loud?.9:.68;ctx.lineWidth=loud?.23:.15;
 if(cfg.area==='wall'){
  ctx.fillStyle='#7234a43b';ctx.fillRect(-cfg.halfLength,-cfg.radius,cfg.halfLength*2,cfg.radius*2);
  ctx.strokeRect(-cfg.halfLength,-cfg.radius,cfg.halfLength*2,cfg.radius*2);
 }else{
  ctx.beginPath();ctx.arc(0,0,cfg.radius,0,2*Math.PI);
  ctx.fillStyle='#3267c52a';ctx.fill();ctx.stroke();
 }
 ctx.restore();
}
export function paintOverlord(ctx,m,motion,finish=0){
 const t=m.t;
 if(!m.result){
  for(const q of m.ovMoves??[]){
   const {cfg,zone,angle,f,born}=q,s=m.sides[f.side];
   if(zone||cfg.area==='aura'){
    const point=zone??s;
    ovOutline(ctx,cfg,point,angle??0,false);
    if(cfg.warning)ovDraw(ctx,motion,cfg.warning,point,t-born,cfg.radius*112/50,0,.94);
   }
   if(cfg.charge)ovDraw(ctx,motion,cfg.charge,s,t-born,13);
  }
  for(const s of m.sides){
   const u=s.team[s.slot];
   if(!u)continue;
   const ward=u.ovWard;
   if(ward?.until>t)ovDraw(ctx,motion,'albedo_defesa',s,t-ward.born,15,0,Math.min(1,(ward.until-t)*8));
   if(u.ovChillUntil>m.combat.time)ovDraw(ctx,motion,'cocytus_frio',s,t-(u.ovChillUntil/1000-1.4),11);
   if(u.ovRushUntil>m.combat.time)ovDraw(ctx,motion,'aura_velocidade',s,t-(u.ovRushUntil/1000-.9),12);
   const dot=u.dots?.get('overlord_hellfire');
   if(dot)ovDraw(ctx,motion,'demiurge_estado',s,t-dot.start,12);
   const dash=s.dash;
   if(dash?.overlord){
    const tip={x:s.x+4*Math.cos(dash.angle),y:s.y+4*Math.sin(dash.angle)},age=t-dash.born;
    ovDraw(ctx,motion,dash.art,tip,age,22,dash.angle);
   }
  }
  for(const shot of m.shots){
   if(!shot.overlord)continue;
   const {cfg}=shot.overlord,age=t-shot.born;
   ovDraw(ctx,motion,shot.art,shot,age,cfg.width,shot.angle);
  }
 }
 for(const fx of m.overlordFx??[]){
  const {cfg,follow}=fx,age=t-fx.born+finish;
  if(follow&&!m.combat.present(follow))continue;
  const p=follow?m.sides[follow.side]:fx;
  if(cfg?.area&&age<.18)ovOutline(ctx,cfg,p,fx.angle,false);
  const wall=cfg?.area==='wall',angle=wall?fx.angle:0;
  const height=wall?cfg.radius*2:undefined;
  ovDraw(ctx,motion,fx.art,p,age,fx.width,angle,1,height);
 }
}
