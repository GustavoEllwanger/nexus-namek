import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {createDuel,finishDuel} from '../public/duel.js';
import {authoritative,hydrateTestCatalog} from './private-test-catalog.mjs';

const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const tower=app.slice(app.indexOf('const TOWER_ADVANCE_DELAY='),app.indexOf('function startDuel('));
const expedition=app.slice(app.indexOf('function expeditionPlaying('),app.indexOf('function modeAutoEnabled('));
const animation=app.slice(app.indexOf('function duelFrame('),app.indexOf('function finishExpeditionWithSavedResult('));

function browserFixture(){
  const run={sequence:110,floor:110,result:'Vitória',physics:9,left:[],right:[]};
  const state={created:1,unlocked:14,team:['unit'],ballSequence:110,towerCleared:110,ballRun:run};
  const requests=[],settings={now:1000,breakReplay:false,localResult:null,started:0,steps:0,images:[]};
  const context=vm.createContext({
    backgroundModes:false,mode:'tower',tab:'modos',fightContext:'tower',viewingRun:null,duel:null,rival:null,
    frameTime:0,carry:0,requestingRun:false,floorPage:null,state,run,
    autoExpedition:false,expeditionAdvanceAt:0,requestingExpedition:false,primeLoading:false,
    preferences:{towerResultOnly:false,expeditionResultOnly:false},
    document:{hidden:false,hasFocus:()=>true,querySelector:()=>null},history:{replaceState(){}},
    gameNow:()=>settings.now,readyAt:()=>0,renderPanel(){},requestAnimationFrame(){},paintDuel(){},
    CAMP_INTERVAL:5,applyExpeditionHealth(){},expeditionCommand:type=>requests.push({type}),
    $:selector=>selector==='#duel-field'?{hidden:false}:null,
    getComputedStyle:()=>({getPropertyValue:()=> 'url("art/worlds/arlong.png")'}),
    Image:class{decode(){return new Promise(resolve=>settings.images.push({src:this.src,resolve}));}},
    spriteURL:sprite=>'art/'+sprite+'.png',showAway(){},queuePrime(){},
    console:{warn(){}},boards:new Map(),community:{playerId:()=>1,ready:()=>true},
    weeklyTowerToday:()=>({week:'week'}),raidInfo:()=>({day:'day'}),
    build70Duel:{},build69Duel:{},singularDuel:{},rebalanceDuel:{},build57Duel:{},frozenDuel:{},previousDuel:{},legacyDuel:{},
    createDuel:()=>{settings.started++;return {result:null,sides:[{slot:0,team:[{sprite:'hero'}]},{slot:0,team:[{sprite:'enemy'}]}]};},
    stepDuel:duel=>{
      settings.steps++;
      if(settings.breakReplay)throw new Error('replay falhou');
      duel.result=settings.localResult;
    },
    finishDuel(){},
    transaction:action=>new Promise(resolve=>requests.push({action,resolve})),
  });
  vm.runInContext(tower+animation+expedition,context);
  const evaluate=code=>vm.runInContext(code,context);
  return {evaluate,settings,requests,state};
}

test('o resultado salvo libera a Torre mesmo se o replay do andar 110 falhar ou divergir',()=>{
  for(const breakReplay of [true,false]){
    const {evaluate,settings}=browserFixture();
    settings.breakReplay=breakReplay;
    settings.localResult='Derrota';
    evaluate('autoTower=true;watchRun(run,{liveTower:true});duelFrame(100);duelFrame(140)');
    assert.equal(evaluate('duel.result'),'Vitória');
    assert.equal(evaluate('duel.summaryOnly'),true);
    assert.equal(evaluate('towerVictory()'),true);
    assert.equal(evaluate('canStartTower(111,2999)'),false);
    assert.equal(evaluate('canStartTower(111,3000)'),true);
  }
});

test('pular o replay automático preserva a pausa, recusa cliques repetidos e permite rever a luta',async ()=>{
  const {evaluate,settings,requests,state}=browserFixture();
  evaluate('preferences.towerResultOnly=true;autoTower=true;watchRun(run,{liveTower:true})');
  assert.equal(evaluate('duel.summaryOnly'),true);
  settings.now=2999;
  await evaluate("enterChallenge('tower',111)");
  evaluate('updateTowerAdvance(gameNow())');
  assert.equal(requests.length,0);

  settings.now=3000;
  const advance=evaluate("enterChallenge('tower',111)");
  await evaluate("enterChallenge('tower',111)");
  evaluate('updateTowerAdvance(gameNow())');
  assert.equal(requests.length,1);
  assert.equal(requests[0].action.sequence,110);
  assert.equal(requests[0].action.floor,111);

  Object.assign(state,{ballSequence:111,towerCleared:111,ballRun:{...state.ballRun,sequence:111,floor:111}});
  requests[0].resolve(true);
  await advance;
  assert.equal(evaluate('towerAdvanceAt'),5000);

  settings.now=5000;
  await evaluate("enterChallenge('tower',111)");
  assert.equal(requests.length,1);
  evaluate('watchRun(state.ballRun)');
  assert.equal(evaluate('duel.result'),null);
  settings.localResult='Vitória';
  evaluate('duelFrame(200);duelFrame(240);updateTowerAdvance(gameNow())');
  assert.equal(evaluate('duel.result'),'Vitória');
  assert.equal(evaluate('canStartTower(112,gameNow())'),true);
  assert.equal(requests.length,1);
});

