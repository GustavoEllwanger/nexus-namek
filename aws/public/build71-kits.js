const avShot=(fx,ratio,options={})=>({type:"shot",fx,ratio,range:56,speed:102,radius:1.2,...options});
const avArea=(fx,ratio,radius,options={})=>({type:'area',fx,ratio,radius,...options});
const avGuard=(fx,shield,options={})=>({type:'guard',fx,shield,...options});
export const AVULSOS= {
  av_jolyne:{
    name:'Jolyne Cujoh',group:'JoJo',color:'Verde',role:'Suporte',tier:6,cd:[7,10],
    main:{name:'Stone Free · Rede de Fios',steps:[{type:'wire',fx:'stone',ratio:1.2,range:28,radius:1.5,slow:.36,duration:1.2,delay:.34}]},
    bench:{name:'Stone Free · Fio de Cobertura',steps:[{type:'wire',fx:'stone',ratio:.60,range:21,radius:1.1,slow:.26,duration:.85,delay:.25}]},
    description:'Estende três fios em uma faixa fixa por até 1,2 s. A primeira travessia causa 120% do Ataque e reduz a velocidade em 36%. Banco: fio menor, 60% do Ataque e lentidão de 26%.'
  },
  av_kira:{
    name:'Yoshikage Kira',group:'JoJo',color:'Roxo',role:'Mágico',tier:6,cd:[8,11],
    main:{name:'Killer Queen · Primeira Bomba',steps:[avArea('bomb',1.65,12,{magic:true,lock:true,delay:.62})]},
    bench:{name:'Killer Queen · Detonação de Apoio',steps:[avArea('bomb',.88,8,{magic:true,lock:true,delay:.46})]},
    description:'Marca um ponto fixo e detona após 0,62 s. Quem ficar no raio recebe 165% da Magia. Banco: área menor e 88% da Magia.'
  },
  av_diavolo:{
    name:'Diavolo',group:'JoJo',color:'Vermelho',role:'Combatente',tier:7,cd:[9,12],
    main:{name:'King Crimson · Tempo Apagado',steps:[avGuard('crimson',0,{evade:.72}),{type:'dash',fx:'crimson',ratio:1.65,speed:106,duration:.34,delay:.64}]},
    bench:{name:'Epitaph · Previsão',steps:[avGuard('crimson',0,{evade:.55})]},
    description:'Evita um golpe direto por 0,72 s e investe na direção travada, causando 165% do Ataque no contato. Banco: prevê e evita um golpe direto por 0,55 s.'
  },
  av_valentine:{
    name:'Funny Valentine',group:'JoJo',color:'Dourado',role:'Guardião',tier:8,cd:[10,13],
    main:{name:'D4C · Love Train',steps:[{type:'barrier',fx:'train',radius:10,offset:8,duration:2.4},{...avShot('d4c',1.42,{range:34,speed:114}),delay:.55}]},
    bench:{name:'Love Train · Fenda de Cobertura',steps:[{type:'barrier',fx:'train',radius:7,offset:8,duration:1.8}]},
    description:'Abre uma fenda fixa que desvia o primeiro projétil cuja trajetória a cruza. D4C desfere um golpe de 142% do Ataque após a abertura. Banco: fenda menor, sem ataque.'
  },
  av_sasuke:{
    name:'Sasuke Uchiha',group:'Naruto',color:'Azul',role:'Combatente',tier:8,cd:[8,11],
    main:{name:'Chidori · Investida Relâmpago',steps:[avGuard('ribs',.09),{type:'dash',fx:'chidori',ratio:1.85,speed:118,duration:.36,delay:.42}]},
    bench:{name:'Chidori Senbon',steps:[avShot('chidori',.28,{magic:true,fan:[-.115,0,.115],radius:.8,delay:.32})]},
    description:'As costelas do Susanoo dão escudo de 9% dos PV. Sasuke então investe com Chidori em linha reta e causa 185% do Ataque no contato. Banco: três agulhas de 28% da Magia cada.'
  },
  av_pain:{
    name:'Pain',group:'Naruto',color:'Roxo',role:'Mágico',tier:7,cd:[9,12],
    main:{name:'Shinra Tensei',steps:[avArea('gravity',1.50,17,{magic:true,push:8,delay:.44})]},
    bench:{name:'Banshō Ten’in · Atração',steps:[avArea('gravity',.78,20,{magic:true,push:-6,delay:.39})]},
    description:'Libera uma onda de 150% da Magia centrada na posição de Pain ao disparar e empurra 8 unidades. Banco: pulso de 78% da Magia que atrai 6 unidades.'
  },
  av_obito:{
    name:'Obito Uchiha',group:'Naruto',color:'Laranja',role:'Guardião',tier:7,cd:[10,13],
    main:{name:'Kamui · Distorção Espacial',steps:[avGuard('kamui',0,{evade:.95}),avArea('kamui',1.30,10,{magic:true,lock:true,slow:.32,delay:.59})]},
    bench:{name:'Kamui · Intangibilidade',steps:[avGuard('kamui',0,{evade:.75})]},
    description:'Evita um golpe direto por 0,95 s e abre um vórtice fixo que causa 130% da Magia e reduz a velocidade em 32%. Banco: concede ao ativo intangibilidade contra um golpe direto por 0,75 s.'
  },
  av_mihawk:{
    name:'Dracule Mihawk',group:'One Piece',color:'Preto',role:'Combatente',tier:7,cd:[8,11],
    main:{name:'Yoru · Corte da Lua Negra',steps:[avShot('yoru',1.78,{radius:7.3,range:72,speed:95,delay:.46})]},
    bench:{name:'Yoru · Corte de Intercepção',steps:[avShot('yoru',.95,{radius:4.9,range:50,delay:.33})]},
    description:'Yoru lança uma meia-lua verde larga em linha reta, 178% do Ataque. Banco: corte mais estreito de 95% do Ataque.'
  },
  av_doflamingo:{
    name:'Donquixote Doflamingo',group:'One Piece',color:'Rosa',role:'Suporte',tier:6,cd:[7,10],
    main:{name:'Ito Ito · Goshikito',steps:[avShot('ito',.48,{fan:[-.19,0,.19],range:49,speed:117,slow:.30,delay:.36})]},
    bench:{name:'Ito Ito · Fio de Retenção',steps:[avShot('ito',.72,{range:48,slow:.36,delay:.28})]},
    description:'Lança três feixes de fios, 48% do Ataque por feixe e 30% de lentidão. Banco: um feixe de 72% do Ataque e 36% de lentidão.'
  },
  av_teach:{
    name:'Barba Negra',group:'One Piece',color:'Preto',role:'Mágico',tier:8,cd:[10,13],
    main:{name:'Kurouzu · Ruptura da Gura Gura',steps:[avArea('dark',.76,13,{magic:true,lock:true,push:-7,pullToMark:true,slow:.30,delay:.42}),avArea('quake',1.10,15,{magic:true,lock:true,delay:.84})]},
    bench:{name:'Gura Gura · Tremor de Apoio',steps:[avArea('quake',.92,11,{magic:true,lock:true,delay:.52})]},
    description:'A escuridão puxa para a marca, causa 76% da Magia e aplica lentidão. O tremor acerta na mesma marca após 0,84 s por 110% da Magia. Banco: apenas um tremor menor de 92%.'
  },
  av_cell:{
    name:'Cell',group:'Dragon Ball',color:'Verde',role:'Combatente',tier:7,cd:[8,11],
    main:{name:'Kamehameha Perfeito',steps:[{type:'beam',fx:'cell',ratio:1.77,range:67,radius:2.1,duration:.24,delay:.58}]},
    bench:{name:'Onda de Ki de Apoio',steps:[avShot('cell',.85,{range:50,speed:112,delay:.34})]},
    description:'Carrega e dispara um feixe fixo que causa 177% do Ataque no primeiro contato. Banco: esfera de ki de 85% do Ataque.'
  },
  av_buu:{
    name:'Majin Buu',group:'Dragon Ball',color:'Rosa',role:'Guardião',tier:7,cd:[9,12],
    main:{name:'Regeneração · Esfera de Ki',steps:[avGuard('regen',0,{heal:.11}),avShot('buu',1.52,{magic:true,radius:2.3,speed:72,range:56,delay:.39})]},
    bench:{name:'Majin · Regeneração de Apoio',steps:[avGuard('regen',0,{heal:.08})]},
    description:'Restaura 11% dos PV máximos e dispara uma esfera rosa de 152% da Magia. Banco: restaura 8% dos PV máximos do aliado ativo.'
  },
  av_alphonse:{
    name:'Alphonse Elric',group:'Fullmetal Alchemist',color:'Turquesa',role:'Guardião',tier:5,cd:[8,11],
    main:{name:'Transmutação · Pilar de Pedra',steps:[avGuard('stonewall',.10),avArea('stonewall',1.22,9,{magic:true,lock:true,push:5,pullToMark:true,delay:.54})]},
    bench:{name:'Transmutação · Muralha',steps:[avGuard('stonewall',.08)]},
    description:'Recebe escudo de 10% dos PV e ergue um pilar em um ponto marcado, 122% da Magia e empurrão. Banco: dá ao ativo escudo de 8% dos PV de Alphonse.'
  },
  av_roy:{
    name:'Roy Mustang',group:'Fullmetal Alchemist',color:'Vermelho',role:'Mágico',tier:6,cd:[7,10],
    main:{name:'Alquimia de Fogo · Estalo',steps:[avArea('flame',1.23,11,{magic:true,lock:true,burn:true,delay:.45})]},
    bench:{name:'Alquimia de Fogo · Faísca de Apoio',steps:[avShot('flame',.67,{magic:true,burn:true,range:43,delay:.31})]},
    description:'Um estalo acende o ponto marcado, 123% da Magia, com quatro pulsos de queimadura de 10%. Banco: faísca móvel de 67% da Magia que também queima.'
  }
};

