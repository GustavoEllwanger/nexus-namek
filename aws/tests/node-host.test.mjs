import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import worker from '../public/_worker.js';
import {makeBattle} from '../public/game.js';
import {openDatabase} from '../server/sqlite.js';

async function freePort(){
  const server=createServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}

async function start(database){
  const port=await freePort();
  const origin='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server/index.js'],{
    env:{...process.env,ALCA_HOST:'127.0.0.1',ALCA_PORT:String(port),ALCA_DB:database,ALCA_PUBLIC_URL:origin,
      GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'test-secret'},stdio:'pipe',
  });
  const closed=once(child,'exit');
  const stop=async()=>{child.kill();await closed;};
  try{
    for(let i=0;i<80;i++){
      if(child.exitCode!==null)throw Error('O servidor Node terminou antes do teste.');
      const health=await fetch(origin+'/api/health').catch(()=>null);
      if(health){
        assert.equal(health.status,200);
        assert.equal((await health.json()).build,'nexus-namek-76');
        return {origin,stop};
      }
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    throw Error('O servidor Node não respondeu.');
  }catch(error){await stop();throw error;}
}

test('Node serve o jogo e conserva a conta ao importar e reabrir um SQLite',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'alca-node-'));
  let server;
  try{
    const initial=join(dir,'original.sqlite'),target=join(dir,'importado.sqlite');
    server=await start(initial);
    const post=(path,body,token)=>fetch(server.origin+path,{
      method:'POST',headers:{'Content-Type':'application/json',Origin:server.origin,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),
    });
    const html=await (await fetch(server.origin)).text();
    assert.match(html,/<title>Alca RNG/);
    assert.match(html,/name="nexus-build" content="nexus-namek-76"/);
    assert.match(await (await fetch(server.origin+'/sw.js')).text(),/const CACHE = 'nexus-namek-76'/);
    assert.equal((await fetch(server.origin+'/_worker.js')).status,404);
    assert.equal((await fetch(server.origin+'/art/ap-jotaro-over-heaven.png')).status,404);
    assert.equal((await fetch(server.origin+'/api/private-art/ap-jotaro-over-heaven')).status,404);
    assert.equal((await post('/api/game',{})).status,401);
    assert.equal((await post('/api/game',{overflow:'x'.repeat(110*1024)})).status,413);
    const registration=await post('/api/community/account',{name:'Teste Alca Node'});
    assert.equal(registration.status,201);
    const {token,player}=await registration.json();
    const session=await post('/api/game',{visible:true,checkpoints:true},token);
    assert.equal(session.status,200);
    assert.ok((await session.json()).state.pending);
    const oauth=await post('/api/auth/google/start',{intent:'login'});
    assert.equal(oauth.status,200);
    const redirect=new URL((await oauth.json()).url);
    assert.equal(redirect.searchParams.get('redirect_uri'),server.origin+'/api/auth/google/callback');
    assert.match(oauth.headers.get('set-cookie'),/Secure/);

    await server.stop();
    server=null;
    const database=new DatabaseSync(initial);
    const legacy=JSON.parse(database.prepare('SELECT game FROM nexus_players WHERE id=?').get(player.id).game);
    Object.assign(legacy,{world:9,unlocked:9,completed:true,autoRoutes:false,running:false,paused:true,pending:null});
    database.prepare('UPDATE nexus_players SET game=? WHERE id=?').run(JSON.stringify(legacy),player.id);
    database.exec('UPDATE nexus_schema_version SET version=4; INSERT INTO nexus_discoveries(tier) VALUES(9);');
    for(const [index,event] of ['INSERT','UPDATE OF game'].entries()){
      database.exec(`CREATE TRIGGER nexus_issue_${index} AFTER ${event} ON nexus_players
        WHEN json_extract(NEW.game,'$.issuance.revision')=(SELECT revision+1 FROM nexus_serials WHERE id=1)
        BEGIN UPDATE nexus_serials SET revision=revision+1,counts=json_patch(counts,json_extract(NEW.game,'$.issuance.counts')) WHERE id=1; END`);
    }
    const originalSerials=database.prepare('SELECT counts FROM nexus_serials WHERE id=1').get().counts;
    const quote=value=>value===null?'NULL':typeof value==='number'?String(value):"'"+value.replaceAll("'","''")+"'";
    const schema=database.prepare('SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE ? ORDER BY rowid').all('sqlite_%');
    const tables=schema.filter(r=>r.type==='table');
    const inserts=tables.flatMap(({name})=>database.prepare('SELECT * FROM "'+name+'"').all().map(row=>
      'INSERT INTO "'+name+'" VALUES ('+Object.values(row).map(quote).join(',')+');'));
    const dump=join(dir,'backup-d1.sql');
    await writeFile(dump,[...tables.map(r=>r.sql+';'),...inserts,...schema.filter(r=>r.type!=='table').map(r=>r.sql+';')].join('\n'));
    database.close();
    execFileSync(process.execPath,['server/import-d1.js',dump,target]);
    server=await start(target);
    const migrated=new DatabaseSync(target,{readOnly:true});
    try{
      assert.equal(migrated.prepare('SELECT version FROM nexus_schema_version WHERE id=1').get().version,6);
      assert.equal(migrated.prepare("SELECT count(*) AS total FROM sqlite_schema WHERE name IN ('nexus_issue_0','nexus_issue_1')").get().total,0);
      assert.equal(migrated.prepare('SELECT counts FROM nexus_serials WHERE id=1').get().counts,originalSerials);
    }finally{migrated.close();}
    assert.deepEqual(await (await fetch(server.origin+'/api/discoveries')).json(),{singular:true});
    const resumed=await post('/api/game',{visible:true,checkpoints:true},token);
    assert.equal(resumed.status,200);
    const resumedData=await resumed.json();
    assert.equal(resumedData.player.id,player.id);
    assert.deepEqual(resumedData.state.collection,legacy.collection);
    assert.equal(resumedData.state.gold,legacy.gold);
    assert.equal(resumedData.state.world,9);
    assert.equal(resumedData.state.unlocked,10);
    const travel=await post('/api/game',{visible:true,checkpoints:true,action:{type:'world',index:10}},token);
    assert.equal(travel.status,200);
    assert.equal((await travel.json()).state.world,10);
  }finally{if(server)await server.stop();await rm(dir,{recursive:true,force:true});}
});

