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

test('webhook aceita raridades altas e odds estritamente superiores a 3 milhões',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  let time=0;
  const messages=[];
  const rareAlerts=createRareAlerts(db,config,{now:()=>time,send:async(_,options)=>{
    messages.push(JSON.parse(options.body));
    return new Response('{}');
  }});
  const post=(path,body,token)=>worker.fetch(new Request('http://localhost'+path,{
    method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(body),
  }),{NEXUS_DB:db,rareAlerts});
  const {token,player}=await (await post('/api/community/account',{name:'Teste de gatilhos'})).json();
  const cases=[
    {id:'yujiro',odds:3_000_000,expected:null},
    {id:'yujiro',odds:3_000_001,expected:/Secreta · 1 em 3\.000\.001/},
    {id:'gojo',odds:1_000,expected:/Transcendente/},
    {id:'prime_tenchi',odds:1_000,expected:/figura branca[^\n]*\n“Pode descansar\. Eu estou aqui\.”$/},
    {id:'prime_truth',odds:1_000,expected:/um sorriso[^\n]*\n“Você já sabe o que precisa deixar para trás\.”$/},
    {id:'prime_zeno',odds:1_000,expected:/uma estrela[^\n]*\n“Pronto! Podemos brincar agora\?”$/},
  ];
  for(const [i,{id,odds,expected}] of cases.entries()){
    const now=Date.now(),state=fresh(now-500,7);
    state.index=100+i;
    state.pending=makeBattle(state,now-200);
    state.pending.end=now-1;
    state.pending.recruit={id,shiny:true,trait:null,oddsBasis:'recruitable',odds};
    state.pending.result={winner:0,reason:'eliminação',events:[]};
    db.prepare('UPDATE nexus_players SET game=? WHERE id=?').bind(JSON.stringify(state),player.id).run();
    const previous=messages.length;
    assert.equal((await post('/api/game',{},token)).status,200);
    time+=3000;
    await rareAlerts.flush();
    assert.equal(messages.length,previous+Number(Boolean(expected)));
    if(expected){
      const {content,allowed_mentions}=messages.at(-1);
      assert.match(content,expected);
      assert.deepEqual(allowed_mentions,{parse:[],roles:[role],users:[]});
      if(id.startsWith('prime_'))assert.doesNotMatch(content,/Teste de gatilhos|Captura rara|Prime|Tenchi|Zeno|A Verdade|Shiny|1 em/);
    }
  }
});

test('um aviso misterioso chega inteiro mesmo em um lote grande de recuperação AFK',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  let time=0;
  const messages=[];
  const alerts=createRareAlerts(db,config,{now:()=>time,send:async(_,options)=>{
    messages.push(JSON.parse(options.body).content);
    return new Response('{}');
  }});
  const captures=Array.from({length:10},(_,i)=>({uid:'u'+i,tier:8,name:'Kurumi',rarity:'Transcendente'}));
  captures.push({uid:'u10',tier:10,kind:'prime_truth'});
  alerts.enqueue({player:'p',playerName:'Teste',captures,partial:true});
  await alerts.flush();
  assert.deepEqual(messages,[]);
  alerts.enqueue({player:'p',playerName:'Teste',captures:[],partial:false});
  await alerts.flush();
  time=3000;
  await alerts.flush();
  assert.equal(messages.length,2);
  assert.match(messages[0],/\+2 captura\(s\)$/);
  assert.match(messages[1],/\n“Você já sabe o que precisa deixar para trás\.”$/);
  assert.doesNotMatch(messages[1],/Kurumi|Teste/);
});

test('webhook mantém o tópico ao confirmar a entrega e valida seu ID',()=>{
  const settings={
    ALCA_DISCORD_RARE_ROLE_ID:role,
    ALCA_DISCORD_RARE_WEBHOOK:'https://discord.com/api/webhooks/123456789012345678/fake?thread_id=987654321098765432&wait=false',
  };
  assert.equal(readRareAlertConfig(settings).url.search,'?wait=true&thread_id=987654321098765432');
  settings.ALCA_DISCORD_RARE_WEBHOOK=settings.ALCA_DISCORD_RARE_WEBHOOK.replace(/thread_id=\d+/,'thread_id=bad');
  assert.equal(readRareAlertConfig(settings),null);
});

test('timeout HTTP preserva os avisos e retenta; credencial revogada pausa a fila',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  let time=0,attempts=0;
  const logs=[];
  const alerts=createRareAlerts(db,config,{
    now:()=>time,log:message=>logs.push(message),
    send:async()=>{
      attempts++;
      return attempts===1?new Response('{}',{status:408}):new Response('{"code":10015}',{status:404});
    },
  });
  alerts.enqueue({player:'p',playerName:'Teste',captures:[{uid:'u',tier:8,name:'Kurumi'}],partial:false});
  await alerts.flush();
  time=29999;
  await alerts.flush();
  assert.equal(attempts,1);
  time=30000;
  await alerts.flush();
  assert.equal(attempts,2);
  time+=60000;
  await alerts.flush();
  assert.equal(attempts,2);
  assert.match(logs[0],/HTTP 408.*nova tentativa/);
  assert.match(logs[1],/HTTP 404 \(Discord 10015\).*fila pausada/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM alca_rare_alerts').first().n,1);
});