export const AV_BASICS={
  av_kira:{name:'Projeção Explosiva',fx:'bomb',magic:true,ratio:.54,range:44,speed:84,radius:1.15,cd:2.8,delay:.19},
  av_sasuke:{name:'Kusanagi · Corte Rápido',fx:'kusanagi',ratio:.70,range:12,radius:1.9,cd:2.45,delay:.15,melee:true},
  av_pain:{name:'Receptor de Chakra',fx:'receiver',magic:true,ratio:.65,range:57,speed:96,radius:.85,cd:2.65,delay:.21},
  av_mihawk:{name:'Yoru · Corte Rasteiro',fx:'yoru',ratio:.70,range:55,speed:84,radius:4.4,cd:2.7,delay:.22},
  av_teach:{name:'Yami Yami · Esfera Sombria',fx:'dark',magic:true,ratio:.72,range:49,speed:75,radius:1.75,cd:2.9,delay:.24},
  av_cell:{name:'Rajada Rápida de Ki',fx:'cell',ratio:.30,range:51,speed:108,radius:.86,cd:2.5,delay:.18,fan:[-.095,.095]},
  av_roy:{name:'Estalo Rápido',fx:'flame',magic:true,ratio:.62,range:49,speed:101,radius:.98,cd:2.45,delay:.16}
};

