import assert from 'node:assert/strict';
import test from 'node:test';
import {CHARACTERS,SALE_PRICES,TRAITS,applyGameAction,fresh,raritySaleValue,raritySellCandidates} from '../public/game.js';

const now=Date.UTC(2026,10,1);
const ofTier=tier=>Object.values(CHARACTERS).filter(c=>c.tier===tier).map(c=>c.id);
const traitOfTier=tier=>TRAITS.find(t=>t.tier===tier).name;

function collection(){
  const state=fresh(now,9);
  // Personagens fora do time inicial: c1 só com cópias simples, c3 com as cópias protegidas.
  const [c1,c2,c3]=ofTier(1).filter(id=>!state.collection.some(u=>u.id===id)),[u1]=ofTier(2),[m1]=ofTier(5);
  let index=0;
  const add=(id,extra={})=>{const unit={uid:`catch-${++index}`,id,xp:100*index,serial:index,shiny:false,trait:null,odds:null,...extra};state.collection.push(unit);return unit;};
  const units={
    c1a:add(c1),c1b:add(c1),c1c:add(c1),c2a:add(c2),
    shiny:add(c3,{shiny:true}),locked:add(c3,{locked:true}),awakened:add(c3,{stars:1}),
    weakTrait:add(c3,{trait:traitOfTier(1)}),rareTrait:add(c3,{trait:traitOfTier(3)}),
    u1a:add(u1),u1b:add(u1),m1a:add(m1),m1b:add(m1),
  };
  state.index=index;
  state.presets={arena:{team:[units.c2a.uid],slots:[units.c2a.uid,null,null,null],leader:units.c2a.uid,positions:{}}};
  return {state,units};
}

test('a venda por raridade respeita todas as proteções',()=>{
  const {state,units}=collection();
  const sold=new Set(raritySellCandidates(state,{tiers:[1]}).map(u=>u.uid));
  for(const key of ['shiny','locked','awakened','weakTrait','rareTrait','c2a'])assert.ok(!sold.has(units[key].uid),key);
  for(const uid of state.team)assert.ok(!sold.has(uid),'titular');
  // A melhor cópia de cada personagem fica (a de mais XP entre cópias iguais).
  assert.ok(!sold.has(units.c1c.uid));
  assert.ok(sold.has(units.c1a.uid)&&sold.has(units.c1b.uid));
  // Só a raridade escolhida.
  assert.ok(!sold.has(units.u1a.uid)&&!sold.has(units.m1a.uid));
});

test('as proteções opcionais podem ser desligadas',()=>{
  const {state,units}=collection();
  const sold=new Set(raritySellCandidates(state,{tiers:[1],keepBest:false,keepShiny:false,minTraitTier:3}).map(u=>u.uid));
  for(const key of ['c1c','shiny','weakTrait'])assert.ok(sold.has(units[key].uid),key);
  for(const key of ['locked','awakened','rareTrait','c2a'])assert.ok(!sold.has(units[key].uid),key);
});

test('a ação vende exatamente o que foi mostrado e paga ouro e Essência',()=>{
  const {state,units}=collection();
  const rules={tiers:[2,5],keepBest:true,keepShiny:true,minTraitTier:1};
  const preview=raritySellCandidates(state,rules,state.index);
  const {gold,essence}=raritySaleValue(preview);
  assert.equal(gold,SALE_PRICES[1]+SALE_PRICES[4]);
  assert.equal(essence,1);
  const before={gold:state.gold,essence:state.items?.essence??0,size:state.collection.length};
  assert.equal(applyGameAction(state,{type:'sellRarity',...rules,upTo:state.index,expectedCount:preview.length,expectedGold:gold+1},now),false,'ouro diferente');
  assert.equal(applyGameAction(state,{type:'sellRarity',...rules,upTo:state.index,expectedCount:preview.length,expectedGold:gold},now),true);
  assert.equal(state.gold,before.gold+gold);
  assert.equal(state.items.essence,before.essence+essence);
  assert.equal(state.collection.length,before.size-2);
  assert.ok(state.collection.some(u=>u.uid===units.u1b.uid)&&state.collection.some(u=>u.uid===units.m1b.uid));
});

test('recrutas que chegam depois da prévia não entram na venda',()=>{
  const {state}=collection();
  const rules={tiers:[1]};
  const upTo=state.index;
  const preview=raritySellCandidates(state,rules,upTo);
  const {gold}=raritySaleValue(preview);
  // Uma luta termina no meio do caminho e traz outro Comum repetido.
  state.collection.push({uid:`catch-${++state.index}`,id:ofTier(1)[0],xp:0,serial:99,shiny:false,trait:null,odds:null});
  assert.equal(applyGameAction(state,{type:'sellRarity',...rules,upTo,expectedCount:preview.length,expectedGold:gold},now),true);
  assert.ok(state.collection.some(u=>u.uid===`catch-${state.index}`),'o recruta novo continua na coleção');
});
