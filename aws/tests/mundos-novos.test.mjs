import assert from 'node:assert/strict';
import test from 'node:test';
import {Combate} from '../public/engine.js';
import {CHARACTERS,WORLDS,fresh,levelAt,makeBattle} from '../public/game.js';

const start=Date.UTC(2026,10,1);
const SUSTAIN_KINDS=new Set(['heal','bulma','ward']);

function xpAt(level){
  let low=0,high=1e12;
  while(low<high){const mid=Math.floor((low+high)/2);if(levelAt(mid)>=level)high=mid;else low=mid+1;}
  return low;
}
function campaign(worldIndex,tier,pickIndex=0){
  const all=Object.values(CHARACTERS).filter(c=>c.tier===tier&&c.role!=='Suporte'&&c.universe!=='Tokyo Ghoul').map(c=>c.id);
  const pick=[all.slice(0,4),all.slice(4,8),all.slice(-4)][pickIndex];
  const state=fresh(start,31);
  state.unlocked=worldIndex;state.world=worldIndex;state.area=2;state.upgrades.sorte=4;
  state.collection=pick.map((id,i)=>({uid:'u'+i,id,xp:xpAt(Math.min(140,10*(worldIndex+1))),serial:1,shiny:false,trait:null,odds:null}));
  state.team=state.collection.map(unit=>unit.uid);state.leader='u0';
  state.positions=Object.fromEntries(state.team.map((uid,i)=>[uid,[[72,47],[56,72],[39,28],[22,59]][i]]));
  state.dex={normal:[],shiny:[],traits:[]};
  return state;
}
const won=battle=>battle.result.winner===0&&battle.result.reason==='eliminação';

test('a cura e o escudo de um inimigo com sustain<1 são reduzidos e o replay mostra o PV final',()=>{
  const hero={name:'Herói',hp:5000,attack:10,magic:10,defense:10,resistance:10,interval:100000,x:40,y:50};
  const run=sustain=>{
    const healer={name:'Curandeira',hp:5000,attack:10,magic:1000,defense:10,resistance:10,kind:'heal',interval:100000,x:60,y:50,...(sustain<1?{sustain}:{})};
    const combat=new Combate([[hero],[healer]],{mode:'equipe'});
    const unit=combat.teams[1][0];
    unit.hp=1000;
    combat.use(unit,combat.teams[0][0],'heal');
    return {hp:unit.hp,event:combat.log.find(e=>e.type==='cura')};
  };
  const full=run(1),half=run(.5);
  assert.equal(full.hp,1000+1300);
  assert.equal(half.hp,1000+650);
  assert.equal(half.event.remaining,half.hp);
});

test('até o nível 100 os recrutas inimigos não recebem redução',()=>{
  for(const [worldIndex,expected] of [[9,false],[10,true],[13,true]]){
    const state=campaign(worldIndex,6);
    let found=false;
    for(let i=0;i<400&&!found;i++){
      const battle=makeBattle(state,start);
      if(!battle.recruit)continue;
      found=true;
      assert.equal('sustain' in battle.enemy,expected,`mundo ${worldIndex+1}`);
      if(expected)assert.ok(battle.enemy.sustain>0&&battle.enemy.sustain<1);
    }
    assert.ok(found);
  }
});

test('no mundo 14 recrutas de cura e escudo voltam a ser vencíveis por um time Divino',()=>{
  const state=campaign(13,6);
  let wins=0,total=0;
  for(let i=0;i<900;i++){
    state.recovery={};state.partyRecovery=0;
    const battle=makeBattle(state,start);
    if(!battle.recruit||!SUSTAIN_KINDS.has(CHARACTERS[battle.recruit.id].kind))continue;
    total++;wins+=won(battle);
  }
  assert.ok(total>=30,`só ${total} recrutas de cura ou escudo`);
  assert.ok(wins/total>=.8,`vitória ${Math.round(100*wins/total)}%`);
});

test('uma formação Secreta normal no nível cap pode derrotar os 15 chefes',()=>{
  let hp=0;
  for(const [worldIndex,world] of WORLDS.entries()){
    const state=campaign(worldIndex,7);
    const ids=['yujiro','tokyo-arima','albedo','shalltear'];
    state.collection.forEach((u,i)=>{
      u.id=ids[i];
      u.xp=xpAt(10*(worldIndex+1));
      assert.equal(CHARACTERS[u.id].tier,7);
    });
    const battle=makeBattle(state,start,true);
    assert.ok(battle.enemy.hp>hp,world.name+' PV progressivos');
    assert.ok(won(battle),world.boss.name);
    hp=battle.enemy.hp;
  }
});
