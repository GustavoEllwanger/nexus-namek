import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,applyGameAction,fresh,xpFor} from '../public/game.js';

const HOUR=3600000,start=Date.UTC(2026,10,1);

function campaign(seed){
  const state=fresh(start,seed);
  state.clock=start;state.nextAt=start;state.unlocked=4;
  applyGameAction(state,{type:'world',index:4},start);
  state.autoRoutes=true;
  for(const unit of state.collection)unit.xp=xpFor(48);
  return state;
}

test('derrota para o chefe devolve a progressão automática aos inimigos comuns',()=>{
  const state=campaign(11);
  const entries=advance(state,start+12*HOUR);
  const bosses=entries.filter(e=>e.boss);
  assert.ok(bosses.length>0,'a meta do chefe deve ser atingida');
  assert.ok(bosses.length<entries.length/4,'o chefe não pode ocupar a exploração inteira');
  // Entre duas tentativas há pelo menos 5 vitórias comuns.
  let since=Infinity;
  for(const e of entries){
    if(e.boss){assert.ok(since>=5,'tentativas seguidas contra o chefe');since=0;}
    else if(e.won)since++;
  }
  const afterFirstBoss=entries.slice(entries.indexOf(bosses[0])+1);
  assert.ok(afterFirstBoss.some(e=>e.won&&e.gold>0),'a equipe volta a ganhar ouro');
  assert.ok(afterFirstBoss.some(e=>e.teamXp>0),'a equipe volta a ganhar XP');
});

test('desafio manual do chefe continua liberado após a derrota',()=>{
  const state=campaign(11);
  advance(state,start+12*HOUR);
  if(!(state.bossRetryIn>0))return;
  state.pending=null;state.recovery={};state.partyRecovery=0;
  assert.equal(applyGameAction(state,{type:'boss'},state.clock),true);
  assert.equal(state.pending.boss,true);
});

test('viajar zera a espera para tentar o chefe de novo',()=>{
  const state=campaign(11);
  state.bossRetryIn=3;state.unlocked=5;
  applyGameAction(state,{type:'world',index:5},start);
  assert.equal(state.bossRetryIn,undefined);
});
