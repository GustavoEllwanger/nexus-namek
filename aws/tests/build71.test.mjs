import {authoritative,hydrateTestCatalog} from './private-test-catalog.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import {advance,applyGameAction,CHARACTERS,dexSummary,fighter,fresh,rollRecruit,spriteFor} from '../public/game.js';
import {AVULSOS,AV_BARRAGES,primeKits} from '../public/build71-kits.js';
import {createDuel,stepDuel,finishDuel} from '../public/duel.js';

hydrateTestCatalog();

const now=Date.UTC(2026,10,1);
const tokenHeaders=token=>({Authorization:'Bearer '+token});
const dummy={name:'Alvo de teste',hp:1e5,attack:1,magic:1,defense:0,resistance:0,speed:100,kind:'dummy',color:'Verde'};
function encounter(state,kind,won){
  state.running=false;
  state.index++;
  const battle={
    start:now,end:now+1000,area:0,level:1,enemy:dummy,team:[],recruit:{id:kind,shiny:false,trait:null,odds:30000000},
    result:{winner:won?0:1,reason:'eliminação',events:[]},xpBonus:0,goldReward:1,
  };
  state.pending=battle;
  return advance(state,battle.end).at(-1);
}

test('Prime fica fora do índice e só desbloqueia a cutscene após uma captura confirmada',()=>{
  const roll=(allowPrime=true)=>{
    const values=[0,.99999999,.40,.9,.9];
    return authoritative.game.rollRecruit(()=>values.shift(),.5,'Dragon Ball',36,0,0,allowPrime);
  };
  assert.equal(roll().id,'prime_truth');
  assert.equal(CHARACTERS[roll(false).id].tier,9);
  const state=fresh(now,10),id='prime_truth';
  assert.equal(applyGameAction(state,{type:'watchPrime',id},now),false);
  assert.equal(encounter(state,id,false).recruit,null);
  assert.equal(state.primeScenes,undefined);
  const first=encounter(state,id,true).recruit;
  assert.equal(state.primeScenes[id].uid,first.uid);
  assert.equal(dexSummary(state).characters.some(c=>c.id===id),false);
  state.awayWindow={recruitUids:[first.uid]};
  assert.equal(applyGameAction(state,{type:'watchPrime',id},now),false);
  delete state.awayWindow;
  state.awayReports=[{end:now,recruitUids:[]},{end:now+100,recruitUids:[first.uid]}];
  assert.equal(applyGameAction(state,{type:'watchPrime',id,reportEnd:now+100},now),false);
  state.awayReports.shift();
  assert.equal(applyGameAction(state,{type:'watchPrime',id},now),false);
  assert.equal(applyGameAction(state,{type:'watchPrime',id,reportEnd:now+100},now),true);
  assert.equal(applyGameAction(state,{type:'watchPrime',id,reportEnd:now+100},now),false);
  encounter(state,id,true);
  assert.deepEqual(state.primeScenes[id],{uid:first.uid,seen:true});
});

test('os 14 avulsos e os três Prime têm artes, campo, banco e replay idêntico ao servidor',async()=>{
  const {duelEngine}=authoritative;
  const cards=Object.values(CHARACTERS).filter(c=>AVULSOS[c.kind]||primeKits[c.kind]);
  assert.equal(cards.length,17);
  for(const card of cards){
    const kit=(AVULSOS[card.kind]??primeKits[card.kind]);
    for(const shiny of [false,true]){
      const art=await readFile(new URL((card.tier>=9?'../private/art/':'../public/art/')+spriteFor({id:card.id,shiny})+'.png',import.meta.url));
      assert.equal(art.subarray(1,4).toString(),'PNG');
    }
    for(const bench of [false,true]){
      const unit=fighter({id:card.id,uid:card.id,xp:0,shiny:true});
      const party=bench?[dummy,unit]:[unit];
      function setup(sim){
        const m=sim.createDuel(party,[dummy],5,718);
        for(const [i,s] of m.sides.entries()){
          Object.assign(s,{x:i?49:32,y:25,vx:0,vy:0});
          for(const f of s.team)f.ready=Infinity;
        }
        m.sides[0].team[+bench].ready=0;
        return m;
      }
      const live=duelEngine.finishDuel(setup(duelEngine));
      const replay=finishDuel(setup({createDuel}));
      const name=(bench?kit.bench:kit.main).name;
      assert.ok(replay.skills.some(skill=>skill.name===name),card.id+' '+name);
      assert.deepEqual(replay.combat.log,live.combat.log,card.id);
      assert.equal(replay.result,live.result,card.id);
    }
  }
  for(const [kind,kit] of Object.entries(AV_BARRAGES)){
    const unit=fighter({id:cards.find(c=>c.kind===kind).id,uid:kind,xp:0});
    const m=createDuel([unit],[dummy],3,42);
    m.sides[0].team[0].ready=Infinity;
    Object.assign(m.sides[0],{x:20,y:25,vx:0,vy:0});
    Object.assign(m.sides[1],{x:85,y:25,vx:0,vy:0});
    stepDuel(m);
    assert.equal(m.sides[0].team[0].avBarrageReady,undefined);
    m.sides[1].x=20+kit.reach-1;
    stepDuel(m);
    assert.equal(m.avBasicQueue[0].cfg.ratio,.20);
    assert.equal(m.avBasicQueue[0].barrage,true);
  }
});

