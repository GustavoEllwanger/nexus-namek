import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {clientKey,createRateLimiter} from '../server/rate-limit.js';

test('balde de fichas libera a rajada e depois a taxa configurada',()=>{
  let clock=0;
  const limiter=createRateLimiter({rate:2,burst:3,now:()=>clock});
  assert.deepEqual([0,0,0].map(()=>limiter.take('a')),[0,0,0]);
  assert.ok(limiter.take('a')>0,'quarta requisição na mesma hora');
  assert.equal(limiter.take('b'),0,'outra chave tem balde próprio');
  clock=500;
  assert.equal(limiter.take('a'),0,'meio segundo repõe uma ficha');
  clock=60000;limiter.sweep();
  assert.equal(limiter.size,0,'baldes cheios são descartados');
});

test('IPv6 é agrupado pelo bloco /64',()=>{
  assert.equal(clientKey('2001:db8:abcd:12:1::5'),clientKey('2001:0db8:abcd:0012:ffff:1:2:3'));
  assert.notEqual(clientKey('2001:db8:abcd:12::1'),clientKey('2001:db8:abcd:13::1'));
  assert.equal(clientKey('::ffff:203.0.113.9'),'203.0.113.9');
  assert.equal(clientKey('203.0.113.9'),'203.0.113.9');
});

async function freePort(){
  const server=createServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}

test('o servidor responde 429 a uma conta que inunda a API sem afetar as outras',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'alca-limite-'));
  const port=await freePort(),origin='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server/index.js'],{
    env:{...process.env,ALCA_HOST:'127.0.0.1',ALCA_PORT:String(port),ALCA_DB:join(dir,'alca.sqlite'),ALCA_PUBLIC_URL:origin},stdio:'pipe'});
  const closed=once(child,'exit');
  try{
    for(let i=0;i<100&&!(await fetch(origin+'/api/health').catch(()=>null));i++)
      await new Promise(resolve=>setTimeout(resolve,30));
    const register=async name=>(await (await fetch(origin+'/api/community/account',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})).json()).token;
    const flooder=await register('Inunda'),player=await register('Comum');
    const sync=token=>fetch(origin+'/api/game',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({visible:true})});
    const responses=await Promise.all(Array.from({length:90},()=>sync(flooder)));
    const limited=responses.filter(r=>r.status===429);
    assert.ok(limited.length>=30,`só ${limited.length} respostas 429`);
    assert.ok(Number(limited[0].headers.get('retry-after'))>=1);
    assert.equal((await limited[0].json()).code,'RATE_LIMITED');
    assert.equal((await sync(player)).status,200,'outra conta continua jogando');
  }finally{
    child.kill();await closed;
    await rm(dir,{recursive:true,force:true});
  }
});
