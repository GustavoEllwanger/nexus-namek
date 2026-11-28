import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';

async function freePort(){
  const server=createServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}

test('o servidor Node recupera 12 h offline em poucos lotes e sem pausa no cliente',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'alca-recuperacao-'));
  const database=join(dir,'alca.sqlite');
  const port=await freePort(),origin='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server/index.js'],{
    env:{...process.env,ALCA_HOST:'127.0.0.1',ALCA_PORT:String(port),ALCA_DB:database,ALCA_PUBLIC_URL:origin},stdio:'pipe'});
  const closed=once(child,'exit');
  try{
    for(let i=0;i<100&&!(await fetch(origin+'/api/health').catch(()=>null));i++)
      await new Promise(resolve=>setTimeout(resolve,30));
    const post=(path,body,token)=>fetch(origin+path,{method:'POST',
      headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    const {token,player}=await (await post('/api/community/account',{name:'Volta Offline'})).json();

    // Simula 12 h longe do jogo.
    const db=new DatabaseSync(database);
    const game=JSON.parse(db.prepare('SELECT game FROM nexus_players WHERE id=?').get(player.id).game);
    const away=12*3600000;
    for(const key of ['clock','nextAt','partyRecovery'])if(Number.isFinite(game[key]))game[key]-=away;
    if(game.awayWindow)game.awayWindow.start-=away;
    for(const uid in game.recovery??{})game.recovery[uid]-=away;
    if(game.pending){game.pending.start-=away;game.pending.end-=away;}
    db.prepare('UPDATE nexus_players SET game=?,revision=revision+1 WHERE id=?').run(JSON.stringify(game),player.id);
    db.close();

    let requests=0,encounters=0;
    for(;;){
      requests++;
      const data=await (await post('/api/game',{visible:true,observationAge:0,checkpoints:true},token)).json();
      assert.equal(data.error,undefined);
      if(!data.catchingUp){encounters+=data.offline.total;break;}
      assert.equal(data.retryIn,0,'o servidor Node dispensa a pausa entre lotes');
      encounters+=data.processed;
      assert.ok(requests<20,'lotes pequenos demais');
    }
    assert.ok(encounters>1000,'12 h devem render mais de mil encontros');
    assert.ok(requests<=10,`foram ${requests} requisições`);
  }finally{
    child.kill();await closed;
    await rm(dir,{recursive:true,force:true});
  }
});
