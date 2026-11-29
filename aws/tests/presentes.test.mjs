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

test('só presentes de contas com uso real rendem fichas de trait',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'alca-presentes-'));
  const database=join(dir,'alca.sqlite');
  const port=await freePort(),origin='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server/index.js'],{
    env:{...process.env,ALCA_HOST:'127.0.0.1',ALCA_PORT:String(port),ALCA_DB:database,ALCA_PUBLIC_URL:origin},stdio:'pipe'});
  const closed=once(child,'exit');
  try{
    for(let i=0;i<100&&!(await fetch(origin+'/api/health').catch(()=>null));i++)
      await new Promise(resolve=>setTimeout(resolve,30));
    const post=(path,body,token)=>fetch(origin+path,{method:'POST',
      headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}).then(r=>r.json());
    const main=await post('/api/community/account',{name:'Principal'});
    const tokens=async()=>(await post('/api/game',{visible:true},main.token)).state.traitItems??0;
    const befriend=async name=>{
      const alt=await post('/api/community/account',{name});
      await post('/api/community/friend-request',{code:main.player.code},alt.token);
      await post('/api/community/friend-reply',{id:alt.player.id,decision:'accept'},main.token);
      return alt;
    };
    const profile=(id,{ageDays=0,playHours=0,encounters=0})=>{
      const db=new DatabaseSync(database);
      const game=JSON.parse(db.prepare('SELECT game FROM nexus_players WHERE id=?').get(id).game);
      Object.assign(game,{created:Date.now()-ageDays*86400000,wins:encounters,losses:0});
      db.prepare('UPDATE nexus_players SET game=?,play_ms=?,revision=revision+1 WHERE id=?').run(JSON.stringify(game),playHours*3600000,id);
      db.close();
    };
    const start=await tokens();

    // Conta nova: o ouro chega, a ficha não.
    const fresh=await befriend('Nova');
    assert.deepEqual(await post('/api/community/gift',{id:main.player.id},fresh.token),{gold:10});
    assert.equal(await tokens(),start);

    // Conta antiga que só acumulou encontros pela recuperação offline, sem jogar: sem ficha.
    const idle=await befriend('Parada');
    profile(idle.player.id,{ageDays:5,encounters:2400});
    await post('/api/community/gift',{id:main.player.id},idle.token);
    assert.equal(await tokens(),start);

    // Quem enviou sem ficha não ocupa vaga, mesmo que depois passe a se qualificar.
    profile(idle.player.id,{ageDays:5,playHours:3,encounters:2400});
    for(const name of ['Veterana A','Veterana B','Veterana C','Veterana D']){
      const veteran=await befriend(name);
      profile(veteran.player.id,{ageDays:4,playHours:2.5});
      await post('/api/community/gift',{id:main.player.id},veteran.token);
    }
    assert.equal(await tokens(),start+3,'três fichas por ciclo, contando só presentes qualificados');
  }finally{
    child.kill();await closed;
    await rm(dir,{recursive:true,force:true});
  }
});
