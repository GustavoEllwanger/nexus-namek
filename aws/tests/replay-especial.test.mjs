import assert from 'node:assert/strict';
import test from 'node:test';
import {fresh,makeBattle} from '../public/game.js';

test('o replay nunca mostra um especial usado por quem já caiu',()=>{
  const start=Date.UTC(2026,10,1);
  let checked=0;
  for(let seed=1;seed<=20;seed++){
    const state=fresh(start,seed);
    state.unlocked=4;state.world=4;state.area=1;
    for(let i=0;i<60;i++){
      state.recovery={};state.partyRecovery=0;
      const {events}=makeBattle(state,start).result;
      const fallen=new Set();let previous=0;
      for(const event of events){
        assert.ok(event.time>=previous,'eventos fora de ordem');
        previous=event.time;
        if(event.type==='cai')fallen.add(event.actor);
        if(event.type==='especial'){checked++;assert.ok(!fallen.has(event.actor),'especial depois da queda');}
      }
    }
  }
  assert.ok(checked>0);
});
