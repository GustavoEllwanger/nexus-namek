import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createDuel,stepDuel} from '../public/duel.js';
import * as legacy from '../public/duel-v7.js';
import {advance,CHARACTERS,fighter,fresh,makeBattle,MAX_LEVEL,spriteFor,WORLDS} from '../public/game.js';
import {TOKYO_KITS,singulars} from '../public/mundo-15-kits.js';

const kits={...TOKYO_KITS,...singulars};
const roster=Object.values(CHARACTERS).filter(card=>Object.hasOwn(kits,card.kind));
const dummy={name:'Alvo de teste',kind:'dummy',hp:50000,attack:0,magic:0,defense:0,resistance:0,speed:1,color:'Laranja'};

test('os nove personagens entram na Arena e executam especiais em campo e no banco',()=>{
  assert.equal(roster.length,9);
  for(const card of roster){
    const kit=kits[card.kind];
    for(const shiny of [true,false]){
      const sprite=spriteFor({id:card.id,shiny});
      assert.equal(readFileSync(new URL('../public/art/'+sprite+'.png',import.meta.url)).subarray(1,4).toString(),'PNG');
    }
    for(const bench of [false,true]){
      const unit=fighter({uid:card.id,id:card.id,xp:0,shiny:false});
      const m=createDuel(bench?[dummy,unit]:[unit],[dummy],8,42);
      m.contact=Infinity;
      for(const [i,side] of m.sides.entries()){
        Object.assign(side,{x:i?52:34,y:25,vx:0,vy:0});
        for(const f of side.team){f.ready=Infinity;f.nextBasic=Infinity;}
      }
      m.sides[0].team[+bench].ready=0;
      for(let i=0;i<235;i++)stepDuel(m);
      assert.equal(m.skills[0]?.name,bench?kit.bench:kit.main,card.kind);
      if(card.kind==='tg_eto'&&bench)assert.ok(m.sides[0].team[0].shield>0);
      else {
        assert.ok(m.combat.log.some(e=>e.type==='dano'&&e.actor==='0:'+Number(bench)&&e.target==='1:0'&&e.hp>0),card.kind);
      }
    }
  }
});

test('save concluído no Mundo 14 libera o 20º Distrito e o chefe usa o kit da Eto',()=>{
  const s=fresh(0,52);
  Object.assign(s,{world:13,unlocked:13,completed:true,running:false});
  advance(s,1);
  assert.equal(s.unlocked,14);
  s.world=14;
  s.area=2;
  assert.equal(MAX_LEVEL,150);
  assert.equal(WORLDS[14].boss.kind,'tg_eto');
  const boss=makeBattle(s,2,true);
  assert.equal(boss.enemy.sprite,'enemy-15-5');
  assert.ok(boss.result.events.some(e=>e.type==='especial'&&e.name===WORLDS[14].boss.skill));
});

test('a física nova conserva o resultado e o log da versão 7 com o elenco anterior',()=>{
  const left=[fighter({uid:'dio',id:'dio-over-heaven',xp:0})],right=[{...dummy,hp:2000}];
  const before=legacy.createDuel(left,right,15,887);
  const current=createDuel(left,right,15,887);
  legacy.finishDuel(before);
  for(let i=0;i<1000&&!current.result;i++)stepDuel(current);
  assert.equal(current.result,before.result);
  assert.deepEqual(current.combat.log,before.combat.log);
});

test('a Arena autoritativa e o replay do navegador resolvem o novo elenco da mesma forma',async()=>{
  const source=readFileSync(new URL('../public/_worker.js',import.meta.url),'utf8');
  const server=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {duelEngine,game};').toString('base64'));
  assert.deepEqual(server.game.WORLDS,WORLDS);
  assert.equal(server.game.CHARACTERS['aizen-transcendente'].tier,9);
  for(const card of roster){
    const party=[fighter({uid:card.id,id:card.id,xp:0,shiny:true})];
    const enemy=[{...dummy,hp:3200}];
    const seed=928;
    const live=server.duelEngine.createDuel(party,enemy,14,seed);
    const replay=createDuel(party,enemy,14,seed);
    server.duelEngine.finishDuel(live);
    for(let i=0;i<1000&&!replay.result;i++)stepDuel(replay);
    assert.equal(replay.result,live.result,card.kind);
    assert.deepEqual(replay.combat.log,live.combat.log,card.kind);
  }
});
