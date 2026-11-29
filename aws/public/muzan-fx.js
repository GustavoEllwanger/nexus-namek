export function paintMuzan(ctx,match,motion,finishAge=0){
  if(!match.result){
    for(const field of match.muzanFields??[]){
      ctx.save();ctx.lineCap='round';
      for(const [a,b] of field.lines){
        ctx.setLineDash([]);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle=field.active?'#b52b61a0':'#e0527748';
        ctx.lineWidth=2*field.halfWidth;ctx.stroke();
        ctx.strokeStyle=field.active?'#ff9cae':'#ff839b';
        ctx.lineWidth=field.active?.46:.22;
        if(!field.active)ctx.setLineDash([1,.72]);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  for(const fx of match.bossFx??[]){
    if(fx.art!=='world_muzan_impact')continue;
    const age=match.t-fx.born+finishAge;
    if(age<0||age>=.32)continue;
    const radius=motion?2+22*age:4;
    ctx.save();ctx.globalAlpha=1-age/.32;
    ctx.fillStyle='#ffb3bd';
    for(let i=0;i<7;i++){
      const angle=i*2*Math.PI/7;
      ctx.fillRect(fx.x+radius*Math.cos(angle)-.26,fx.y+radius*Math.sin(angle)-.26,.52,.52);
    }
    ctx.restore();
  }
}
