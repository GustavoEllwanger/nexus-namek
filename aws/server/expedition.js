import {ATTEMPTS, DIFFICULTIES, LEVEL_UNLOCK, luckMultiplier, FLOORS, CAMP_INTERVAL, PASSIVE_HEAL, CAMP_HEAL, CAMP_REVIVE} from '../public/expedition-rules.js';

const BASE_WEIGHTS=[.57,.27,.11197,.038,.008,.00165,.00032,.00005,.00001,.000005];
export function tierWeights(floor,difficulty){
  const mult=luckMultiplier(floor,difficulty);
  const weights=BASE_WEIGHTS.map((weight,index)=>index>=4?weight*mult:weight);
  weights[0]+=1-weights.reduce((sum,weight)=>sum+weight,0);
  if(weights[0]<.05){
    const lower=weights[1]+weights[2]+weights[3];
    const factor=(lower+weights[0]-.05)/lower;
    weights[0]=.05;
    for(let i=1;i<4;i++)weights[i]*=factor;
  }
  return weights;
}

const ENCOUNTERS = [
  [0,'Saída da vila', ['yamcha'], .85],
  [0,'Passagem rochosa', ['kuririn'], .88],
  [9,'Posto avançado', ['genos'], .72],
  [2,'Rota em disputa', ['kakashi-mangekyo','iruka'], .77],
  [1,'Primeiro bloqueio', ['mihawk','zoro'], .75],
  [13,'Linha de defesa', ['albedo','cocytus'], .81],
  [14,'Terreno hostil', ['tokyo-arima','tokyo-rize'], .87],
  [8,'Caçadores em formação', ['chrollo','hisoka','biscuit'], .88],
  [2,'A vanguarda', ['pain','obito-uchiha','jolyne'], .91],
  [13,'O guardião de Nazarick', ['ainz','albedo','aura'], .88],
  [8,'A corte', ['meruem-pos-rosa','neferpitou','knuckle','leorio'], .93],
  [2,'Contra-ataque', ['sasuke-uchiha','itachi','minato','tenten'], .91],
  [4,'Domínio arcano', ['gojo','sukuna-forma-original','nanami'], .86],
  [14,'Distrito 20', ['tokyo-eto','tokyo-rize','tokyo-juuzou'], .90],
  [0,'O tirano de Namek', [{world:0,template:'gojo'},'cocytus','orihime'], 1.08],
  [2,'Invasão ao santuário', [{world:2,template:'tokyo-eto'},'minato','genos'], 1.10],
  [12,'O tesouro do Graal', [{world:12,template:'ainz'},'byakuya','orihime'], 1.11],
  [9,'A última evolução', [{world:9,template:'meruem-pos-rosa'},'genos','bang'], 1.15],
  [10,'Castelo Infinito', [{world:10,template:'gojo'},'jolyne','cocytus'], 1.16],
  [11,'A escuridão primordial', [{world:11,template:'sukuna-forma-original'},'kakyoin','neferpitou','jolyne'], 1.20],
  [1,'Travessia do East Blue', [{world:1,template:'cocytus'},'zoro','sanji'], 1.00],
  [7,'Corrente de aço', ['jolyne','bruno-bucciarati','josuke-parte-4'], .97],
  [12,'Território de gelo', ['esdeath','tokyo-rize','rider'], .98],
  [6,'As muralhas do reino', [{world:6,template:'cocytus'},'lancer','diane'], 1.00],
  [0,'O campo de batalha de Namek', [{world:0,template:'beerus'},'vegeta','kuririn'], 1.06],
  [14,'Ala de contenção', ['tokyo-arima','tokyo-juuzou','tokyo-touka'], 1.01],
  [4,'Chamas da invasão', [{world:4,template:'genos'},'nanami','minato'], 1.03],
  [12,'Escolta da cavalaria', ['saber','lancer','archer'], 1.04],
  [9,'A perseguição do ogro', ['yujiro','baki','pickle'], 1.04],
  [12,'A batalha pelo Graal', [{world:12,template:'gilgamesh'},'archer','rider'], 1.10],
  [1,'O sítio das duas lâminas', ['mihawk','zoro','cocytus'], 1.05],
  [8,'O covil das formigas', [{world:8,template:'meruem-pos-rosa'},'neferpitou','knuckle'], 1.06],
  [2,'A sombra do eclipse', ['obito-uchiha','itachi','minato'], 1.06],
  [9,'O corredor sem espaço', ['accelerator','genos','metal-bat'], 1.06],
  [13,'Guardiões de Nazarick', [{world:13,template:'ainz'},'albedo','shalltear'], 1.10],
  [1,'A frente do Novo Mundo', ['shanks','kaido','zoro'], 1.08],
  [4,'A ruptura do santuário', [{world:2,template:'sukuna-forma-original'},'mahoraga','nanami'], 1.10],
  [14,'O retorno da Coruja', [{world:14,template:'tokyo-eto'},'tokyo-arima','tokyo-juuzou'], .88],
  [9,'A marcha de Boros', [{world:9,template:'saitama'},'genos','blast'], 1.10],
  [10,'A última noite de Muzan', [{world:10,template:'yoriichi'},'kokushibo','inosuke'], 1.14],
  [3,'Cerco da Soul Society', [{world:3,template:'yhwach'},'ikkaku','grimmjow'], 1.12],
  [5,'A rota dos Ventos', [{world:5,template:'cocytus'},'yami','noelle'], 1.10],
  [6,'A hora dos pecados', ['rei-dos-demonios','meliodas-magia-verdadeira','diane'], 1.10],
  [4,'Confronto no vazio', ['gojo','sukuna-forma-original','orihime'], 1.10],
  [10,'O castelo sem saída', [{world:10,template:'yoriichi'},{world:14,template:'tokyo-eto'},'kokushibo'], 1.13],
  [13,'O portão de Nazarick', [{world:13,template:'ainz'},{world:12,template:'gilgamesh'},'cocytus'], 1.14],
  [9,'A fronteira do poder', ['garou-cosmico','blast','genos'], 1.14],
  [0,'A última patrulha', [{world:0,template:'beerus'},'vegeta','broly'], 1.15],
  [8,'Antes do amanhecer', ['meruem-pos-rosa','kaguya-otsutsuki','esdeath'], 1.15],
  [11,'A última escuridão', [{world:11,template:'sukuna-forma-original'},{world:12,template:'gilgamesh'},'jolyne','neferpitou'], 1.20],
];
const LIMIT=90;
const COMBAT_STATS=['hp','attack','magic','defense','resistance'];

