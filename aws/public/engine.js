import {bossHealing,bossRecovery,capBossShield,pveMitigation,pveStunned} from './boss-balance.js';
import {AVULSOS,AV_BASICS,AV_BARRAGES,primeKits} from './build71-kits.js';
import {TOKYO_KITS,singulars} from './mundo-15-kits.js';
import {slayerKits,chainsawKits,FATE_KITS,OVERLORD_KITS,AV_KITS} from './slayer-kits.js';
function hasTrait(unit,name){return unit.traits?.includes(name)||unit.trait===name;}
const DEFAULT_LIMIT = 60000;
// Teto de segurança para lutas que não devem acabar por tempo (chefes dos mundos): só evita laço infinito.
const MAX_LIMIT = 600000;
const SAMPLE_STEP = 100;
const HP_EPSILON = 1e-8;
const sum = values => values.reduce((a, b) => a + b, 0);
const COLORS = ['Vermelho','Laranja','Amarelo','Verde','Turquesa','Azul','Roxo','Rosa'];
export function affinity(a, b) {
  if (!a || !b) return 1;
  if (a === 'Dourado') return b === a ? 2 : 1.5;
  if ((a === 'Branco' || a === 'Preto') && a === b) return 1.5;
  const position = COLORS.indexOf(a);
  if (position < 0) return 1;
  return b === COLORS[(position + 1) % 8] ? 1.5 : b === COLORS[(position + 7) % 8] ? .75 : 1;
}
const distance = (a, b) => Math.hypot((a.x ?? a.slot * 20) - (b.x ?? b.slot * 20), (a.y ?? 50) - (b.y ?? 50));
const MAIN_SKILLS = new Set(['piccolo','yamcha','kuririn','bulma','freeza-boss','ginyu','beam','rush','ward','heal']);

function applyStun(unit,until){
  if(unit.ccImmune){unit.ccImmune=false;return;}
  unit.stunUntil=Math.max(unit.stunUntil??0,until);
}

export class Combate {
  constructor(rosters, { mode = 'duelo', limit = DEFAULT_LIMIT } = {}) {
    if (!['duelo', 'equipe'].includes(mode) || !Number.isInteger(limit) || limit < SAMPLE_STEP || limit > MAX_LIMIT || rosters.length !== 2 || rosters.some(team => !team.length || team.length > 4)) {
      throw new RangeError('Configuração de combate inválida.');
    }
    this.mode = mode;
    this.pveTuning=rosters[1].some(unit=>unit.pveTuning);
    this.limit = limit;
    this.time = 0;
    this.teams = rosters.map((team, side) => team.map((spec, slot) => ({
      ...spec, side, slot, id: `${side}:${slot}`, name: spec.name ?? `${side}:${slot}`,
      hp: spec.hp ?? 1000, maxHp: spec.hp ?? 1000, attack: spec.attack ?? 100, magic: spec.magic ?? 100,
      defense: spec.defense ?? 0, resistance: spec.resistance ?? 0, shield: spec.shield ?? 0,
      interval: Math.max(SAMPLE_STEP, spec.interval ?? 3000), nextBasic: Math.max(SAMPLE_STEP, spec.interval ?? 3000),
      nextAssist: 5000, evade: spec.evade ?? 0, intercept: spec.intercept ?? 0, survive: spec.survive ?? 0, protectUntil: spec.intercept ? Infinity : 0,
      revive: spec.revive ?? 0, vector: spec.kind === 'accelerator' ? 2 : 0, vectorReady: 0,
      uses: 0, skillReady: 0, actions: 0, seenId: null, seenActions: 0, graceUntil: 0,
      weakenUntil: 0, powerUntil: 0, resistedUntil: 0,
    })));
    this.log = [];
    this.hasteUntil=[0,0];
    for(const team of this.teams){
      for(const u of team){
        if(hasTrait(u,'Kaidō'))u.shield+=u.maxHp*.18;
        if(hasTrait(u,'Domínio Absoluto')){u.shield+=u.maxHp*.25;u.domainWard=true;u.ccImmune=true;}
      }
    }
    for(const team of this.teams){
      const king=team.find(u=>hasTrait(u,'Haki do Rei'));
      if(king)for(const foe of this.teams[1-king.side]){
        applyStun(foe,1500);
        foe.exposedUntil=1500;
      }
    }
  }

  record(type, actor, target, data = {}) {
    this.log.push({ time: this.time, type, actor: actor?.id, target: target?.id, ...data });
  }

  alive(u) { return u.hp > HP_EPSILON; }
  active(side) { return this.teams[side].find(u => this.alive(u)); }
  present(u) { return this.alive(u) && (this.mode === 'equipe' || this.active(u.side) === u); }

  blocked(u){return pveStunned(u,this.time,this.pveTuning)||(this.freezeUntil>this.time&&this.freezeOwner!==u);}
  pace(u){
    const haste=u.hasteUntil>this.time?.65:this.hasteUntil[u.side]>this.time?.8:1;
    const speed=(u.avRewindUntil>this.time?1+u.avRewindSpeed:1)*(u.avRushUntil>this.time?1.2:1)*
      (u.avSlowUntil>this.time?u.avSlowFactor:1);
    return haste/speed;
  }
  beginAttack(u){
    if(!hasTrait(u,'Made in Heaven')||u.heavenUsed)return;
    const team=this.teams[u.side],before=team.map(f=>this.pace(f));
    u.heavenUsed=true;u.hasteUntil=this.time+4000;this.hasteUntil[u.side]=this.time+4000;
    team.forEach((f,i)=>{
      const ratio=this.pace(f)/before[i];
      if(f.nextBasic>this.time)f.nextBasic=this.time+(f.nextBasic-this.time)*ratio;
      if(f.ready>this.time/1000)f.ready=this.time/1000+(f.ready-this.time/1000)*ratio;
    });
    this.record('aceleração',u);
  }
  outgoingPower(source,damage,basic=false){
    const heaven=hasTrait(source,'Made in Heaven')?1.25:1;
    const nen=hasTrait(source,'Voto de Nen')?(source.nen?1.7:1.2):1;
    const toll=source.primeToll?.until>this.time?1-source.primeToll.ratio:1;
    return damage*toll*heaven*nen*(basic&&source.weakenUntil>this.time?.65:1);
  }

