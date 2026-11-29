import assert from 'node:assert/strict';
import test from 'node:test';
import {Combate} from '../public/engine.js';
import {CHARACTERS,WORLDS,battleRewards,fresh,levelAt,makeBattle} from '../public/game.js';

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
  let seed=7,longest=0;
  const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  for(let n=0;n<600;n++){
    const world=Math.floor(random()*WORLDS.length),tier=3+Math.floor(random()*6);
    const pool=Object.values(CHARACTERS).filter(c=>c.tier===tier).map(c=>c.id);
    const ids=[];
    while(ids.length<4){const id=pool[Math.floor(random()*pool.length)];if(!ids.includes(id))ids.push(id);}
    const {result}=makeBattle(campaign(world,ids),start,true);
    assert.equal(result.reason,'eliminação');
    longest=Math.max(longest,result.seconds);
  }
  assert.ok(longest>60,'a amostra precisa ter lutas que antes acabavam por tempo');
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
