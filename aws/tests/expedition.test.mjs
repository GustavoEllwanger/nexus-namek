import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import worker from '../public/_worker.js';
import {applyExpeditionHealth,ATTEMPTS,DIFFICULTIES,expeditionOutcome,FLOORS,luckMultiplier} from '../public/expedition-rules.js';
import {createDuel,finishDuel} from '../public/duel.js';
import {CHARACTERS,WORLDS,fighter,xpFor} from '../public/game.js';
import {expeditionEnemies,expeditionRecruit,tierWeights} from '../server/expedition.js';
import {openDatabase} from '../server/sqlite.js';

const xpTo=level=>Array.from({length:level-1},(_,index)=>xpFor(index+1)).reduce((sum,cost)=>sum+cost,0);

test('50 encontros têm cenário e adversários da build; a tabela sorteia todas as raridades',()=>{
  const pools=Array.from({length:10},(_,i)=>[{id:String(i+1)}]);
  for(const difficulty of Object.keys(DIFFICULTIES)){
    let previous=0;
    for(let floor=1;floor<=FLOORS;floor++){
      const weights=tierWeights(floor,difficulty);
      const luck=luckMultiplier(floor,difficulty);
      assert.ok(luck>previous);
      previous=luck;
      assert.ok(weights[0]>=.05);
      assert.ok(weights.every(p=>p>0));
      assert.ok(Math.abs(weights.reduce((sum,p)=>sum+p,0)-1)<1e-12);
      assert.equal(weights[9],weights[8]/2);
      let start=0;
      for(const [i,p] of weights.entries()){
        const draws=[start+p/2,0,.5];
        assert.equal(expeditionRecruit(floor,difficulty,pools,()=>draws.shift()).id,String(i+1));
        start+=p;
      }
    }
  }
  const styles=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
  const scenes=new Map([...styles.matchAll(/\[data-world="(\d+)"\]\{--paisagem:url\("(art\/worlds\/[^"]+)"\)\}/g)]
    .map(([,world,path])=>[Number(world),path]));
  assert.match(styles,/#duel-field\{[^}]*aspect-ratio:2/);
  assert.match(styles,/#duel-field\[data-expedition\]\[data-world\]\{[^}]*center\/cover/);
  const publicRules=readFileSync(new URL('../public/expedition-rules.js',import.meta.url),'utf8');
  assert.doesNotMatch(publicRules,/tierWeights|BASE_WEIGHTS/);
  let lastWorld=null,changes=0;
  for(let floor=1;floor<=FLOORS;floor++){
    const game={fighter,WORLDS,xpTo,CHARACTERS};
    const normal=expeditionEnemies(floor,'padrao',150,game);
    const extreme=expeditionEnemies(floor,'extrema',150,game);
    if(normal.world!==lastWorld)changes++;
    lastWorld=normal.world;
    assert.ok(WORLDS[normal.world],`cenário do encontro ${floor}`);
    const scene=scenes.get(normal.world);
    assert.ok(scene&&existsSync(new URL('../public/'+scene,import.meta.url)),`arte do encontro ${floor}`);
    for(const [i,enemy] of normal.right.entries()){
      assert.ok(enemy.tier<9);
      assert.ok(existsSync(new URL('../public/art/'+enemy.sprite+'.png',import.meta.url)),enemy.sprite);
      assert.ok(extreme.right[i].hp>enemy.hp);
    }
  }
  assert.ok(changes>=40);
  assert.ok(Math.abs(tierWeights(50,'extrema')[9]-.00037)<1e-12);
});

test('Expedição salva tentativa, protege recompensa contra reenvio e preserva Arena, Torre e campanha',async t=>{
  const db=openDatabase(':memory:');
  t.after(()=>db.close());
  let token;
  const api=async(path,body)=>worker.fetch(new Request('https://expedition.test'+path,{
    method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),
  }),{NEXUS_DB:db});
  const registration=await api('/api/community/account',{name:'Teste Expedição'});
  assert.equal(registration.status,201);
  const auth=await registration.json();
  token=auth.token;
  const campaign=()=>JSON.parse(db.prepare('SELECT game FROM nexus_players WHERE id=?').bind(auth.player.id).first().game);
  const persist=state=>db.prepare('UPDATE nexus_players SET game=? WHERE id=?').bind(JSON.stringify(state),auth.player.id).run();
  const action=async action=>{
    const response=await api('/api/game',{visible:true,checkpoints:true,action});
    assert.equal(response.status,200);
    return response.json();
  };
  const enter={type:'expeditionStart',sequence:0,difficulty:'treino'};
  assert.equal((await action(enter)).changed,false);
  const saved=campaign();
  Object.assign(saved,{world:14,unlocked:14,completed:true,autoRoutes:false,running:false,paused:true,pending:null,
    ballSequence:25,towerCleared:18,weeklyTower:{week:'2026-11-23',cleared:7}});
  for(const [i,id] of ['yujiro','tokyo-arima','albedo','shalltear'].entries()){
    const uid='test-'+i;
    saved.collection.push({id,uid,xp:xpTo(150),shiny:false,serial:2,traitSlots:[['Instinto Superior','Zenkai']]});
    saved.team[i]=uid;
  }
  saved.leader=saved.team[0];
  persist(saved);
  let result=await action({...enter,difficulty:'toString'});
  assert.equal(result.changed,false);
  result=await action(enter);
  assert.equal(result.changed,true);
  assert.deepEqual(result.state.expedition.run.party[0].traits,['Instinto Superior','Zenkai']);
  assert.equal(result.state.expedition.attempts.treino,1);
  assert.equal((await action(enter)).changed,false);
  assert.equal((await action({type:'expeditionFight',floor:20,sequence:1})).changed,false);

  // Force the actual server draw into the last tier without changing combat randomness.
  const getRandomValues=crypto.getRandomValues.bind(crypto);
  t.mock.method(crypto,'getRandomValues',words=>
    words instanceof Uint32Array&&words.length===2?words.fill(0xffffffff):getRandomValues(words));
  const fight={type:'expeditionFight',floor:1,sequence:1};
  const replies=await Promise.all([action(fight),action(fight)]);
  assert.equal(replies.filter(reply=>reply.changed).length,1);
  result=replies.find(reply=>reply.changed);
  const {state}=result;
  const {run}=state.expedition;
  const replay=run.replay;
  assert.equal(replay.result,'Vitória');
  const playback=applyExpeditionHealth(createDuel(replay.left,replay.right,replay.limit,replay.launchSeed),replay.left);
  assert.equal(expeditionOutcome(finishDuel(playback)),replay.result);
  assert.equal(run.status,'camp');
  assert.equal(run.floor,1);
  assert.equal(state.collection.length,saved.collection.length+1);
  assert.ok(replay.recruit.serial>0);
  assert.equal(state.primeScenes[replay.recruit.id].uid,replay.recruit.uid);
  assert.equal(state.primeScenes[replay.recruit.id].seen,false);
  assert.ok(result.catalog.some(card=>card.card.id===replay.recruit.id&&card.card.tier===10));
  assert.equal(state.ballSequence,saved.ballSequence);
  assert.equal(state.towerCleared,saved.towerCleared);
  assert.deepEqual(state.weeklyTower,saved.weeklyTower);
  assert.equal(state.wins,saved.wins);
  assert.equal(state.gold,saved.gold);

  const serverState=campaign();
  serverState.expedition.run.floor=5;
  serverState.expedition.run.health=[0,.6,1,1];
  persist(serverState);
  const rest={type:'expeditionRest',sequence:2,index:0};
  result=await action(rest);
  assert.equal(result.changed,true);
  assert.equal(result.state.expedition.run.health[0],.35);
  assert.equal((await action({...rest,sequence:3,index:1})).changed,false);
  assert.equal((await action({type:'expeditionLeave',sequence:3})).changed,true);
  const capped=campaign();
  capped.expedition.attempts.treino=ATTEMPTS;
  persist(capped);
  assert.equal((await action({...enter,sequence:4})).changed,false);
  assert.equal((await action({...enter,sequence:4,difficulty:'extrema'})).changed,true);
  const previousDay=campaign();
  previousDay.expedition.day='2020-01-01';
  previousDay.expedition.run.status='left';
  persist(previousDay);
  result=await action({...enter,sequence:5});
  assert.equal(result.changed,true);
  assert.deepEqual(result.state.expedition.attempts,{treino:1});
});

test('vantagem por PV no fim do tempo da Expedição não dá vitória',()=>{
  const match={result:'Vitória',sides:[{}, {slot:0,team:[{hp:1}]}]};
  assert.equal(expeditionOutcome(match),'Derrota');
  match.sides[1].slot=1;
  assert.equal(expeditionOutcome(match),'Vitória');
});
