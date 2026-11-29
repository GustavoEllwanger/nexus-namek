import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import worker from '../public/_worker.js';
import {openDatabase} from '../server/sqlite.js';

test('o limite de cadastros por hora vale para o bloco IPv6 /64 inteiro',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'alca-ipv6-'));
  const db=openDatabase(join(dir,'alca.sqlite'));
  try{
    const register=(ip,i)=>worker.fetch(new Request('http://127.0.0.1/api/community/account',{method:'POST',
      headers:{'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({name:'Conta '+i})}),{NEXUS_DB:db});
    const statuses=[];
    // Cada cadastro usa outro endereço do mesmo /64, como faria um cliente trocando de IPv6.
    for(let i=0;i<22;i++)statuses.push((await register(`2001:db8:abcd:12:${(i+1).toString(16)}::${i+5}`,i)).status);
    assert.deepEqual(statuses.slice(0,20),Array(20).fill(201));
    assert.deepEqual(statuses.slice(20),[429,429]);
    // Outro /64 e um IPv4 continuam livres.
    assert.equal((await register('2001:db8:abcd:13::1',90)).status,201);
    assert.equal((await register('203.0.113.7',91)).status,201);
  }finally{
    db.close();
    await rm(dir,{recursive:true,force:true});
  }
});