export function expeditionEnemies(floor,difficulty,level,game){
  const [world,name,roster,stageScale]=ENCOUNTERS[floor-1];
  const progress=(floor-1)/(FLOORS-1);
  const enemyFactor=DIFFICULTIES[difficulty].power*stageScale;
  const reserveFactor=roster.length>=4?.70:roster.length===3?.80:.89;
  const factors=[.41+.71*progress,.34+.75*progress,.34+.75*progress,.45+.64*progress,.45+.64*progress];
  const xp=game.xpTo(level);
  const lead=game.CHARACTERS[roster[0].template??roster[0]];
  const right=roster.map((entry,index)=>{
    const id=entry.template??entry;
    if(!game.CHARACTERS[id]||game.CHARACTERS[id].tier>=9)throw Error('Adversário inválido na Expedição');
    const unit=game.fighter({id,uid:'expedition-enemy-'+index,xp},undefined,lead,true);
    unit.sustain=.68;
    if(typeof entry==='object'){
      const boss=game.WORLDS[entry.world].boss;
      Object.assign(unit,{id:'expedition-boss-'+entry.world,name:boss.name,kind:boss.arenaKind??boss.kind,
        sprite:'enemy-'+(entry.world+1)+'-5',color:boss.color,skill:boss.skill??'Ofensiva de '+boss.name});
    }
    for(const [i,key] of COMBAT_STATS.entries())unit[key]=Math.max(1,Math.round(unit[key]*enemyFactor*factors[i]*(index===0?1:reserveFactor)));
    return unit;
  });
  return {name,world,right};
}

