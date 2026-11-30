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
    env:{...process.env,ALCA_HOST:'127.0.0.1',ALCA_PORT:String(port),ALCA_DB:join(dir,'alca.sqlite'),ALCA_PUBLIC_URL:origin,
      ALCA_RATE_ACCOUNT:'.001',ALCA_RATE_ACCOUNT_BURST:'3'},stdio:['ignore','ignore','pipe']});
  const closed=once(child,'exit');
  let stderr='';
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-3000);});
  const send=(path,options)=>fetch(origin+path,{...options,signal:AbortSignal.timeout(12000)})
    .then(async response=>({
      status:response.status,headers:response.headers,body:await response.json(),
    }))
    .catch(cause=>{throw new Error('Falha na requisição de teste '+path,{cause});});
  try{
    let ready=false;
    for(let i=0;i<100;i++){
      if(child.exitCode!==null||child.signalCode!==null)break;
      if(await send('/api/health').then(r=>r.status===200).catch(()=>false)){
        ready=true;
        break;
      }
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    assert.ok(ready,'Servidor de teste não iniciou: '+stderr);
    const register=async name=>{
      const result=await send('/api/community/account',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({name})});
      assert.equal(result.status,201,'cadastro '+name);
      return result.body.token;
    };
    const flooder=await register('Inunda'),player=await register('Comum');
    const sync=token=>send('/api/game',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({visible:true})});
    // The unit test covers refilling. Use a slow refill here to test the HTTP
    // contract independently of CPU speed, and consume all bodies as they arrive.
    for(let i=0;i<3;i++)assert.equal((await sync(flooder)).status,200);
    const limited=await sync(flooder);
    assert.equal(limited.status,429);
    assert.ok(Number(limited.headers.get('retry-after'))>=1);
    assert.equal(limited.body.code,'RATE_LIMITED');
    assert.equal((await sync(player)).status,200,'outra conta continua jogando');
  }finally{
    child.kill('SIGKILL');
    await closed;
    await rm(dir,{recursive:true,force:true});
  }
});