test('somente uma observação recente abre uma nova janela AFK',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  const post=(path,body,token)=>worker.fetch(new Request('https://alca.test'+path,{
    method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),
  }),{NEXUS_DB:db});
  const registration=await post('/api/community/account',{name:'Teste de presença'});
  assert.equal(registration.status,201);
  const {token,player}=await registration.json();
  const state=JSON.parse(db.prepare('SELECT game FROM nexus_players WHERE id=?').bind(player.id).first().game);
  const start=Date.now()-60000;
  state.awayWindow={start,encounters:0,wins:0,gold:0,teamXp:0,reserveXp:0,recruitUids:[]};
  db.prepare('UPDATE nexus_players SET game=? WHERE id=?').bind(JSON.stringify(state),player.id).run();

  const sync=async observationAge=>{
    const res=await post('/api/game',{visible:true,checkpoints:true,observationAge},token);
    assert.equal(res.status,200);
    return (await res.json()).state.awayWindow.start;
  };
  assert.equal(await sync(40000),start);
  assert.ok(await sync(0)>start);
});

test('recuperação recusa cliente antigo sem gravar e atualiza o ranking só no final',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  const origin='https://alca.test';
  const post=(path,body,token,recoveryBatch)=>worker.fetch(new Request(origin+path,{
    method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(body),
  }),{NEXUS_DB:db,RECOVERY_BATCH:recoveryBatch});
  const registration=await post('/api/community/account',{name:'Teste de recuperação'});
  assert.equal(registration.status,201);
  const {token,player}=await registration.json();
  const row=()=>db.prepare('SELECT game,revision,play_ms,last_seen,rare_units FROM nexus_players WHERE id=?').bind(player.id).first();
  const state=JSON.parse(row().game);
  state.clock=Date.now()-2*3600000;
  state.pending=makeBattle(state,state.clock);
  state.pending.recruit={id:'dio-over-heaven',shiny:false,trait:null,oddsBasis:'recruitable',odds:100000};
  state.pending.result={winner:0,reason:'eliminação',events:[]};
  db.prepare('UPDATE nexus_players SET game=?,last_seen=? WHERE id=?').bind(JSON.stringify(state),Date.now()-10000,player.id).run();

  const before=row();
  const serials=()=>db.prepare('SELECT counts FROM nexus_serials WHERE id=1').first().counts;
  const originalCounts=serials();
  const outdated=await post('/api/game',{visible:true},token);
  assert.equal(outdated.status,409);
  assert.equal((await outdated.json()).code,'CLIENT_UPDATE_REQUIRED');
  assert.deepEqual(row(),before);
  assert.equal(serials(),originalCounts);

  const sync=()=>post('/api/game',{visible:true,checkpoints:true},token);
  let response=await sync();
  assert.equal(response.status,200);
  let progress=await response.json();
  assert.equal(progress.catchingUp,true);
  assert.equal(row().last_seen,before.last_seen);
  assert.equal(row().rare_units,before.rare_units);
  assert.equal(row().play_ms,0);
  assert.ok(progress.processed<=19);
  response=await post('/api/game',{visible:true,checkpoints:true},token,'40');
  assert.equal(response.status,200);
  progress=await response.json();
  assert.equal(progress.catchingUp,true);
  assert.ok(progress.processed>=40&&progress.processed<=41);
  response=await post('/api/game',{visible:true,checkpoints:true,conservativeRecovery:true},token,'300');
  assert.equal(response.status,200);
  progress=await response.json();
  assert.equal(progress.catchingUp,true);
  assert.ok(progress.processed<=7);
  for(let batch=0;progress.catchingUp&&batch<200;batch++){
    response=await sync();
    assert.equal(response.status,200);
    progress=await response.json();
  }

  assert.ok(progress.state);
  assert.equal(row().play_ms,0);
  assert.ok(row().last_seen>before.last_seen);
  assert.ok(!JSON.parse(row().rare_units).some(unit=>unit.id==="dio-over-heaven"));
});