export const AV_BARRAGES={
  av_jolyne:{name:'Stone Free · Ora Ora',fx:'stand_stone',ratio:.20,count:7,gap:.072,delay:.14,reach:23,range:17,speed:114,radius:1.05,spread:.11,cd:4.1},
  av_kira:{name:'Killer Queen · Barragem Explosiva',fx:'stand_queen',ratio:.20,count:5,gap:.101,delay:.19,reach:19,range:14,speed:95,radius:1.18,spread:.075,cd:4.9},
  av_diavolo:{name:'King Crimson · Barragem Carmesim',fx:'stand_king',ratio:.20,count:6,gap:.074,delay:.13,reach:21,range:16,speed:129,radius:1.14,spread:.083,cd:3.9},
  av_valentine:{name:'D4C · Barragem Dimensional',fx:'stand_d4c',ratio:.20,count:6,gap:.088,delay:.18,reach:23,range:17,speed:108,radius:1.18,spread:.12,cd:4.5}
};


export const primeKits = {};
export const primePercent = value => Math.round(value*100)+'%';
export function primeDescription(id, kit){
 const format = cfg => {
  const {name,cd,delay,radius,ratio,shield,toll,duration,shieldMultiplier} = cfg;
  const effects = shield ? 'O escudo imediato de '+primePercent(shield)+' da Defesa protege a bola aliada, mesmo se a onda errar.'
   : toll ? 'Ao causar dano aos PV, reduz o dano causado pelo alvo em '+primePercent(toll)+' por '+duration/1000+' s.'
   : 'Causa '+shieldMultiplier.toLocaleString('pt-BR')+'× de dano a escudos comuns e apaga projéteis inimigos dentro da área no impacto.';
  const location = id==='prime_tenchi' ? 'Zona acompanha a bola aliada até a onda.'
   : id==='prime_truth' ? 'Portão fica fixo na posição da bola aliada ao conjurar.'
   : 'Zona fixa na posição do inimigo na conjuração.';
  return name+' · '+primePercent(ratio)+' da Magia · recarga '+cd+' s · preparo '+delay.toLocaleString('pt-BR')+' s · raio '+radius+' u. '+location+' '+effects;
 };
 return 'Campo — '+format(kit.main)+' Banco — '+format(kit.bench);
}

export const PRIME_TIER=10;
// One in ten million recruitable encounters, split evenly between the three characters.
export const PRIME_CHANCE=1e-7;