  hit(source, target, attack = {}) {
    const { damage = source.attack, magic = false, skill = true, area = false, reflected = false,
      removeShield = false, shieldMultiplier = 1, ignoreDefense = 0, blockRevive = false, delayOnBreak = 0 } = attack;
    if (!this.alive(source) || !this.present(target) || source.side === target.side) return false;
    if (!Number.isFinite(damage) || damage < 0 || !Number.isFinite(shieldMultiplier) || shieldMultiplier < 1) throw new RangeError('Dano ou multiplicador inválido.');
    if(!reflected)this.beginAttack(source);
    let victim = target,interceptFactor=1;
    if(!area&&!reflected){
      const guard=this.teams[target.side].find(u=>u!==target&&hasTrait(u,'Restrição Celestial')&&!this.blocked(u)&&this.alive(u)&&(u.guardUses??0)<2&&(this.mode==='duelo'||distance(u,target)<=30));
      if(guard){guard.guardUses=(guard.guardUses??0)+1;victim=guard;interceptFactor=.6;this.record('intercepta',guard,target);}
    }
    if (victim===target && !area && !reflected && this.mode === 'equipe') {
      const guard = this.teams[target.side].find(u => u !== target && !this.blocked(u) && this.alive(u) && u.intercept > 0 && u.protectUntil >= this.time && distance(u,target) <= 30);
      if (guard) {
        guard.intercept--;
        victim = guard;
        this.record('intercepta', guard, target);
      }
    }
    if (!area && !reflected && (victim.evade > 0||victim.chainsawEvadeUntil>this.time)) {
      if(victim.chainsawEvadeUntil>this.time)victim.chainsawEvadeUntil=0;
      else victim.evade--;
      this.record('esquiva', victim, source);
      if(hasTrait(victim,'Instinto Superior')&&!attack.counter&&!this.blocked(victim)&&this.present(source))this.hit(victim,source,{skill:false,counter:true,magic:!!victim.magicBasic,damage:victim.magicBasic?victim.magic:victim.attack});
      return true;
    }
    if(!area&&!reflected&&skill&&hasTrait(victim,'Haki da Observação')&&(victim.observeUses??0)<2&&!this.blocked(victim)&&this.present(source)){
      victim.observeUses=(victim.observeUses??0)+1;
      this.hit(victim,source,{skill:false,counter:true,damage:2*(victim.magicBasic?victim.magic:victim.attack),magic:!!victim.magicBasic});
      if(!this.alive(source))return true;
    }
    if (!area && !reflected && skill) {
      const mirror=magic&&this.teams[victim.side].find(u=>hasTrait(u,'Full Counter')&&!u.mirrorUsed&&this.alive(u)&&!this.blocked(u)&&(u===victim||this.mode==='duelo'||distance(u,victim)<=30));
      if(mirror){
        mirror.mirrorUsed=true;this.record('reflete',mirror,source);
        this.hit(mirror,this.present(source)?source:this.active(source.side),{...attack,damage:damage*1.5,reflected:true});
        return true;
      }
      const vector = this.teams[victim.side].find(u => this.alive(u) && u.vector > 0 && u.vectorReady <= this.time && (this.mode === 'duelo' || Math.abs(u.slot - victim.slot) <= 1));
      if (vector) {
        vector.vector--;
        vector.vectorReady = this.time + 8000;
        this.record('especial',vector,source,{name:vector.skill??'Controle Vetorial',role:'reação'});
        this.record('reflete', vector, source, { remaining: vector.vector });
        const returnTarget = this.present(source) ? source : this.active(source.side);
        if (returnTarget) this.hit(vector, returnTarget, { ...attack, damage, reflected: true });
        return true;
      }
    }
    if(!area&&!reflected&&!attack.periodic&&damage>0&&victim.batchEvadeUntil>this.time){
      victim.batchEvadeUntil=0;
      this.record('esquiva',victim,source);
      return false;
    }
    if(!area&&!reflected&&attack.projectile&&victim.batchBarrierUntil>this.time){
      victim.batchBarrierUntil=0;
      this.record('protege',victim,source);
      return false;
    }
    const openPower = skill && !reflected && source.powerUntil > this.time;
    if (openPower) source.powerUntil = 0;
    const mitigation = (magic ? victim.resistance : victim.defense) * (1 - ignoreDefense);
    let value = this.outgoingPower(source,damage,!skill) * interceptFactor * (victim.domainWard?.85:1) * (victim.exposedUntil>this.time?1.15:1) * affinity(source.color,victim.color) * (openPower ? 1.3 : 1) * 40 / (40 + pveMitigation(victim,mitigation/(source.scale || 1)));
    if(source.kotoUntil>this.time && (skill || false)){
      source.kotoUntil=0;
      value*=.65;
    }
    if(attack.koto)victim.kotoUntil=Infinity;
    if(victim.futureWardUntil>this.time&&!attack.periodic&&value>0){
      victim.futureWardUntil=0;
      value*=.45;
      this.record('protege',victim,source);
    }
    if(victim.bossShieldHp!=null)capBossShield(victim,this.time);
    const fateWard=victim.fateWard;
    if(fateWard&&(this.time/1000)<fateWard.until&&value>0&&(!fateWard.projectile||attack.projectile)){
      const blocked=fateWard.projectile&&victim.bossShieldHp==null?value*.65:
        Math.min(fateWard.capacity,fateWard.projectile?value*.65:value);
      fateWard.capacity-=blocked;
      value-=blocked;
      if(fateWard.projectile||fateWard.capacity<=0)delete victim.fateWard;
      this.record('protege',fateWard.source,victim,{absorbed:blocked});
    }
    const ward=victim.ovWard;
    let counter=false;
    if(ward&&ward.until>this.time&&value>0){
      const blocked=Math.min(value,ward.capacity);
      value-=blocked;
      ward.capacity-=blocked;
      if(blocked>0){
        this.record('protege',ward.f,victim,{absorbed:blocked});
        counter=ward.counter;
        ward.counter=false;
      }
      if(ward.capacity<=HP_EPSILON)delete victim.ovWard;
    }
    if(source.avBoostUntil>this.time)value*=1.20;
    if(victim.avExposedUntil>this.time)value*=1.18;
    const avWard=victim.avWard;
    if(avWard?.until>this.time&&value>0){
      const absorbed=Math.min(value,avWard.capacity);
      value-=absorbed;
      avWard.capacity-=absorbed;
      this.record('protege',avWard.actor,victim,{absorbed});
      if(avWard.counter){
        this.queueAvulsos({actor:avWard.actor,carrier:victim,target:source,cfg:avWard.counter},avWard.counter.wait);
        delete avWard.counter;
      }
      if(avWard.capacity<=HP_EPSILON)delete victim.avWard;
    }
    const priorShield = victim.shield;
    if (removeShield) victim.shield = 0;
    const absorbed = Math.min(victim.shield, value * shieldMultiplier);
    victim.shield -= absorbed;
    value -= absorbed / shieldMultiplier;
    if (priorShield > 0 && victim.shield <= HP_EPSILON) {
      victim.shield = 0;
      victim.nextBasic += delayOnBreak;
      this.record('escudo rompe', source, victim);
    }
    if(victim.kind==='fiction'&&!victim.fictionSpent&&value>=victim.hp){
      victim.fictionSpent=true;this.record('apaga',victim,source);return true;
    }
    const actual = Math.min(victim.hp, value);
    victim.hp = Math.max(0, victim.hp - value);
    this.record('dano', source, victim, { hp: actual, reflected, remaining: victim.hp, skill });
    if (!this.alive(victim)) this.defeat(victim, source, blockRevive);
    if(counter&&this.present(victim)&&!this.blocked(victim)){
      const enemy=this.present(source)?source:this.active(source.side);
      if(enemy)this.hit(ward.f,enemy,{damage:1.15*ward.f.attack,counter:true,projectile:true});
    }
    return true;
  }

