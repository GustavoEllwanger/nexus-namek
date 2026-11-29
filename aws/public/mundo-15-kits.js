export const singulars={
 oh_jotaro:{name:'Jotaro Over Heaven',color:'Dourado',role:'Combatente',main:'Veredito do Tempo · Barragem Muda',bench:'Punho de Intervenção',cd:[10,8],description:'O relógio trava o alvo por 1 s se ele estiver no círculo. Star Platinum OH dispara seis punhos de 24% do Ataque com mira independente. Se algum acertar, o tempo libera um golpe final de 60%. Banco · um punho de 115%.'},
 oh_mori:{name:'Jin Mori Nirvana',color:'Turquesa',role:'Combatente',main:'Três Passos do Nirvana',bench:'Extensão do Yeoui',cd:[9,8],description:'Dois avanços com chutes de 48% do Ataque. Em seguida, Yeoui varre um arco de 34 unidades por 140%. Banco · uma estocada de 40 unidades por 125%.'},
 oh_aizen:{name:'Aizen Transcendente',color:'Roxo',role:'Mágico',main:'Prisão do Hōgyoku',bench:'Miragem Residual',cd:[12,9],description:'Seis lâminas cercam a posição do oponente. Quatro pulsos atraem e causam 65%, 75%, 85% e 95% da Magia dentro da prisão. Banco · dois pulsos de 48% e 58%. Básico · fragmento de 45% da Magia.'}
};
export const TOKYO_KITS = {
  tg_touka: {
    name:'Touka Kirishima', role:'Mágico', color:'Azul', tier:3,
    main:'Ukaku · Leque de Cristais', bench:'Fragmento de Cobertura', cd:[6,9], stats:[2200,460,525,210,250,110],
    field:'Dispara cinco cristais em leque na direção atual do inimigo. Cada cristal causa 36% da Magia, com até três acertos por leque (108% no total). Básico: um cristal de 60% da Magia.',
    support:'Um cristal mais rápido, de 80% da Magia. Pode errar.',
    palette:['#fa4cae','#fff1fb','#5c1b64']
  },
  tg_rize: {
    name:'Rize Kamishiro', role:'Suporte', color:'Roxo', tier:4,
    main:'Rinkaku · Cerco Carmesim', bench:'Estaca de Contenção', cd:[8,11], stats:[2450,495,550,235,255,102],
    field:'O círculo acompanha o alvo nos primeiros 0,27 s e então fica fixo. Após mais 0,38 s, os tentáculos causam 115% da Magia e imobilizam por 0,75 s quem estiver na área.',
    support:'Círculo menor. Fixa após 0,18 s e fecha 0,30 s depois. Causa 65% da Magia e imobiliza por 0,5 s.',
    palette:['#e25289','#ffc6db','#55112d']
  },
  tg_juuzou: {
    name:'Juuzou Suzuya', role:'Combatente', color:'Amarelo', tier:5,
    main:'13’s Jason · Ceifa em Investida', bench:'Scorpion · Faca de Apoio', cd:[7,10], stats:[2500,575,480,225,220,120],
    field:'Mira no início da carga e investe em linha reta. A primeira colisão causa 150% do Ataque e abre um ferimento: três pulsos de 12% do Ataque, a cada 0,55 s.',
    support:'Arremessa uma faca de 65% do Ataque. Se acertar, aplica dois pulsos de ferimento de 10%, a cada 0,55 s.',
    palette:['#c47aff','#f9e8ff','#481d7d']
  },
  tg_kaneki: {
    name:'Ken Kaneki', role:'Combatente', color:'Vermelho', tier:6,
    main:'Rinkaku · Presas e Regeneração', bench:'Rebote do Rinkaku', cd:[8,11], stats:[2800,625,520,260,245,108],
    field:'Dispara dois rasantes de tentáculos em sequência, cada um com mira própria. Cada rasante que acertar causa 80% do Ataque e recupera 5% dos PV máximos de Kaneki.',
    support:'Um rasante de 75% do Ataque. Se acertar, recupera 5% dos PV máximos do aliado ativo.',
    palette:['#ff3e5e','#ffd5cb','#64061f']
  },
  tg_arima: {
    name:'Kishou Arima', role:'Combatente', color:'Branco', tier:7,
    main:'IXA · Estocada / Narukami', bench:'Narukami · Descarga de Apoio', cd:[9,12], stats:[2800,670,620,285,280,112],
    field:'IXA estoca à curta distância e causa 105% do Ataque. Depois, Narukami ocupa uma faixa fixa por 0,19 s e acerta uma vez. Causa 110% da Magia, ou 140% se IXA acertou, e atordoa por 0,45 s.',
    support:'Narukami causa 70% da Magia e atordoa por 0,45 s.',
    palette:['#ffe873','#ffffe1','#98732c']
  },
  tg_eto: {
    name:'Eto Yoshimura', role:'Guardião', color:'Preto', tier:8,
    main:'Coruja de Um Olho · Ruptura Kakuja', bench:'Carapaça da Coruja', cd:[10,13], stats:[3250,695,610,330,300,97],
    field:'Ergue um escudo de 22% dos próprios PV máximos e depois golpeia um setor à frente. O corte causa 145% do Ataque e aplica quatro pulsos de 10% do Ataque, a cada 0,60 s.',
    support:'Ergue no aliado um escudo de 16% dos PV máximos de Eto. Em ambas as posições, prevalece o maior escudo.',
    palette:['#f44b56','#fff1e8','#6d112e']
  }
};

