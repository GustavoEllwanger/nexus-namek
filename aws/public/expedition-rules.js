const MULTIPLIERS = [
  1.4,1.8,2.2,2.65,3.1,3.55,4,4.6,5.25,6.1,
  6.95,7.8,8.65,9.65,10.6,11.9,13.2,14.5,16.2,18,
  18.7,19.4,20.1,20.8,21.5,22.2,22.9,23.6,24.3,25,
  25.7,26.4,27.1,27.8,28.5,29.2,29.9,30.6,31.3,32,
  32.8,33.6,34.4,35.2,36,36.8,37.6,38.4,39.2,40,
];
export const FLOORS=MULTIPLIERS.length;
export const LEVEL_UNLOCK=9;
export const ATTEMPTS=5;
export const CAMP_INTERVAL=5;
export const PASSIVE_HEAL=.12;
export const CAMP_HEAL=.55;
export const CAMP_REVIVE=.35;
export const DIFFICULTIES=Object.freeze({
  treino:{name:'Treino',power:.62,luck:.65},
  leve:{name:'Leve',power:.80,luck:.85},
  padrao:{name:'Padrão',power:1,luck:1},
  dificil:{name:'Difícil',power:1.12,luck:1.4},
  extrema:{name:'Extrema',power:1.27,luck:1.85},
});

export function luckMultiplier(floor,difficulty){return 1+(MULTIPLIERS[floor-1]*DIFFICULTIES[difficulty].luck-1)*.45;}

export function applyExpeditionHealth(match,left){
  for(const [i,fighter] of match.sides[0].team.entries()){
    fighter.hp=fighter.maxHp*left[i].initialHpRatio;
  }
  return match;
}

export function expeditionOutcome(match){
  const enemy=match.sides[1];
  return enemy.slot===enemy.team.length||enemy.team.some(unit=>unit.bossShieldHp!=null)?match.result:'Derrota';
}
