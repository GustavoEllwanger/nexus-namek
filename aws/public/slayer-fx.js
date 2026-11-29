import {slayerSheets} from './slayer-fx-data.js';

const imgs=new Map();
const prefixes=new Set();
function loadSlayerImage(key){
  if(!imgs.has(key)){
    const im=new Image();
    im.src=slayerSheets[key].file;
    imgs.set(key,im);
  }
  return imgs.get(key);
}

function draw(ctx,key,x,y,age,motion,heading=0,scale=1){
  const data=slayerSheets[key];
  if(!data)return;
  const {cell:[w,h],frames,ms,pivot:[px,py],width,loop}=data;
  const i=Math.floor(age*1000/ms);
  if(i<0||(!loop&&i>=frames))return;
  const sprite=loadSlayerImage(key);
  if(!sprite.complete||!sprite.naturalWidth)return;
  const frame=motion?i%frames:Math.floor(frames/2);
  const factor=width*scale/w;
  ctx.save();ctx.translate(x,y);ctx.rotate(heading);
  ctx.drawImage(sprite,frame*w,0,w,h,-px*factor,-py*factor,w*factor,h*factor);
  ctx.restore();
}

export function paintSlayer(ctx,match,motion,finishAge){
  if(!match.result){
    for(const side of match.sides){
      for(const unit of side.team){
        const prefix=unit.kind+'_';
        if(!prefix.startsWith('slayer_')||prefixes.has(prefix))continue;
        for(const key of Object.keys(slayerSheets))if(key.startsWith(prefix))loadSlayerImage(key);
        prefixes.add(prefix);
      }
      const dash=side.dash;
      if(dash?.slayer)draw(ctx,dash.art,side.x,side.y,match.t-dash.born,motion,dash.angle);
      const unit=side.team[side.slot];
      for(const [key,art] of [['tanjiro_brasas','slayer_tanjiro_dot'],['inosuke_ferida','slayer_inosuke_dot'],['kokushibo_luas','slayer_kokushibo_dot']]){
        const dot=unit?.dots?.get(key);
        if(dot)draw(ctx,art,side.x,side.y,match.t-dot.start,motion);
      }
    }
    for(const move of match.slayerMoves??[]){
      if(move.shots)continue;
      const own=match.sides[move.f.side],target=match.sides[1-move.f.side];
      const angle=Math.atan2(target.y-own.y,target.x-own.x);
      const shift=move.bench?4.1:5;
      draw(ctx,move.f.kind+'_charge',own.x+Math.cos(angle)*shift,own.y+Math.sin(angle)*shift,
        match.t-move.born,motion,angle,move.bench?.76:1);
    }
    for(const shot of match.shots){
      if(shot.slayer)draw(ctx,shot.art,shot.x,shot.y,match.t-shot.born,motion,shot.angle);
    }
  }
  for(const fx of match.bossFx??[]){
    if(fx.art.startsWith('slayer_'))draw(ctx,fx.art,fx.x,fx.y,match.t-fx.born+finishAge,motion,fx.angle);
  }
}
