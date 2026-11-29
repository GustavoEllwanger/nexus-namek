import {chainsawSheets} from './chainsaw-fx-data.js';

const images=new Map();
function draw(ctx,art,x,y,age,motion,width,angle=0){
  const sheet=chainsawSheets[art];
  if(!sheet||age<0)return;
  const frame=Math.floor(age*1000/sheet.ms);
  if(!sheet.loop&&frame>=sheet.frames)return;
  if(!images.has(art)){
    const image=new Image();
    image.src='art/chainsaw-fx/'+art+'.png';
    images.set(art,image);
  }
  const image=images.get(art);
  if(!image.complete||!image.naturalWidth)return;
  const [w,h]=sheet.cell,[px,py]=sheet.pivot,scale=width/w;
  const i=motion?frame%sheet.frames:Math.floor(sheet.frames/2);
  ctx.save();
  ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(image,i*w,0,w,h,-px*scale,-py*scale,w*scale,h*scale);
  ctx.restore();
}

export function paintChainsaw(ctx,match,motion,finishAge){
  if(!match.result){
    for(const move of match.chainsawMoves??[]){
      const {cfg,f,zones,born}=move,s=match.sides[f.side],age=match.t-born;
      if(move.index>0)continue;
      if(zones){
        const edge=cfg.area==='raposa'?33:29;
        for(const zone of zones)
          draw(ctx,cfg.warning,zone.x,zone.y,age,motion,cfg.radius*chainsawSheets[cfg.warning].cell[0]/edge);
        if(cfg.area==='raposa')draw(ctx,'aki_mordida',zones[0].x,zones[0].y,match.t-move.at+.10,motion,22);
      }else if(cfg.charge){
        draw(ctx,cfg.charge,s.x,s.y,age,motion,13);
      }
    }
    for(const mark of match.chainsawMarks??[]){
      const s=match.sides[mark.target.side];
      draw(ctx,'makima_correntes',s.x,s.y,match.t-mark.born,motion,12);
    }
    for(const s of match.sides){
      const unit=s.team[s.slot];
      if(unit.futureWardUntil>match.combat.time)
        draw(ctx,'aki_futuro',s.x,s.y,2-(unit.futureWardUntil-match.combat.time)/1000,motion,12);
      const bleed=unit.dots?.get('denji_ferida');
      if(bleed)draw(ctx,'denji_sangramento',s.x,s.y,match.t-bleed.start,motion,12);
      if(s.dash?.chainsaw)
        draw(ctx,s.dash.art,s.x,s.y,match.t-s.dash.born,motion,20,s.dash.angle);
    }
    for(const s of match.shots)
      if(s.chainsaw)draw(ctx,s.art,s.x,s.y,match.t-s.born,motion,16,s.angle);
  }
  for(const fx of match.bossFx??[])
    if(chainsawSheets[fx.art])draw(ctx,fx.art,fx.x,fx.y,match.t-fx.born+finishAge+(fx.art==='aki_mordida'?.10:0),motion,fx.radius?fx.radius*2.25:14,fx.angle);
}
