export const slayerKits={
  slayer_yoriichi:{
    name:'Décima Terceira Forma',assist:'Corte da Alvorada',
    main:{wind:.33,cd:8,ratio:1.10,sequence:[1.10,.78,.78],angles:[0,-5,5],gap:.12,pierce:.30,range:54,speed:118,radius:2.7},
    bench:{wind:.24,cd:12,ratio:1.25,pierce:.35,range:47,speed:113,radius:2.45}
  },
  slayer_muzan:{
    name:'Flagelos do Progenitor',assist:'Transfusão do Progenitor',
    main:{wind:.31,cd:8,ratio:.92,sequence:[.92,.92],angles:[-6,6],gap:.15,leech:.35,range:43,speed:102,radius:3.3},
    bench:{wind:.27,cd:12,ratio:.95,heal:1,range:37,speed:95,radius:2.7}
  },
  slayer_kokushibo:{
    name:'Luas da Noite Eterna',assist:'Lua Minguante',stat:'magic',
    main:{wind:.35,cd:9,ratio:.70,sequence:[.70,.70,.70],angles:[0,-10,10],gap:.10,range:51,speed:103,radius:2.65,dot:[.12,.55,3]},
    bench:{wind:.26,cd:12,ratio:.65,sequence:[.65,.65],angles:[-7,7],gap:.08,range:43,speed:98,radius:2.35}
  },
  slayer_tanjiro:{
    name:'Dança do Deus do Fogo',assist:'Arco das Brasas',
    main:{wind:.32,cd:9,ratio:1.55,range:47,speed:91,radius:3,dot:[.12,.5,4]},
    bench:{wind:.23,cd:13,ratio:.82,range:39,speed:88,radius:2.2,dot:[.08,.5,3]}
  },
  slayer_zenitsu:{
    name:'Trovão e Relâmpago',assist:'Rastro do Trovão',
    main:{wind:.24,cd:7,ratio:1.45,speed:151,duration:.30,stun:320},
    bench:{wind:.18,cd:11,ratio:.90,range:48,speed:120,radius:1.8}
  },
  slayer_inosuke:{
    name:'Presas da Fera',assist:'Corte em X',
    main:{wind:.25,cd:7,ratio:.71,range:34,speed:92,radius:2.25,dot:[.10,.55,3],gap:.10,spread:6},
    bench:{wind:.21,cd:10,ratio:.40,range:28,speed:99,radius:2.2,gap:.05,spread:6}
  }
};

export const chainsawKits={
  csm_makima:{
    main:{name:'Bang!',wind:.30,cd:9,ratio:1.35,magic:true,follow:true,charge:'makima_pressao',art:'makima_bang',impact:'makima_ruptura'},
    bench:{name:'Selo de Controle',wind:.42,cd:13,ratio:.75,magic:true,slow:true,area:'selo',radius:10,warning:'makima_selo',impact:'makima_ruptura'}},
  csm_aki:{
    main:{name:'Kon',wind:.45,cd:8,ratio:1.55,stun:280,area:'raposa',radius:10,warning:'aki_aviso_raposa',impact:'aki_contato'},
    bench:{name:'Visão do Futuro',wind:0,cd:12,ward:true}},
  csm_pistola:{
    main:{name:'Salva do Pânico',wind:.28,cd:9,ratio:.48,angles:[-8,-4,0,4,8],gap:.085,charge:'pistola_preparo',art:'pistola_pulso',impact:'pistola_impacto'},
    bench:{name:'Eco Balístico',wind:.24,cd:12,ratio:.40,angles:[-4,0,4],gap:.10,charge:'pistola_preparo',art:'pistola_suporte',impact:'pistola_impacto'}},
  csm_denji:{
    main:{name:'Corte da Motosserra',wind:.25,cd:8,ratio:1.45,dash:true,bleed:true,leech:.25,charge:'denji_preparo',art:'denji_serra',impact:'denji_contato'},
    bench:{name:'Arco da Serra',wind:.22,cd:12,ratio:.9,charge:'denji_preparo',art:'denji_serra',impact:'denji_contato'}},
  csm_power:{
    main:{name:'Martelo de Sangue',wind:.44,cd:7,ratio:1.4,area:'power',radius:9,warning:'power_aviso',impact:'power_contato'},
    bench:{name:'Lança de Sangue',wind:.24,cd:11,ratio:.85,art:'power_lanca',impact:'power_contato'}},
  csm_kobeni:{
    main:{name:'Reflexo de Sobrevivência',wind:.16,cd:7,ratio:1.15,evasion:true,dash:true,charge:'kobeni_rastro',art:'kobeni_rastro',impact:'kobeni_contato'},
    bench:{name:'Intervenção Relâmpago',wind:.20,cd:10,ratio:.70,art:'kobeni_rastro',impact:'kobeni_contato'}},
  world_escuridao:{
    main:{name:'Mãos da Escuridão',wind:.60,cd:9,ratio:1.50,magic:true,area:'escuridao',radius:9,warning:'escuridao_aviso',impact:'escuridao_contato'}}
};