  defeat(victim, source, blockRevive) {
    if (victim.survive > 0) {
      victim.survive--;
      if(hasTrait(victim,"Zenkai")){victim.attack*=1.25;victim.magic*=1.25;}
      victim.hp = victim.maxHp * .3;
      this.record('sobrevive', victim, source, { remaining: victim.hp });
    } else if (victim.revive > 0 && !blockRevive) {
      victim.revive--;
      victim.hp = victim.maxHp * .7;
      this.record('ressurge', victim, source, { remaining: victim.hp });
    } else {
      victim.hp = 0;
      victim.shield = 0;
      const successor = this.mode === 'duelo' ? this.active(victim.side) : null;
      this.record('cai', victim, source);
      if (successor) {
        successor.nextBasic = this.time + successor.interval;
        successor.graceUntil = this.time + SAMPLE_STEP;
        this.record('entra', successor);
      }
    }
  }

  heal(unit, amount) {
    if (!this.alive(unit)) return;
    unit.hp = Math.min(unit.maxHp, unit.hp + bossHealing(unit,amount,this.time));
    this.record('cura', unit, undefined, { remaining: unit.hp });
  }

  use(actor,target,type,role='principal',launch){
    const mark=this.log.length,time=this.time;
    // Recrutas inimigos acima do nível 100 recebem sustain<1 (ver makeBattle): a cura e o escudo que
    // a habilidade deles gera é reduzida. Sem isso, como o dano passa por
    // 40/(40+defesa), o dano por golpe estagna e um recruta de cura ou escudo ficava imbatível.
    const sustain=actor.side===1&&actor.sustain<1?actor.sustain:1;
    const before=sustain<1?this.teams[actor.side].map(u=>[u.hp,u.shield]):null;
    const used=this.cast(actor,target,type,role,launch);
    if(before){
      this.teams[actor.side].forEach((u,i)=>{
        const [hp,shield]=before[i];
        if(hp>HP_EPSILON&&u.hp>hp)u.hp=hp+(u.hp-hp)*sustain;
        if(u.shield>shield)u.shield=shield+(u.shield-shield)*sustain;
      });
      for(let i=mark;i<this.log.length;i++){
        const event=this.log[i],unit=event.type==='cura'&&this.teams[actor.side].find(u=>u.id===event.actor);
        if(unit)event.remaining=unit.hp;
      }
    }
    // O anúncio do especial entra antes dos efeitos dele no replay. Antes ele era registrado depois,
    // e um personagem que caía no contra-ataque ao próprio especial o "usava" já caído.
    if(used&&actor.skill&&!AVULSOS[type]&&!primeKits[type])this.log.splice(mark,0,{time,type:'especial',actor:actor.id,target:target?.id,name:actor.skill,role});
    if(used&&role==='principal'&&hasTrait(actor,'The World')&&!actor.worldUsed){
      actor.worldUsed=true;this.freezeOwner=actor;this.freezeUntil=this.time+2000;
      actor.skillReady=this.time+Math.max(0,actor.skillReady-this.time)*.5;
      actor.nextBasic=Math.min(actor.nextBasic,this.time+SAMPLE_STEP);
      actor.ready=Math.min(actor.ready,actor.skillReady/1000);this.record('tempo parado',actor);
    }
    return used;
  }
  cast(actor, target, type, role = 'principal', launch) {
    if (!this.alive(actor) || !this.present(target)) return false;
    const deliver = launch ?? ((victim,options)=>this.hit(actor,victim,options));
    const strike = options => deliver(target,options);
    if(TOKYO_KITS[type]||singulars[type])return this.castMundo15(actor,target,type,role);
    if(AVULSOS[type]||primeKits[type])return this.castBuild71(actor,target,type,role);
    if(AV_KITS[type])return this.castAvulsos(actor,target,AV_KITS[type],role);
    switch (type) {
      case 'singular_dio':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+10000;
        strike({damage:actor.attack*2.10,removeShield:true});
        for(let i=0;i<4&&this.present(target);i++)strike({damage:actor.attack*.25});
        if(this.present(target))strike({damage:actor.magic*.80,magic:true,area:true});
        return true;
      case 'singular_xeno':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+12000;
        strike({damage:actor.magic*2.15,magic:true});
        for(let i=0;i<2&&this.present(target);i++)strike({damage:actor.magic*.55,magic:true});
        return true;
      case 'singular_saitama':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+9000;
        strike({damage:actor.attack*1.90});
        if(this.present(target))strike({damage:actor.attack*1.30});
        return true;
      case 'koto':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+8000;
        return strike({magic:true,koto:true,damage:actor.magic*1.5});
      case 'demonSword':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+7000;
        for(let i=0;i<3&&this.alive(actor)&&this.present(target);i++)
          strike({damage:actor.attack*.65,ignoreDefense:i===2?.5:0});
        return true;
      case 'room':
      case 'benihime': {
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+8000;
        const ally=this.teams[actor.side].filter(u=>this.present(u))
          .reduce((lowest,u)=>u.hp/u.maxHp<lowest.hp/lowest.maxHp?u:lowest);
        if(type==='room'){
          this.heal(ally,1.5*actor.magic);
          return strike({magic:true,damage:1.35*actor.magic,ignoreDefense:.4});
        }
        ally.shield=Math.max(ally.shield,2.2*actor.magic);
        this.record('protege',actor,ally);
        return strike({magic:true,damage:1.05*actor.magic});
      }
      case 'barreira':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+9000;
        for(const ally of this.teams[actor.side].filter(u=>this.present(u))){
          ally.shield=Math.max(ally.shield,actor.defense*(ally===actor?1.8:1));
          this.record('protege',actor,ally);
        }
        return true;
      case 'death_ray':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+7000;
        return strike({magic:true,damage:actor.magic*(target.hp<target.maxHp*.35?2.35:1.75),ignoreDefense:.25});
      case 'final_flash':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+8000;
        return strike({damage:actor.attack*2.15,shieldMultiplier:2});
      case 'furia':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+6000;
        return strike({damage:actor.attack*(1.65+.25*Math.min(actor.uses++,3))});
      case 'instinto':
      case 'bodisatva': {
        if(actor.skillReady>this.time)return false;
        const instinct=type==='instinto';
        actor.skillReady=this.time+(instinct?8000:7000);
        if(instinct)actor.evade=Math.max(actor.evade,1);
        for(let i=0;i<(instinct?2:3)&&this.alive(actor)&&this.present(target);i++)
          strike({damage:actor.attack*(instinct?1:.65),ignoreDefense:i===2?.5:0});
        return true;
      }
      case 'dominio':
      case 'despertar': {
        if(actor.skillReady>this.time)return false;
        const domain=type==='dominio';
        actor.skillReady=this.time+(domain?12000:9000);
        const damage=actor.magic*(domain?1.55:actor.hp<=actor.maxHp*.5?2.25:1.65);
        for(const foe of this.teams[target.side].filter(u=>this.present(u))){
          deliver(foe,{magic:true,area:true,damage});
          if(domain&&!launch)applyStun(foe,this.time+1500);
        }
        return true;
      }
      case 'reescrita':
      case 'ciclo_vital': {
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+9000;
        const ally=this.teams[actor.side].filter(unit=>this.present(unit))
          .reduce((lowest,unit)=>unit.hp/unit.maxHp<lowest.hp/lowest.maxHp?unit:lowest);
        if(type==='ciclo_vital'){
          this.heal(ally,actor.magic*2);
          return strike({damage:actor.magic*1.05,magic:true});
        }
        if(actor.uses===0&&ally.hp<=ally.maxHp*.4){
          actor.uses++;
          this.heal(ally,ally.maxHp*.5);
          return true;
        }
        return strike({damage:actor.attack*1.9});
      }
      case 'nichirin': {
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+10000;
        const victims=this.teams[target.side].filter(unit=>this.present(unit)&&distance(unit,target)<=28);
        this.record('onda',actor,target,{targets:victims.map(unit=>unit.id)});
        for(const unit of victims)deliver(unit,{damage:actor.attack*(unit===target?1.8:.85),area:true});
        return true;
      }
      case 'tempestade': {
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+10000;
        const other=this.teams[target.side].find(unit=>unit!==target&&this.present(unit));
        strike({damage:actor.magic*1.85,magic:true,ignoreDefense:.3});
        if(other)deliver(other,{damage:actor.magic*.75,magic:true});
        return true;
      }
      case 'ashisogi':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+9000;
        if(!launch)target.weakenUntil=Math.max(target.weakenUntil,this.time+4000);
        return strike({damage:actor.magic*1.3,magic:true});
      case 'metralleta':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+9000;
        for(let i=0;i<3&&this.alive(actor)&&this.present(target);i++)strike({damage:actor.magic*.6,magic:true});
        return true;
      case 'shunko':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+12000;
        actor.evade++;
        return strike({damage:actor.attack*1.4});
      case 'slayer_tanjiro':
      case 'slayer_zenitsu':
      case 'slayer_inosuke':
      case 'slayer_yoriichi':
      case 'slayer_muzan':
      case 'slayer_kokushibo': {
        if (actor.skillReady>this.time) return false;
        const kit=slayerKits[type],bench=role==='reserva',cfg=bench?kit.bench:kit.main;
        actor.skillReady=this.time+cfg.cd*1000;
        const amounts=cfg.sequence??(type==='slayer_inosuke'?[cfg.ratio,cfg.ratio]:[cfg.ratio]);
        const stat=kit.stat??'attack';
        let landed=0;
        const ally=this.active(actor.side);
        if(cfg.heal&&ally&&ally.hp<ally.maxHp)this.heal(ally,actor.magic*cfg.heal);
        for(const ratio of amounts){
          if(!this.present(target)||!this.alive(actor))break;
          const start=this.log.length;
          strike({damage:actor[stat]*ratio,magic:stat==='magic',ignoreDefense:cfg.pierce??0});
          const hit=this.log.slice(start).find(e=>e.type==='dano'&&e.actor===actor.id&&e.target===target.id);
          if(hit){
            landed++;
            if(cfg.leech&&hit.hp>0&&actor.hp<actor.maxHp)this.heal(actor,hit.hp*cfg.leech);
          }
        }
        if(landed&&cfg.stun&&this.present(target))applyStun(target,this.time+cfg.stun);
        const needed=type==='slayer_inosuke'?2:1;
        if(landed>=needed&&cfg.dot&&this.present(target)){
          const [ratio,seconds,left]=cfg.dot,period=Math.round(seconds*1000);
          this.slayerDots??=new Map();
          this.slayerDots.set(target.id+type,{source:actor,target,damage:actor[stat]*ratio,magic:stat==='magic',
            period,left,at:this.time+period});
          this.record('slayer_dot',actor,target,{effect:type,until:this.time+period*left});
        }
        return true;
      }
      case 'excalibur':
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+7000;
        return strike({damage:actor.attack*1.45,ignoreDefense:.35});
      case 'piccolo':
      case 'ward': {
        if (actor.skillReady > this.time) return false;
        actor.skillReady = this.time + 10000;
        actor.intercept = 1;
        actor.protectUntil = this.time + 4500;
        actor.shield = Math.max(actor.shield,actor.magic * 1.1);
        this.record('protege',actor);
        return true;
      }
      case 'bulma':
      case 'heal': {
        if (actor.skillReady > this.time) return false;
        const ally = this.teams[actor.side].filter(u=>this.present(u)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
        if (!ally || ally.hp/ally.maxHp > .95) return false;
        actor.skillReady = this.time + 7000;
        if (type === 'heal') this.heal(ally,actor.magic * 1.3);
        else { ally.shield=Math.max(ally.shield,actor.magic*2);this.record('protege',actor,ally); }
        return true;
      }
      case 'yamcha':
      case 'kuririn':
      case 'rush':
      case 'beam': {
        if (actor.skillReady > this.time) return false;
        const magic = ['kuririn','beam'].includes(type);
        const victim = type === 'kuririn' ? this.teams[target.side].filter(u=>this.present(u)).sort((a,b)=>a.hp-b.hp)[0] : target;
        actor.skillReady = this.time + (magic ? 7000 : 6000);
        return deliver(victim,{ damage: magic ? actor.magic*1.65 : actor.attack*1.6, magic });
      }
      case 'freeza-boss':
      case 'ginyu': {
        if (actor.skillReady > this.time) return false;
        actor.skillReady = this.time + 12000;
        const anchor = this.teams[target.side].filter(u=>this.present(u)).sort((a,b)=>b.hp-a.hp)[0];
        const victims = this.teams[target.side].filter(u=>this.present(u)&&distance(u,anchor)<=28);
        this.record('onda',actor,anchor,{ targets: victims.map(u=>u.id) });
        for (const victim of victims) deliver(victim,{damage:actor.magic * (type === 'freeza-boss' ? .82 : .7),magic:true,area:true});
        return true;
      }
      case 'beerus': {
        if (role === 'principal' && actor.skillReady > this.time) return false;
        if (role === 'principal') actor.skillReady = this.time + 9000;
        return strike({ damage: actor.magic * (role === 'reserva' ? 1.25 : 2.4), magic: true, removeShield: true, blockRevive: role !== 'reserva' });
      }
      case 'zoro': return strike({ damage: actor.attack * 1.1, shieldMultiplier: 2 });
      case 'barba-branca': return strike({ damage: actor.attack * 1.35, removeShield: true, delayOnBreak: 1000 });
      case 'polnareff': {
        if (role === 'reserva') return strike({ damage: actor.attack, shieldMultiplier: 2 });
        for (let i=0; i<3 && this.alive(actor) && this.present(target); i++) {
          strike({ damage: actor.attack * (i === 2 && !target.shield ? .75 : .45), shieldMultiplier: i === 2 ? 2 : 1 });
        }
        return true;
      }
      case 'tetsuo': {
        const boosted = (this.active(actor.side)?.resistedUntil ?? 0) > this.time;
        return strike({ damage: actor.magic * (boosted ? 1.65 : 1.1), magic: true, removeShield: boosted });
      }
      case 'kaguya': {
        if (actor.uses >= 2 || actor.skillReady > this.time) return false;
        actor.uses++;
        actor.skillReady = this.time + 12000;
        this.teams[target.side].filter(u=>this.alive(u)).forEach(u=>{u.weakenUntil = this.time + 4000;});
        this.teams[actor.side].filter(u=>this.alive(u)).forEach(u=>{u.powerUntil = this.time + 4000;});
        this.record('dimensão', actor, target);
        return true;
      }
      case 'csm_makima':
      case 'csm_aki':
      case 'csm_pistola':
      case 'csm_denji':
      case 'csm_power':
      case 'csm_kobeni':
      case 'world_escuridao': {
        const kit=chainsawKits[type],cfg=role==='reserva'?kit.bench:kit.main;
        if(!cfg||actor.skillReady>this.time)return false;
        actor.skillReady=this.time+cfg.cd*1000;
        if(cfg.ward){
          const ally=this.active(actor.side);
          if(ally)ally.futureWardUntil=this.time+2000;
          return true;
        }
        if(cfg.evasion)actor.chainsawEvadeUntil=this.time+600;
        const stat=cfg.magic?'magic':'attack';
        for(let i=0;i<(cfg.angles?.length??1)&&this.present(target)&&this.alive(actor);i++){
          const first=this.log.length;
          strike({damage:actor[stat]*cfg.ratio,magic:!!cfg.magic,area:!!cfg.area});
          const landed=this.log.slice(first).find(e=>e.type==='dano'&&e.target===target.id&&e.actor===actor.id);
          if(!landed)continue;
          if(cfg.leech&&landed.hp>0)this.heal(actor,landed.hp*cfg.leech);
          if(!this.present(target))continue;
          if(cfg.stun)applyStun(target,this.time+cfg.stun);
          if(cfg.bleed||cfg.follow){
            const period=cfg.bleed?500:650;
            this.slayerDots??=new Map();
            this.slayerDots.set(target.id+type,{source:actor,target,damage:actor[stat]*(cfg.bleed?.1:.55),magic:!!cfg.magic,
              period,left:cfg.bleed?3:1,at:this.time+period});
            this.record('slayer_dot',actor,target,{effect:type,until:this.time+period*(cfg.bleed?3:1)});
          }
        }
        return true;
      }
      case 'fate_saber':
      case 'fate_archer':
      case 'fate_rin':
      case 'fate_lancer':
      case 'fate_rider':
      case 'fate_gilgamesh': {
        const cfg=FATE_KITS[type][role==='reserva'?'bench':'main'];
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+cfg.cd*1000;
        if(cfg.ward){
          const ally=this.active(actor.side);
          if(ally)ally.fateWard={source:actor,projectile:!!cfg.projectile,capacity:1.2*actor.defense,until:this.time/1000+cfg.duration};
          return true;
        }
        const close=cfg.branch&&distance(actor,target)<=22;
        const hits=cfg.portals?.length??(close||cfg.traps||cfg.follow?2:1);
        for(let i=0;i<hits&&this.alive(actor)&&this.present(target);i++){
          const step=cfg.follow&&i===1?cfg.follow:cfg;
          const ratio=close?.64:cfg.traps?.80:step.ratio;
          strike({damage:actor[step.magic||cfg.traps?'magic':'attack']*ratio,magic:!!(step.magic||cfg.traps),
            projectile:!!step.shot&&!close,area:!!(step.gaze||cfg.traps||close),dash:!!step.dash});
        }
        return true;
      }
      case 'ov_ainz':
      case 'ov_albedo':
      case 'ov_shalltear':
      case 'ov_cocytus':
      case 'ov_demiurge':
      case 'ov_aura': {
        const bench=role==='reserva',cfg=OVERLORD_KITS[type][bench?'bench':'main'];
        if(actor.skillReady>this.time)return false;
        const ally=bench?this.active(actor.side):actor;
        if(!ally)return false;
        actor.skillReady=this.time+1000*cfg.cd;
        if(cfg.ward){
          ally.ovWard={f:actor,capacity:cfg.ward*actor.defense,until:this.time+1000*cfg.duration,counter:!!cfg.counter};
          return true;
        }
        const first=this.log.length;
        const stat=cfg.magic?'magic':'attack';
        strike({damage:actor[stat]*cfg.ratio,magic:!!cfg.magic,area:!!cfg.area,projectile:!cfg.area&&!cfg.dash,dash:!!cfg.dash});
        const landed=this.log.slice(first).find(e=>e.type==='dano'&&e.target===target.id&&e.actor===actor.id);
        if(landed?.hp>0&&(cfg.leech||cfg.allyLeech)&&this.present(ally))
          this.heal(ally,landed.hp*(cfg.leech??cfg.allyLeech));
        if(!landed||!this.present(target))return true;
        if(cfg.stun)applyStun(target,this.time+cfg.stun);
        if(cfg.dot){
          const [ratio,left]=cfg.dot,period=550;
          (this.slayerDots??=new Map()).set(target.id+type,{source:actor,target,damage:actor.magic*ratio,
            magic:true,period,left,at:this.time+period});
          this.record('slayer_dot',actor,target,{effect:'overlord_hellfire',until:this.time+period*left});
        }
        return true;
      }
      case 'world_muzan': {
        if(actor.skillReady>this.time)return false;
        actor.skillReady=this.time+9000;
        for(const u of this.teams[target.side]){
          if(this.present(u)&&Math.abs(u.y-target.y)<=15)
            deliver(u,{damage:actor.attack*1.42,area:true});
        }
        return true;
      }
      case 'saitama': {
        if (actor.uses >= 2 || actor.skillReady > this.time || target.actions - (actor.seenId === target.id ? actor.seenActions : 0) < 3) return false;
        actor.uses++;
        actor.skillReady = this.time + 10000;
        actor.seenId = target.id;
        actor.seenActions = target.actions;
        return strike({ damage: actor.attack * 2.8, removeShield: true, ignoreDefense: .5 });
      }
      default: return false;
    }
  }

  castMundo15(actor,target,type,role){
    const kit=TOKYO_KITS[type]??singulars[type];
    const bench=role==='reserva',carrier=bench?this.active(actor.side):actor;
    if(!carrier||actor.skillReady>this.time)return false;
    actor.skillReady=this.time+kit.cd[Number(bench)]*1000;
    const sequence={hits:0,ixa:false};
    const attack=(ratio,wait,options={})=>this.queueAvulsos({
      actor,carrier,target,mundo15:{...options,ratio,sequence}
    },wait);
    switch(type){
      case 'tg_touka':
        if(bench)attack(.80,.32,{magic:true});
        else for(let i=0;i<3;i++)attack(.36,.32+i*.1,{magic:true});
        break;
      case 'tg_rize':
        attack(bench?.65:1.15,bench?.48:.65,{magic:true,area:true,stun:bench?500:750});
        break;
      case 'tg_juuzou':
        attack(bench?.65:1.5,.30,{dot:['tg_suture',bench?.10:.12,.55,bench?2:3]});
        break;
      case 'tg_kaneki':
        attack(bench?.75:.8,.28,{heal:.05});
        if(!bench)attack(.8,.56,{heal:.05});
        break;
      case 'tg_arima':
        if(!bench)attack(1.05,.3,{ixa:true});
        attack(bench?.70:1.10,bench?.46:.76,{magic:true,area:true,stun:450,ixaBonus:!bench});
        break;
      case 'tg_eto': {
        const shieldHp=actor.bossShieldHp??actor.maxHp;
        carrier.shield=Math.max(carrier.shield,shieldHp*(bench?.16:.22)*bossRecovery(actor,this.time));
        if(!bench)attack(1.45,.56,{area:true,dot:['tg_kakuja',.10,.60,4]});
        break;
      }
      case 'oh_jotaro':
        if(bench)attack(1.15,.28);
        else {
          applyStun(target,this.time+1000);
          for(let i=0;i<6;i++)attack(.24,.28+i*.09);
          attack(.60,1.26,{requiresHit:true});
        }
        break;
      case 'oh_mori':
        if(bench)attack(1.25,.31,{area:true});
        else {
          attack(.48,.25);
          attack(.48,.49);
          attack(1.40,.85,{area:true});
        }
        break;
      case 'oh_aizen':
        for(let i=0;i<(bench?2:4);i++)attack((bench?.48:.65)+i*.10,.52+i*.42,{magic:true,area:true});
        break;
    }
    return true;
  }

  resolveMundo15({actor,carrier,target,mundo15:move}){
    if(!this.present(target)||(move.requiresHit&&!move.sequence.hits))return;
    const ratio=move.ratio+(move.ixaBonus&&move.sequence.ixa?.30:0);
    const start=this.log.length;
    this.hit(actor,target,{magic:!!move.magic,area:!!move.area,damage:actor[move.magic?'magic':'attack']*ratio});
    if(!this.log.slice(start).some(e=>e.type==='dano'&&e.actor===actor.id&&e.target===target.id))return;
    move.sequence.hits++;
    if(move.ixa)move.sequence.ixa=true;
    if(move.heal)this.heal(carrier,carrier.maxHp*move.heal*(actor.sustain??1));
    if(!this.present(target))return;
    if(move.stun)applyStun(target,Math.max(target.stunUntil??0,this.time+move.stun));
    if(move.dot){
      const [effect,ratio,seconds,left]=move.dot,period=seconds*1000;
      (this.slayerDots??=new Map()).set(target.id+effect,{source:actor,target,damage:actor.attack*ratio,magic:false,period,left,at:this.time+period});
      this.record('slayer_dot',actor,target,{effect,until:this.time+period*left});
    }
  }

  castAvulsos(actor,target,kit,role){
    const bench=role==='reserva',cfg=kit[bench?'bench':'main'];
    const carrier=bench?this.active(actor.side):actor;
    if(!cfg||!carrier||actor.skillReady>this.time)return false;
    actor.skillReady=this.time+cfg.cd*1000;
    const event={actor,carrier,target,cfg};
    if(cfg.rewind?.position)this.startAvulsosRewind(event);
    this.queueAvulsos(event,cfg.wind);
    return true;
  }

  queueAvulsos(event,delay){
    (this.avEvents??=[]).push({...event,at:this.time+delay*1000});
  }

  startAvulsosRewind({actor,carrier,cfg}){
    const rewind=cfg.rewind;
    const snapshot={hp:carrier.hp,until:this.time+rewind.delay*1000,...rewind};
    carrier.avRewindUntil=snapshot.until;
    carrier.avRewindSpeed=rewind.rush;
    this.queueAvulsos({actor,carrier,snapshot},rewind.delay);
  }

  tickAvulsos(){
    const pending=this.avEvents;
    this.avEvents=[];
    for(const event of pending){
      if(event.at>this.time){this.avEvents.push(event);continue;}
      const {actor,carrier,snapshot}=event;
      if(!this.present(carrier))continue;
      if(snapshot){
        const amount=Math.min(Math.max(0,snapshot.hp-carrier.hp)*snapshot.ratio,carrier.maxHp*snapshot.cap);
        if(amount>0)this.heal(carrier,amount);
      }else if(this.alive(actor)&&(!this.blocked(actor)||event.released)){
        if(event.build71)this.resolveBuild71(event);
        else if(event.mundo15)this.resolveMundo15(event);
        else this.resolveAvulsos(event);
      }
    }
  }

  castBuild71(actor,target,type,role){
    const bench=role==='reserva',carrier=bench?this.active(actor.side):actor;
    if(!carrier||actor.skillReady>this.time)return false;
    const prime=primeKits[type],kit=prime??AVULSOS[type];
    const cfg=bench?kit.bench:kit.main;
    actor.skillReady=this.time+1000*(prime?cfg.cd:kit.cd[+bench]);
    this.record('especial',actor,target,{role,name:cfg.name});
    if(prime){
      if(cfg.shield){
        carrier.shield=Math.max(carrier.shield,actor.defense*cfg.shield);
        this.record('protege',actor,carrier,{shield:carrier.shield});
      }
      this.queueAvulsos({actor,carrier,target,cfg,prime:true,build71:true},cfg.delay);
    }else{
      for(const step of cfg.steps)
        this.queueAvulsos({actor,carrier,target,cfg:step,build71:true},step.delay??0);
    }
    return true;
  }

  basicBuild71(actor,target){
    const barrage=AV_BARRAGES[actor.kind];
    const reach=distance(actor,target);
    if(barrage&&reach<=barrage.reach&&(actor.batchBarrageAt??0)<=this.time){
      actor.batchBarrageAt=this.time+barrage.cd*1000;
      const cfg={...barrage,type:'shot',basic:true,range:barrage.reach};
      for(let i=0;i<barrage.count;i++)
        this.queueAvulsos({actor,carrier:actor,target,cfg,build71:true},barrage.delay+i*barrage.gap);
      return true;
    }
    const basic=AV_BASICS[actor.kind];
    if(!basic||reach>basic.range||(actor.batchBasicAt??0)>this.time)return false;
    actor.batchBasicAt=this.time+basic.cd*1000;
    this.queueAvulsos({actor,carrier:actor,target,cfg:{...basic,type:basic.melee?'wire':'shot',basic:true},build71:true},basic.delay);
    return true;
  }

  resolveBuild71({actor,carrier,target,cfg,prime}){
    if(cfg.type==='guard'){
      if(cfg.shield){
        carrier.shield=Math.max(carrier.shield,actor.maxHp*cfg.shield*(actor.sustain??1));
        this.record('protege',actor,carrier,{shield:carrier.shield});
      }
      if(cfg.heal){
        this.reserveHealing=actor!==carrier;
        try{this.heal(carrier,carrier.maxHp*cfg.heal*(actor.sustain??1));}finally{this.reserveHealing=false;}
      }
      if(cfg.evade)carrier.batchEvadeUntil=this.time+cfg.evade*1000;
      return;
    }
    if(cfg.type==='barrier'){
      carrier.batchBarrierUntil=this.time+cfg.duration*1000;
      return;
    }
    if(!this.present(target))return;
    const area=prime||['area','wire','beam'].includes(cfg.type);
    const range=cfg.type==='dash'?cfg.speed*cfg.duration:cfg.range??cfg.radius;
    if(!cfg.lock&&!(prime&&actor.kind==='prime_zeno')&&distance(carrier,target)>range+4)return;
    const magic=prime||!!cfg.magic,stat=magic?'magic':'attack';
    for(const _ of cfg.fan??[0]){
      if(!this.present(target))break;
      const prev=target.hp;
      this.hit(actor,target,{damage:actor[stat]*cfg.ratio,magic,area,skill:!cfg.basic,
        projectile:cfg.type==='shot',shieldMultiplier:cfg.shieldMultiplier});
      if(prev<=target.hp||!this.present(target))continue;
      if(cfg.toll&&(!(target.primeToll?.until>this.time)||target.primeToll.ratio<=cfg.toll)){
        target.primeToll={ratio:cfg.toll,until:this.time+cfg.duration};
        this.record('enfraquece',actor,target);
      }
      if(cfg.burn)(this.slayerDots??=new Map()).set(target.id+'av_roy_burn',{
        source:actor,target,damage:actor.magic*.1,magic:true,period:550,left:4,at:this.time+550
      });
    }
  }

  resolveAvulsos(event){
    const {actor,carrier,target,cfg}=event;
    if(cfg.ward)carrier.avWard={actor,counter:cfg.counter,capacity:cfg.ward*actor.defense,
      until:this.time+(cfg.wardTime??cfg.duration)*1000};
    if(cfg.rewind&&!cfg.rewind.position)this.startAvulsosRewind(event);
    if(cfg.boost)carrier.avBoostUntil=this.time+cfg.boost;
    if(cfg.rush)carrier.avRushUntil=this.time+cfg.rush;
    const strike=cfg.trapHit??cfg;
    if(strike.ratio===undefined||!this.present(target))return;
    if(cfg.shape==='self'&&distance(carrier,target)>cfg.radius)return;
    if(cfg.shape==='sector'&&distance(carrier,target)>cfg.radius)return;
    const stat=strike.magic?'magic':'attack';
    const start=this.log.length;
    this.hit(actor,target,{damage:actor[stat]*strike.ratio,magic:!!strike.magic,ignoreDefense:strike.pierce??0,
      projectile:!!cfg.shot&&!cfg.dash,dash:!!cfg.dash,area:!!cfg.shape||!!cfg.trap});
    const landed=this.log.slice(start).some(e=>e.type==='dano'&&e.target===target.id&&e.actor===actor.id);
    if(cfg.iceField)this.queueAvulsos({...event,released:true,cfg:{shape:'circle',ratio:cfg.iceField.ratio,magic:true}},cfg.iceField.release);
    if(cfg.pulse)this.queueAvulsos({...event,cfg:cfg.pulse},cfg.pulse.wait);
    if(cfg.army)this.queueAvulsos({...event,cfg:{shot:'jinwoo_beru',ratio:1.15+(landed?.65:0)}},.32);
    if(!landed||!this.present(target))return;
    if(strike.stun)applyStun(target,this.time+strike.stun);
    if(strike.exposure)target.avExposedUntil=this.time+strike.exposure;
    if(strike.slow){
      target.avSlowUntil=this.time+strike.slow;
      target.avSlowFactor=1-(strike.slowFactor??.25);
    }
    if(cfg.volley)for(const delay of [.23,.42])
      this.queueAvulsos({...event,cfg:{shot:'kurumi_disparo',ratio:.62,magic:true}},delay);
    if(cfg.blackFlash&&distance(carrier,target)<=18)
      this.queueAvulsos({...event,cfg:{dash:true,ratio:1.35}},.14);
    if(cfg.dot){
      const [effect,ratio,seconds,left]=cfg.dot,period=seconds*1000;
      (this.slayerDots??=new Map()).set(target.id+effect,{source:actor,target,
        damage:actor[stat]*ratio,magic:!!strike.magic,period,left,at:this.time+period});
      this.record('slayer_dot',actor,target,{effect,until:this.time+period*left});
    }
  }

  tickSlayerDots(){
    for(const [key,dot] of this.slayerDots??[]){
      if(!this.alive(dot.source)||!this.present(dot.target)){this.slayerDots.delete(key);continue;}
      if(this.time<dot.at)continue;
      this.hit(dot.source,dot.target,{area:true,skill:false,periodic:true,magic:dot.magic,damage:dot.damage});
      if(--dot.left<=0||!this.present(dot.target))this.slayerDots.delete(key);
      else dot.at+=dot.period;
    }
  }

  nextSample() {
    let next = this.limit + SAMPLE_STEP;
    for (const team of this.teams) {
      const active = this.mode === 'duelo' ? this.active(team[0].side) : null;
      for (const unit of team) {
        if (!this.alive(unit)) continue;
        const reserve = active && unit !== active;
        const ready = reserve ? unit.nextAssist : Math.max(unit.nextBasic, unit.graceUntil);
        const unfrozen = this.freezeOwner === unit ? 0 : (this.freezeUntil ?? 0);
        next = Math.min(next, Math.max(ready, unit.stunUntil ?? 0, unfrozen));
      }
    }
    for(const dot of this.slayerDots?.values()??[])next=Math.min(next,dot.at);
    for(const event of this.avEvents??[])next=Math.min(next,event.at);
    // Keep the existing 100 ms event grid and never revisit a processed tick.
    return Math.max(this.time + SAMPLE_STEP, Math.ceil(next / SAMPLE_STEP) * SAMPLE_STEP);
  }

  run() {
    for (this.time = SAMPLE_STEP; this.time <= this.limit; this.time = this.nextSample()) {
      if (!this.active(0) || !this.active(1)) break;
      if(this.avEvents?.length){
        this.tickAvulsos();
        if(!this.active(0)||!this.active(1))break;
      }
      if(this.slayerDots?.size){
        this.tickSlayerDots();
        if(!this.active(0)||!this.active(1))break;
      }
      const order = (this.time / SAMPLE_STEP) % 2 ? [0, 1] : [1, 0];
      for (const side of order) {
        const own = this.active(side);
        if (!own) continue;
        for (const actor of this.mode === 'duelo' ? [own] : this.teams[side]) {
          if (actor.nextBasic > this.time || actor.graceUntil > this.time || !this.present(actor) || this.blocked(actor)) continue;
          let target = this.active(1-side);
          if (this.mode === 'equipe' && target) {
            for (const enemy of this.teams[1-side])
              if (this.alive(enemy) && (enemy.x ?? -enemy.slot) > (target.x ?? -target.slot)) target = enemy;
          }
          if (!target) continue;
          this.beginAttack(actor);
          actor.nextBasic = this.time + actor.interval*this.pace(actor);
          actor.actions++;
          if ((!this.use(actor, target, actor.kind) || MAIN_SKILLS.has(actor.kind) && ['piccolo','ward','bulma','heal'].includes(actor.kind)) && !this.basicBuild71(actor,target)) this.hit(actor, target, { skill: false, damage: actor.magicBasic ? actor.magic : actor.attack, magic: !!actor.magicBasic });
        }
        if (this.mode === 'duelo') for (const reserve of this.teams[side]) {
          const ally = this.active(side);
          const target = this.active(1-side);
          if (!ally || !target || !this.alive(reserve) || reserve === ally || this.blocked(reserve) || reserve.nextAssist > this.time) continue;
          reserve.nextAssist = this.time + 7000;
          if (reserve.healer) this.heal(ally, reserve.healer);
          else if(TOKYO_KITS[reserve.kind]||singulars[reserve.kind]||AVULSOS[reserve.kind]||primeKits[reserve.kind])this.use(reserve,target,reserve.kind,'reserva');
          else if (reserve.assist) this.use(reserve, target, reserve.assist, 'reserva');
        }
      }
      for(const unit of this.teams[1])if(unit.bossShieldHp!=null)capBossShield(unit,this.time);
      if (!this.active(0) || !this.active(1)) break;
    }
    const live = this.teams.map(t=>t.some(u=>this.alive(u)));
    const scores = this.teams.map(t=>sum(t.map(u=>u.hp/u.maxHp))/t.length);
    const timeout = live.every(Boolean);
    const scoreDiff = scores[0]-scores[1];
    const winner = timeout ? (Math.abs(scoreDiff)<HP_EPSILON ? null : scoreDiff>0?0:1) : live[0]===live[1]?null:live[0]?0:1;
    return { winner, seconds: Math.min(this.time,this.limit)/1000, reason: timeout?'limite':'eliminação', scores, events: this.log };
  }
}
