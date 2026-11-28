import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,applyGameAction,fresh,levelAt} from '../public/game.js';

const HOUR=3600000,start=Date.UTC(2026,10,1);
// Menor XP acumulada que atinge o nível pedido.
function xpAt(level){let low=0,high=1e9;while(low<high){const mid=Math.floor((low+high)/2);if(levelAt(mid)>=level)high=mid;else low=mid+1;}return low;}

function hardWorld(){
  const state=fresh(start,11);
  state.clock=start;state.nextAt=start;state.unlocked=5;
  // Mundo 6 com a equipe no nível mínimo da área final: há sequências de 3 derrotas.
  applyGameAction(state,{type:'world',index:5},start);
  for(const unit of state.collection)unit.xp=xpAt(57);
  return state;
}

test('a rota escolhida pelo jogador não recua após derrotas',()=>{
  const state=hardWorld();
  assert.equal(applyGameAction(state,{type:'area',area:2},start),true);
  assert.equal(state.autoRoutes,false);
  const entries=advance(state,start+4*HOUR);
  assert.ok(entries.filter(e=>!e.won).length>=3,'o cenário precisa de derrotas');
  assert.equal(state.area,2);
});

test('a progressão automática ainda recua após 3 derrotas seguidas',()=>{
  const state=hardWorld();
  state.autoRoutes=true;state.area=2;state.streak=2;
  state.pending={start,end:start+1000,boss:false,elite:false,area:2,world:4,level:50,team:[],
    enemy:{name:'Teste'},recruit:null,result:{winner:1,reason:'eliminação',seconds:1,events:[]}};
  advance(state,start+1000,null,1);
  assert.equal(state.area,1);
});