export const FATE_KITS={
 fate_saber:{
  main:{name:'Excalibur',cd:10,wind:.52,charge:'saber_carga',shot:'saber_excalibur',ratio:2.2,range:76,speed:133,radius:2.1,width:29},
  bench:{name:'Avalon',cd:13,ward:'saber_avalon',duration:2.6}},
 fate_archer:{
  main:{name:'Projeção',cd:8,wind:.24,charge:'archer_projecao',shot:'archer_caladbolg',ratio:1.48,range:65,speed:121,width:19,branch:true},
  bench:{name:'Rho Aias',cd:11,ward:'archer_rho_aias',duration:2.4,projectile:true}},
 fate_rin:{
  main:{name:'Campo de Gemas',cd:8,traps:true},
  bench:{name:'Rubi de Apoio',cd:11,wind:.20,shot:'rin_gema',ratio:.95,magic:true,range:53,width:14},
  basic:{shot:'rin_gema',ratio:1,magic:true,range:54,width:9}},
 fate_lancer:{
  main:{name:'Gáe Bolg',cd:7,wind:.24,charge:'lancer_carga',dash:'lancer_lanca',ratio:1.55,speed:113,duration:.29,boost:true},
  bench:{name:'Lança Carmesim',cd:10,wind:.24,charge:'lancer_carga',shot:'lancer_lanca',ratio:.95,range:58,speed:125,width:19}},
 fate_rider:{
  main:{name:'Olhos Místicos e Bellerophon',cd:10,wind:.20,charge:'rider_carga',gaze:true,slow:.35,ratio:.80,magic:true,
    follow:{dash:'rider_bellerophon',ratio:1.15,speed:105,duration:.35}},
  bench:{name:'Olhos Místicos',cd:12,wind:.20,charge:'rider_carga',gaze:true,slow:.25,ratio:.65,magic:true}},
 fate_gilgamesh:{
  main:{name:'Gate of Babylon',cd:10,portals:[-12,-4,4,12],offset:5,wind:.46,shot:'gil_espada',ratio:.62,magic:true,range:74,speed:120,width:19},
  bench:{name:'Tesouro Real',cd:13,portals:[-7,7],offset:-6,wind:.46,shot:'gil_espada',ratio:.70,magic:true,range:74,speed:120,width:19},
  basic:{shot:'gil_espada',ratio:1,magic:true,range:54,width:9}},
};