export function expeditionRecruit(floor,difficulty,pools,random){
  const weights=tierWeights(floor,difficulty);
  let draw=random(),tier=0;
  while(tier<weights.length-1&&draw>=weights[tier])draw-=weights[tier++];
  const pool=pools[tier],card=pool[Math.floor(random()*pool.length)];
  const shinyChance=tier>=6&&tier<9?.10:.05;
  const shiny=random()<shinyChance;
  return {id:card.id,shiny,trait:null,oddsBasis:'recruitable',
    odds:Math.round(pool.length/(weights[tier]*(shiny?shinyChance:1-shinyChance)))};
}

export function expeditionAction(state,action,now,context){
  const {game,day,createDuel,finishDuel,applyHealth,outcome,captures,random}=context;
  const stored=state.expedition??{sequence:0};
  if(action.sequence!==stored.sequence||(state.unlocked??0)<LEVEL_UNLOCK)return false;
  const run=stored.run;
  const active=run?.status==='camp'||run?.status==='ready';
  switch(action.type){
    case 'expeditionStart': {
      const difficulty=action.difficulty;
      if(active||typeof difficulty!=='string'||!Object.hasOwn(DIFFICULTIES,difficulty)||!state.team.length||
        state.team.some(uid=>game.readyAt(state,uid)>now))return false;
      const attempts=stored.day===day?{...stored.attempts}:{};
      if((attempts[difficulty]??0)>=ATTEMPTS)return false;
      const leader=game.CHARACTERS[state.collection.find(u=>u.uid===state.leader)?.id];
      const mastery=game.dexMastery(state);
      const party=state.team.map(uid=>game.fighter(state.collection.find(u=>u.uid===uid),state.positions[uid],leader,true,mastery));
      attempts[difficulty]=(attempts[difficulty]??0)+1;
      state.expedition={day,attempts,sequence:stored.sequence+1,run:{
        difficulty,party,level:Math.max(90,...party.map(f=>f.level)),health:party.map(()=>1),
        floor:1,status:'ready',campUsedAt:0,
      }};
      return true;
    }
    case 'expeditionLeave':
      if(!active)return false;
      run.status='left';
      break;
    case 'expeditionRest': {
      const index=action.index,hp=run?.health[index];
      if(run?.status!=='camp'||run.floor%CAMP_INTERVAL!==0||run.campUsedAt===run.floor||
        !Number.isInteger(index)||!Number.isFinite(hp)||hp>=1)return false;
      run.health[index]=hp===0?CAMP_REVIVE:Math.min(1,hp+CAMP_HEAL);
      run.campUsedAt=run.floor;
      break;
    }
    case 'expeditionFight': {
      if(!active)return false;
      const floor=run.floor+(run.status==='camp'?1:0);
      if(action.floor!==floor)return false;
      const left=run.party.flatMap((f,index)=>run.health[index]>0?[{...f,initialHpRatio:run.health[index]}]:[]);
      const {name,world,right}=expeditionEnemies(floor,run.difficulty,run.level,game);
      const match=finishDuel(applyHealth(createDuel(left,right,LIMIT),left));
      const result=outcome(match);
      const healthByUid=new Map(match.sides[0].team.map(f=>[f.uid,Math.max(0,f.hp/f.maxHp)]));
      run.health=run.party.map(f=>healthByUid.get(f.uid)??0);
      run.floor=floor;
      run.status=result==='Vitória'?(floor===FLOORS?'complete':'camp'):'lost';
      const replay={expedition:true,physics:9,sequence:stored.sequence+1,floor,name,world,left,right,limit:LIMIT,
        launchSeed:match.launchSeed,result};
      if(result==='Vitória'){
        const reward=expeditionRecruit(floor,run.difficulty,context.pools,random);
        const unit={...reward,uid:'expedition-'+replay.sequence,xp:game.xpTo(Math.min(game.levelCap(state),run.level))};
        game.addCapture(state,unit);
        captures.push(unit);
        replay.recruit=unit;
        if(run.status==='camp')run.health=run.health.map(hp=>hp>0?Math.min(1,hp+PASSIVE_HEAL):0);
      }
      run.replay=replay;
      break;
    }
    default:
      return false;
  }
  stored.sequence++;
  return true;
}