test('o vídeo privado exige captura do Prime específico na conta autenticada',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'alca71-'));
  const file=join(dir,'save.sqlite');
  const listener=createServer();
  listener.listen(0,'127.0.0.1');
  await once(listener,'listening');
  const {port}=listener.address();
  await new Promise(resolve=>listener.close(resolve));
  const origin='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server/index.js'],{
    env:{...process.env,ALCA_DB:file,ALCA_HOST:'127.0.0.1',ALCA_PORT:String(port),ALCA_PUBLIC_URL:origin},
    stdio:['ignore','pipe','pipe'],
  });
  const closed=once(child,'exit');
  try{
    for(let i=0;i<80;i++){
      if(child.exitCode!==null)throw Error('Servidor encerrou antes do teste');
      if(await fetch(origin+'/api/health').then(r=>r.ok).catch(()=>false))break;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    const post=(path,data,token)=>fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(token?tokenHeaders(token):{})},body:JSON.stringify(data)});
    const register=async(name)=>(await post('/api/community/account',{name})).json();
    const {player,token}=await register('Prime Teste Um'),other=await register('Prime Teste Dois');
    const get=(kind,token)=>fetch(origin+'/api/prime-video/'+kind,{headers:token?tokenHeaders(token):{}});
    assert.equal((await get('prime_zeno')).status,404);
    assert.equal((await get('prime_zeno',token)).status,404);
    assert.equal((await fetch(origin+'/private/cutscenes/prime_zeno.mp4')).status,404);
    const db=new DatabaseSync(file);
    const state=JSON.parse(db.prepare('SELECT game FROM nexus_players WHERE id=?').get(player.id).game);
    state.collection.push({id:'prime_zeno',uid:'p1',xp:0,serial:1,shiny:false});
    db.prepare('UPDATE nexus_players SET game=? WHERE id=?').run(JSON.stringify(state),player.id);
    assert.equal((await get('prime_zeno',token)).status,404,'posse sem evento de captura não libera o arquivo');
    state.primeScenes={prime_zeno:{uid:'p1',seen:false}};
    db.prepare('UPDATE nexus_players SET game=? WHERE id=?').run(JSON.stringify(state),player.id);
    db.close();
    assert.equal((await get('prime_truth',token)).status,404);
    assert.equal((await get('prime_zeno',other.token)).status,404);
    const res=await get('prime_zeno',token);
    assert.equal(res.status,200);
    assert.equal(res.headers.get('content-type'),'video/mp4');
    assert.match(res.headers.get('cache-control'),/no-store/);
    assert.equal(Buffer.from(await res.arrayBuffer()).subarray(4,8).toString(),'ftyp');
    const ack=()=>post('/api/game',{checkpoints:true,action:{type:'watchPrime',id:'prime_zeno'}},token).then(r=>r.json());
    assert.equal((await ack()).changed,true);
    assert.equal((await ack()).changed,false);
    const replay=await get('prime_zeno',token);
    assert.equal(replay.status,200);
    await replay.body.cancel();
  }finally{
    child.kill();
    await closed;
    await rm(dir,{recursive:true,force:true});
  }
});