export const OVERLORD_KITS={
 ov_ainz:{
  main:{name:'Fallen Down',cd:12,wind:.78,area:'circle',radius:14,warning:'ainz_selo',burst:'ainz_coluna',ratio:2.30,magic:true},
  bench:{name:'Grasp Heart',cd:13,wind:.42,area:'circle',radius:8,burst:'ainz_mao',ratio:1,magic:true,stun:280},
  basic:{art:'ainz_dardo',ratio:1,magic:true,range:53,speed:96,width:11}},
 ov_albedo:{
  main:{name:'Guarda de Nazarick',cd:9,ward:1.50,duration:2.4,counter:true},
  bench:{name:'Guarda de Nazarick',cd:12,ward:1.20,duration:2.1}},
 ov_shalltear:{
  main:{name:'Spuit Lance',cd:8,wind:.25,charge:'shalltear_carga',dash:true,art:'shalltear_lanca',ratio:1.65,leech:.35},
  bench:{name:'Eco da Spuit Lance',cd:12,wind:.21,charge:'shalltear_carga',art:'shalltear_lanca',ratio:.92,range:48,speed:120,width:17,allyLeech:.25}},
 ov_cocytus:{
  main:{name:'God Slaying Emperor Blade',cd:8,wind:.32,charge:'cocytus_carga',art:'cocytus_corte',ratio:1.55,range:48,speed:101,width:23,slow:.30},
  bench:{name:'Frost Aura',cd:11,wind:.22,charge:'cocytus_carga',area:'aura',radius:12,burst:'cocytus_geada',ratio:.75,magic:true,slow:.30}},
 ov_demiurge:{
  main:{name:'Hellfire Wall',cd:9,wind:.48,area:'wall',radius:3.5,halfLength:21,charge:'demiurge_carga',burst:'demiurge_muralha',ratio:1.18,magic:true,dot:[.14,3]},
  bench:{name:'Hell Flame',cd:12,wind:.25,charge:'demiurge_carga',art:'demiurge_chama',ratio:.85,magic:true,range:52,speed:97,width:15,dot:[.10,2]},
  basic:{art:'demiurge_chama',ratio:1,magic:true,range:54,speed:96,width:9}},
 ov_aura:{
  main:{name:'Comando de Fen',cd:8,wind:.20,charge:'aura_comando',art:'aura_fen',ratio:1.40,range:58,speed:115,radius:2.4,width:18},
  bench:{name:'Comando de Fen',cd:11,wind:.20,charge:'aura_comando',art:'aura_fen',ratio:.90,range:50,speed:112,radius:2.2,width:15,boost:true}},
};

