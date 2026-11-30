// Present only on PvE bosses. Old replays and player characters carry no boss cap.
export function bossRecovery(unit,time){
  if(unit.bossShieldHp==null)return 1;
  const start=unit.kind==='tg_eto'?.40:.60;
  return start*Math.max(0,1-Math.max(0,time-15000)/45000);
}

const barriers=[['divineShield','amount'],['fateWard','capacity'],['ovWard','capacity'],['avWard','capacity']];

export function capBossShield(unit,time){
  if(unit.bossShieldHp==null)return;
  const cap=unit.bossShieldHp*.25*bossRecovery(unit,time);
  unit.shield=Math.min(unit.shield,cap);
  let remaining=cap-unit.shield;
  for(const [key,capacity] of barriers){
    const ward=unit[key];
    if(!ward)continue;
    ward[capacity]=Math.min(ward[capacity],remaining);
    remaining-=ward[capacity];
    if(ward[capacity]<=0)delete unit[key];
  }
}

export function bossHealing(unit,amount,time){
  if(unit.bossShieldHp!=null)return Math.min(amount,unit.bossShieldHp*.25)*bossRecovery(unit,time);
  if(unit.pveTuning==='expedition')return amount*.65;
  return amount;
}

// Damp only the portion above 32 after normalizing for the attacker’s scale.
export function pveMitigation(unit,value){
  return unit.pveTuning&&value>32?32+(value-32)*.35:value;
}

// Give the player an action window after a chain of at most 900 ms.
export function pveStunned(unit,time,tuned){
  if(!tuned||unit.side!==0)return unit.stunUntil>time;
  if(unit.stunUntil>time&&(unit.pveStunGuard??0)<=time){
    unit.pveStunEnd??=time+900;
    unit.stunUntil=Math.min(unit.stunUntil,unit.pveStunEnd);
    if(unit.pveStunEnd>time)return true;
  }
  if(unit.pveStunEnd!=null){
    delete unit.pveStunEnd;
    unit.pveStunGuard=time+1400;
  }
  if(unit.stunUntil>time)unit.stunUntil=0;
  return false;
}
