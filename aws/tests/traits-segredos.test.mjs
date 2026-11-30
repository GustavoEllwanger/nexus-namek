import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import worker,{authorizePrivateArt} from '../public/_worker.js';
import {applyGameAction,fresh,protectedRerollTraits} from '../public/game.js';
import {openDatabase} from '../server/sqlite.js';

test('reroll só exige a confirmação das traits protegidas que podem ser perdidas',()=>{
  const state=fresh(0,7),u=state.collection[0];
  state.traitItems=4;state.items={traitLock:1};
  u.traitSlots=[['Full Counter','Zenkai'],[]];
  assert.equal(applyGameAction(state,{type:'setRerollProtection',traits:['Full Counter']},0),true);
  assert.deepEqual(protectedRerollTraits(state,u,0),['Full Counter']);
  const roll={type:'reroll',uid:u.uid,slot:0,roll:0};
  assert.equal(applyGameAction(state,roll,0),false);
  assert.equal(state.traitItems,4);
  assert.equal(applyGameAction(state,{...roll,confirmedTraits:['Full Counter']},0),true);
  assert.equal(state.traitItems,3);
  u.traitSlots[0]=['Full Counter','Zenkai'];
  assert.equal(applyGameAction(state,{...roll,roll:1,lockTrait:'Full Counter'},0),true);
  assert.equal(state.items.traitLock,0);
  assert(u.traitSlots[0].includes('Full Counter'));
  assert.equal(applyGameAction(state,{...roll,roll:2,slot:1},0),true);
});

test('catálogo autoritativo e imagens privadas exigem captura e isolam as variantes',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  const env={NEXUS_DB:db};
  const id='dio-over-heaven',sprite='ap-'+id;
  for(const file of ['game.js','mundo-15-kits.js','build71-kits.js','sw.js']){
    const source=await readFile(new URL('../public/'+file,import.meta.url),'utf8');
    assert(!source.includes(id),file);
    assert(!source.includes('prime_zeno'),file);
  }
  const req=(path,token,body)=>worker.fetch(new Request('https://alca.test'+path,{
    method:body===undefined?'GET':'POST',
    headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},
    body:body===undefined?undefined:JSON.stringify(body),
  }),env).then(r=>r.json());
  const account=await req('/api/community/account',null,{name:'Dono Singular'});
  const peer=await req('/api/community/account',null,{name:'Outro Jogador'});
  const request=token=>new Request('https://alca.test/api/private-art/'+sprite,{headers:{Authorization:'Bearer '+token}});
  assert.equal(await authorizePrivateArt(db,request(account.token),sprite),false);
  const now=Date.now(),save=fresh(now,12);
  save.collection.push({id,uid:'owned',xp:0,serial:1,shiny:false});
  const store=db.prepare('UPDATE nexus_players SET game=? WHERE id=?');
  store.bind(JSON.stringify(save),account.player.id).run();
  const captured=await req('/api/game',account.token,{checkpoints:true});
  const catalog=captured.catalog.find(x=>x.card.id===id);
  assert.equal(catalog.sprite,sprite);
  assert.equal(catalog.shiny,null);
  assert.equal(await authorizePrivateArt(db,request(account.token),sprite),true);
  assert.equal(await authorizePrivateArt(db,request(account.token),sprite+'-shiny'),false);
  assert.equal(await authorizePrivateArt(db,request(peer.token),sprite),false);
  const outsider=await req('/api/game',peer.token,{checkpoints:true});
  assert(!JSON.stringify(outsider).includes(id));
  const probe=await req('/api/community/profile/'+account.player.id,peer.token);
  assert(!JSON.stringify(probe).includes(id));
});
