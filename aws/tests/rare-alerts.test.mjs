import assert from 'node:assert/strict';
import test from 'node:test';
import {openDatabase} from '../server/sqlite.js';
import {createRareAlerts,readRareAlertConfig} from '../server/rare-alerts.js';
import worker from '../public/_worker.js';
import {fresh,makeBattle} from '../public/game.js';

const role='123456789012345678';
const config=readRareAlertConfig({
  ALCA_DISCORD_RARE_ROLE_ID:role,
  ALCA_DISCORD_RARE_WEBHOOK:'https://discord.com/api/webhooks/123456789012345678/fake'
});

test('capturas raras só saem depois do save e a primeira Singular preserva o mistério',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  const messages=[];
  const rareAlerts=createRareAlerts(db,config,{
    now:()=>Date.now(),
    send:async(url,options)=>{messages.push(JSON.parse(options.body));return new Response('{}');}
  });
  const post=(path,body,token)=>worker.fetch(new Request('http://localhost'+path,{
    method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)
  }),{NEXUS_DB:db,rareAlerts});
  const {token,player}=await (await post('/api/community/account',{name:'Jogador _Raro_'})).json();
  const now=Date.now();
  const state=fresh(now-500,7);
  state.pending=makeBattle(state,now-200);
  state.pending.end=now-1;
  state.pending.recruit={id:'jotaro-over-heaven',shiny:true,trait:null,oddsBasis:'recruitable',odds:100000};
  state.pending.result={winner:0,reason:'eliminação',events:[]};
  db.prepare('UPDATE nexus_players SET game=? WHERE id=?').bind(JSON.stringify(state),player.id).run();
  await rareAlerts.flush();
  assert.equal(messages.length,0);
  assert.equal((await post('/api/game',{},token)).status,200);
  assert.equal((await post('/api/game',{},token)).status,200);
  await rareAlerts.flush();
  assert.equal(messages.length,1);
  assert.deepEqual(messages[0].allowed_mentions,{parse:[],roles:[role],users:[]});
  assert.match(messages[0].content,/raridade \?\?\?/);
  assert.doesNotMatch(messages[0].content,/Jotaro|Shiny/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM alca_rare_alerts').first().n,0);
});

test('lotes AFK são agrupados e o webhook respeita o Retry-After',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  let time=0;
  const attempts=[];
  const alerts=createRareAlerts(db,config,{now:()=>time,send:async(url,options)=>{
    attempts.push(JSON.parse(options.body));
    return attempts.length===1?new Response('{}',{status:429,headers:{'Retry-After':'9'}}):new Response('{}');
  }});
  const save=(uid,partial)=>alerts.enqueue({player:'p',playerName:'Teste',captures:uid?[{uid,tier:8,name:'Kurumi',shiny:false}]:[],partial});
  save('1',true);save('1',true);save('2',true);
  await alerts.flush();
  assert.equal(attempts.length,0);
  save(null,false);
  await alerts.flush();
  time=8999;
  await alerts.flush();
  assert.equal(attempts.length,1);
  time=9000;
  await alerts.flush();
  assert.equal(attempts.length,2);
  assert.equal(attempts[1].content.match(/Transcendente/g).length,2);
  assert.equal(db.prepare('SELECT count(*) AS n FROM alca_rare_alerts').first().n,0);
});
