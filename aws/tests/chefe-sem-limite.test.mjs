import assert from 'node:assert/strict';
import test from 'node:test';
import {Combate} from '../public/engine.js';
import {CHARACTERS,WORLDS,applyGameAction,battleRewards,fighter,fresh,levelAt,makeBattle,raidToday,towerEnemies,weeklyTowerEnemies} from '../public/game.js';
import {createDuel,finishDuel} from '../public/duel.js';
import {expeditionOutcome} from '../public/expedition-rules.js';
import {expeditionEnemies} from '../server/expedition.js';
import {bossHealing,capBossShield,pveMitigation,pveStunned} from '../public/boss-balance.js';

const start=Date.UTC(2026,10,1);
function xpAt(level){let low=0,high=1e12;while(low<high){const mid=Math.floor((low+high)/2);if(levelAt(mid)>=level)high=mid;else low=mid+1;}return low;}
function campaign(world,ids){
  const state=fresh(start,5);
  state.unlocked=world;state.world=world;state.area=2;
  state.collection=ids.map((id,i)=>({uid:'u'+i,id,xp:xpAt(Math.min(140,10*(world+1))),serial:1,shiny:false,trait:null,odds:null}));
  state.team=state.collection.map(unit=>unit.uid);state.leader='u0';
  state.positions=Object.fromEntries(state.team.map((uid,i)=>[uid,[[72,47],[56,72],[39,28],[22,59]][i]]));
  state.dex={normal:[],shiny:[],traits:[]};
  return state;
}

test('a luta contra o chefe do mundo só termina com um lado derrotado',()=>{
  let seed=7;
  const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  for(let n=0;n<600;n++){
    const world=Math.floor(random()*WORLDS.length),tier=3+Math.floor(random()*6);
    const pool=Object.values(CHARACTERS).filter(c=>c.tier===tier).map(c=>c.id);
    const ids=[];
    while(ids.length<4){const id=pool[Math.floor(random()*pool.length)];if(!ids.includes(id))ids.push(id);}
    const {result}=makeBattle(campaign(world,ids),start,true);
    assert.equal(result.reason,'eliminação');
  }
});

test('lutas comuns e o motor continuam com o limite de 60 s',()=>{
  const unit={hp:1e12,attack:1,magic:1,defense:1e6,resistance:1e6};
  const result=new Combate([[unit],[{...unit}]],{mode:'equipe'}).run();
  assert.equal(result.reason,'limite');
  assert.equal(result.seconds,60);
  assert.throws(()=>new Combate([[unit],[unit]],{mode:'equipe',limit:600100}),RangeError);
});


test('no teto de 10 minutos só o chefe do mundo pode ser vencido por pontos',()=>{
  const battle={level:100,boss:true,result:{winner:0,reason:'limite',seconds:600}};
  assert.equal(battleRewards(battle).won,true);
  assert.equal(battleRewards({...battle,towerFloor:1}).won,false);
  assert.equal(battleRewards({...battle,result:{...battle.result,seconds:60}}).won,false);
  assert.equal(battleRewards({...battle,result:{...battle.result,winner:null}}).won,false);
});

test('proteções renováveis dos chefes têm limite na campanha, Raid, torres e Expedição',()=>{
  const ids=['gojo','kaido','sukuna-forma-original'];
  for(const [world] of WORLDS.entries()){
    const battle=makeBattle(campaign(world,ids),start,true);
    assert.equal(battle.enemy.bossShieldHp,battle.enemy.hp);
    assert.equal(battle.enemy.pveTuning,'boss');
  }
  const raid=campaign(0,ids);
  assert.equal(applyGameAction(raid,{type:'raid',sequence:0,day:raidToday(start).day},start),true);
  assert.ok(raid.ballRun.right[0].bossShieldHp<raid.ballRun.right[0].hp);
  const bosses=[...raid.ballRun.right];
  for(let floor=1;floor<=60;floor++)bosses.push(...towerEnemies(floor),...weeklyTowerEnemies(floor));
  for(let floor=1;floor<=50;floor++){
    const {right}=expeditionEnemies(floor,'padrao',150,{CHARACTERS,WORLDS,fighter,xpTo:xpAt});
    bosses.push(...right.filter(f=>f.id.startsWith('expedition-boss-')||f.kind==='tg_eto'));
  }
  for(const boss of bosses){
    assert.ok(boss.bossShieldHp>0,boss.name);
    assert.ok(boss.pveTuning,boss.name);
    const unit={...boss,shield:boss.hp,divineShield:{amount:boss.hp},fateWard:{capacity:boss.hp},
      ovWard:{capacity:boss.hp},avWard:{capacity:boss.hp}};
    capBossShield(unit,15000);
    assert.ok(unit.shield<=boss.bossShieldHp*.15,boss.name);
    assert.ok(bossHealing(unit,boss.hp,15000)<boss.hp,boss.name);
    capBossShield(unit,60000);
    assert.equal(unit.shield,0,boss.name);
    assert.equal(unit.fateWard,undefined,boss.name);
    assert.equal(bossHealing(unit,boss.hp,60000),0,boss.name);
  }
});

test('o encontro 38 contra a Eto termina em vitória para a formação de referência',()=>{
  const ids=['gojo','kaido','sukuna-forma-original'];
  const party=ids.map((id,i)=>fighter({id,uid:'slot-'+i,xp:xpAt(150)},[55,50],null,true));
  const {right}=expeditionEnemies(38,'padrao',150,{CHARACTERS,WORLDS,fighter,xpTo:xpAt});
  assert.ok(right.some(f=>f.kind==='tg_eto'));
  const current=finishDuel(createDuel(party,right,90,379));
  assert.equal(expeditionOutcome(current),'Vitória');
  assert.ok(current.t<90);
});

test('a defesa de PvE perde crescimento excessivo e stuns repetidos dão janela de ação',()=>{
  const ordinary={side:0,stunUntil:9000};
  assert.equal(pveMitigation(ordinary,100),100);
  assert.equal(pveMitigation({pveTuning:'boss'},100),55.8);
  assert.equal(pveMitigation({pveTuning:'boss'},24),24);
  assert.equal(bossHealing({pveTuning:'expedition'},100,0),65);
  assert.equal(pveStunned(ordinary,500,false),true);
  assert.equal(pveStunned(ordinary,500,true),true);
  assert.equal(ordinary.stunUntil,1400);
  ordinary.stunUntil=9500;
  assert.equal(pveStunned(ordinary,1400,true),false);
  ordinary.stunUntil=9600;
  assert.equal(pveStunned(ordinary,2000,true),false);
  ordinary.stunUntil=9700;
  assert.equal(pveStunned(ordinary,2800,true),true);
  assert.equal(ordinary.stunUntil,3700);
});