test('um replay real do andar 110 termina e reenviar o desafio não repete a recompensa',t=>{
  t.mock.method(crypto,'getRandomValues',words=>words.fill(110));
  hydrateTestCatalog();
  const {game}=authoritative;
  const now=Date.UTC(2026,10,30);
  const state=game.fresh(now,1);
  Object.assign(state,{unlocked:14,towerCleared:109,ballSequence:109});
  state.collection=['jotaro-over-heaven','aizen-transcendente','goku-xeno-limite-rompido','dio-over-heaven']
    .map((id,i)=>({id,uid:'slot-'+i,stars:5,xp:game.xpTo(150),traitSlots:[['Made in Heaven','Zenkai'],[]]}));
  state.team=state.collection.map(unit=>unit.uid);
  state.leader=state.team[0];
  const action={type:'tower',sequence:109,floor:110};
  assert.equal(game.applyGameAction(state,action,now),true);
  const run=state.ballRun;
  assert.equal(run.result,'Vitória');
  assert.equal(state.towerCleared,110);
  const replay=finishDuel(createDuel(run.left,run.right,run.limit,run.launchSeed));
  assert.equal(replay.result,run.result);
  assert.equal(game.applyGameAction(state,action,now),false);
  assert.equal(state.traitItems,run.items);
  assert.equal(state.ballSequence,110);
});

test('Expedição exibe a abertura e atravessa o acampamento com as duas opções ligadas',async()=>{
  const {evaluate,requests,settings}=browserFixture();
  evaluate(`
    mode='expedition';switchFight(mode);autoExpedition=true;
    preferences.expeditionResultOnly=true;
    const replay={...run,expedition:true,floor:4,recruit:{uid:'expedition-110'}};
    state.expedition={run:{status:'camp',floor:4,replay}};
    loadExpeditionResult(replay);
    duelFrame(100);
    duelFrame(500);
  `);
  assert.equal(evaluate('duel.result'),null);
  assert.equal(settings.started,1);
  assert.equal(settings.steps,0);
  assert.equal(evaluate('viewingRun.recruit.uid'),'expedition-110');
  assert.deepEqual(settings.images.map(({src})=>src),['art/worlds/arlong.png','art/hero.png','art/enemy.png']);
  for(const image of settings.images)image.resolve();
  await new Promise(resolve=>setImmediate(resolve));
  evaluate('duelFrame(600);duelFrame(1249)');
  assert.equal(evaluate('duel.result'),null);
  evaluate('duelFrame(1250)');
  assert.equal(evaluate('duel.result'),'Vitória');
  assert.equal(evaluate('duel.summaryOnly'),undefined);
  assert.equal(evaluate('duel.sides.length'),2);
  assert.equal(settings.steps,0);

  evaluate('advanceExpeditionAutomatically(1300);advanceExpeditionAutomatically(3799)');
  assert.equal(requests.length,0);
  evaluate('primeLoading=true;advanceExpeditionAutomatically(3800)');
  assert.equal(requests.length,0);
  evaluate('primeLoading=false;advanceExpeditionAutomatically(4300);advanceExpeditionAutomatically(6799)');
  assert.equal(requests.length,0);
  evaluate('advanceExpeditionAutomatically(6800)');
  assert.deepEqual(requests,[{type:'expeditionFight'}]);

  evaluate(`
    state.expedition.run.floor=5;
    state.expedition.run.replay={...replay,floor:5,sequence:111};
    loadExpeditionResult(state.expedition.run.replay);
    duelFrame(7000);duelFrame(9000);duelFrame(9650);
    preferences.expeditionResultOnly=false;
    advanceExpeditionAutomatically(9700);advanceExpeditionAutomatically(12500);
  `);
  assert.equal(requests.length,1);

  evaluate(`
    preferences.expeditionResultOnly=true;
    advanceExpeditionAutomatically(13000);
    document.querySelector=()=>({});advanceExpeditionAutomatically(15500);
    document.querySelector=()=>null;
    advanceExpeditionAutomatically(16000);advanceExpeditionAutomatically(18499);
  `);
  assert.equal(requests.length,1);
  evaluate('advanceExpeditionAutomatically(18500)');
  assert.deepEqual(requests,[{type:'expeditionFight'},{type:'expeditionFight'}]);
  evaluate('watchRun(state.expedition.run.replay)');
  assert.equal(evaluate('autoExpedition'),false);
  assert.equal(evaluate('duel.result'),null);
  assert.equal(evaluate('duel.expeditionOpening'),undefined);
  assert.equal(evaluate('preferences.expeditionResultOnly'),true);

  evaluate(`
    autoExpedition=true;
    state.expedition.run.status='lost';
    loadExpeditionResult({...replay,result:'Derrota',recruit:null});
    duelFrame(15000);duelFrame(17000);duelFrame(17650);
    advanceExpeditionAutomatically(18000);advanceExpeditionAutomatically(21000);
  `);
  assert.equal(evaluate('duel.result'),'Derrota');
  assert.equal(requests.length,2);
});