export const AV_KITS={
 av_jinwoo:{
  main:{name:'Erga-se · Exército das Sombras',wind:.32,cd:10,charge:'jinwoo_sombra',shot:'jinwoo_igris',ratio:1.45,range:55,speed:104,radius:2.8,army:true},
  bench:{name:'Beru · Guarda das Sombras',wind:.20,cd:12,ward:1.15,duration:2.6,wardArt:'jinwoo_guarda',
   counter:{wait:.18,charge:'jinwoo_sombra',shot:'jinwoo_beru',ratio:1.05,range:51,speed:118,radius:2.5}}},
 av_itachi:{
  main:{name:'Amaterasu',wind:.43,cd:10,shape:'circle',radius:11,charge:'itachi_sharingan',burst:'itachi_amaterasu',ratio:1,magic:true,dot:['itachi_chamas',.22,.55,4]},
  bench:{name:'Espelho de Yata',wind:.15,cd:13,ward:1.20,duration:2.4,wardArt:'itachi_yata'},
  basic:{shot:'itachi_shuriken',ratio:1,magic:true,range:51,speed:109,radius:1.1}},
 av_lelouch:{
  main:{name:'Geass · Obediência Absoluta',wind:.30,cd:11,charge:'lelouch_geass',shot:'lelouch_ordem',ratio:0,magic:true,range:47,speed:124,radius:1.6,stun:650,exposure:2700},
  bench:{name:'Ordem de Zero',wind:.18,cd:12,boost:3000,boostArt:'lelouch_comando'}},
 av_kurumi:{
  main:{name:'Zafkiel · Ciclo Temporal',wind:.38,cd:11,charge:'kurumi_relogio',shot:'kurumi_zayin',ratio:1.35,magic:true,range:55,speed:120,radius:1.6,stun:620,freezeArt:'kurumi_parado',volley:true,
   rewind:{delay:2.65,ratio:.65,cap:.22,position:true,rush:.38,rushFor:2.65}},
  bench:{name:'Zafkiel · Dalet',wind:.23,cd:12,charge:'kurumi_relogio',rewind:{delay:2.05,ratio:.75,cap:.24,rush:.20,rushFor:2.05}},
  basic:{shot:'kurumi_disparo',ratio:1,magic:true,range:54,speed:106,radius:1.15}},
 av_esdeath:{
  main:{name:'Mahapadma · Prisão de Gelo',wind:.52,cd:12,shape:'circle',radius:17,charge:'esdeath_geada',burst:'esdeath_mahapadma',ratio:1.10,magic:true,stun:820,freezeArt:'esdeath_congelado',
   iceField:{hold:.82,release:1.10,ratio:1.25}},
  bench:{name:'Armadilha Glacial',wind:.24,cd:11,radius:9,charge:'esdeath_geada',trap:2.6,
   trapHit:{ratio:1.20,magic:true,slow:1600,slowFactor:.35}},
  basic:{shot:'esdeath_lanca',ratio:1,magic:true,range:49,speed:102,radius:1.15}},
 av_akame:{
  main:{name:'Murasame · Corte da Maldição',wind:.23,cd:8,charge:'akame_preparo',dash:true,shot:'akame_corte',ratio:1.50,speed:148,duration:.31,dot:['akame_maldicao',.15,.5,3]},
  bench:{name:'Murasame · Corte de Apoio',wind:.2,cd:11,charge:'akame_preparo',shot:'akame_corte',ratio:.90,range:44,speed:115,radius:1.75,dot:['akame_maldicao',.10,.5,2]}},
 av_yuji:{
  main:{name:'Sangue Perfurante · Black Flash',wind:.35,cd:9,charge:'yuji_compressao',shot:'yuji_sangue',ratio:1.80,range:65,speed:158,radius:1.15,blackFlash:true},
  bench:{name:'Desmantelar · Corte Duplo',wind:.30,cd:11,shape:'circle',radius:10,burst:'yuji_desmantelar',ratio:1.10,pulse:{wait:.28,shape:'circle',radius:10,burst:'yuji_segundo_corte',ratio:.90}}},
 av_geralt:{
  main:{name:'Igni',wind:.3,cd:8,shape:'sector',radius:26,half:.384,charge:'geralt_sinal',burst:'geralt_igni',ratio:1.55,magic:true,dot:['geralt_brasas',.15,.55,3]},
  bench:{name:'Quen',wind:.15,cd:12,ward:1.45,duration:2.5,wardArt:'geralt_quen'}},
 av_baki:{
  main:{name:'Cockroach Dash',wind:.13,cd:7,charge:'baki_preparo',shot:'baki_rastro',dash:true,ratio:1.50,speed:165,duration:.27,rush:1000},
  bench:{name:'Eco do Cockroach Dash',wind:.19,cd:10,charge:'baki_preparo',shot:'baki_rastro',ratio:.85,range:38,speed:140,radius:1.65}},
 av_yujiro:{
  main:{name:'Costas Demoníacas · Golpe do Ogro',wind:.31,cd:9,charge:'yujiro_costas',shot:'yujiro_onda',ratio:1.75,range:43,speed:126,radius:2.1,pierce:.35},
  bench:{name:'Intimidação do Ogro',wind:.25,cd:11,shape:'self',radius:12,charge:'yujiro_costas',burst:'yujiro_pressao',ratio:0,stun:350}},
 av_pickle:{
  main:{name:'Investida Primitiva',wind:.27,cd:8,charge:'pickle_preparo',dash:true,shot:'pickle_rastro',ratio:1.65,speed:139,duration:.34,stun:450,ward:.70,wardArt:'pickle_guarda',wardTime:1.2},
  bench:{name:'Guarda Primitiva',wind:.15,cd:12,ward:1.35,duration:2,wardArt:'pickle_guarda',counter:{wait:.20,shape:'self',radius:11,burst:'pickle_tremor',ratio:.75}}},
};
AV_KITS.av_atem={basic:{shot:'atem_carta',ratio:1,magic:true,range:50,speed:105,radius:1.1}};
