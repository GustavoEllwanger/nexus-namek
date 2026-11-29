# Proposta: eventos com escolha na exploração

Proposta para o endgame do Alca RNG. A Build 69 inclui este documento para revisão. Os eventos ainda dependem de aprovação e implementação.

**Proposta:** durante a exploração, aparecem eventos curtos (baú, mercador, portal, chefe secreto) que pedem uma escolha do jogador em até 3 minutos. Quem está presente e decide ganha recompensas extras, limitadas por dia; quem está AFK não perde nada do que ganha hoje, só deixa de ganhar o bônus.

O objetivo é que jogar ativamente no endgame renda mais do que deixar o jogo aberto, sem virar um clicker e sem confiar no navegador. Os eventos são sorteados e resolvidos no servidor, com a mesma seed das lutas, e usam o motor de combate e as moedas que o jogo já tem.

## O problema

No endgame, o conteúdo que pede o jogador cabe em poucos minutos por dia, e o resto do tempo jogar ativamente rende o mesmo que deixar o jogo aberto.

| Atividade ativa | Limite (Build 68) |
| --- | --- |
| Raid diária | 3 tentativas por dia |
| Arena ranqueada | 5 lutas por dia |
| Torre semanal | 15 andares por semana |
| Torre infinita | até o andar 30 |
| Chefe mundial | acúmulo semanal do dano da raid |
| Mercado de ouro | itens com limite por semana |

Fora disso, sobra a exploração automática. Ela rende igual com o jogador olhando ou não: o servidor simula as lutas no mesmo ritmo, e a recuperação offline cobre até 12 h (teto de 2.400 encontros). Não há nada na exploração que recompense estar presente, então o jogador organiza a equipe e sai.

## Princípios

1. **Decisão, não clique.** Cada evento pede uma escolha com troca real (risco ou recompensa, ouro agora ou item depois). Clicar rápido não dá vantagem.
2. **O servidor decide tudo.** A luta já é calculada no servidor quando começa, e o navegador só mostra o replay. Os eventos seguem a mesma regra: o servidor sorteia, guarda e resolve; o navegador só envia a escolha.
3. **Sorteio pela seed.** O evento usa o gerador ChaCha20 da campanha (`rng(state.seed, …)`) com um contador próprio. O navegador nunca recebe a seed, então não dá para prever ou repetir sorteios.
4. **AFK não pega, mas não perde.** Eventos só surgem quando o servidor sabe que o jogador está com a aba visível e interagiu há pouco. A exploração AFK continua rendendo exatamente o que rende hoje.
5. **Economia com teto.** Cada tipo de evento tem limite por dia, e as recompensas usam as moedas e itens que já existem, com valores ancorados no que o jogador ganha por hora.

## Os eventos

Cinco eventos, todos com uma escolha que pesa. **G** = ouro de uma vitória comum na área atual (`battle.goldReward`), para a recompensa acompanhar a progressão; no mundo 10 com Ritmo máximo, G ≈ 330.

| Evento | Escolha | Recompensa | Limite por dia |
| --- | --- | --- | --- |
| Baú misterioso | Abrir agora **ou** enfrentar o guardião do baú | Abrir: 15 G. Guardião vencido: 40 G e 30% de chance de 1 Essência de Despertar. Derrota: nada, e a equipe entra em recuperação | 6 |
| Mercador viajante | Comprar 1 de 3 itens do mercado de ouro com 30% de desconto, fora do limite semanal, **ou** pechinchar (metade do preço ou o mercador vai embora, 50% cada) | O item escolhido | 3 |
| Portal dimensional | Até 3 lutas seguidas contra inimigos do mundo seguinte; depois de cada vitória, **parar** (leva o acumulado) ou **continuar** (perde tudo se perder) | 10 G, 25 G e 60 G acumulados; a 3ª vitória dá 1 token de reroll | 2 |
| Chefe secreto | Enfrentar agora com a formação atual **ou** deixar passar | Vitória: 50 G e 1 token de reroll | 1 |
| Santuário | Escolher 1 de 3 bênçãos para os próximos 30 encontros: +25% de ouro, +25% de XP ou +50% de chance de recruta | A bênção escolhida | 2 |

- **Baú, portal e chefe secreto** usam o motor de combate atual (`makeBattle`/`Combate`). O guardião e o chefe secreto são o elite e o chefe do mundo atual com atributos ajustados; o portal usa as áreas do mundo seguinte.
- **Tokens de reroll** vêm de no máximo 3 eventos por dia (portal e chefe secreto). Hoje um token custa 150.000 de ouro no mercado, então esse é o ponto de equilíbrio mais sensível.
- **O Santuário** é o evento que mais pede presença: a bênção vale para os encontros seguintes, então rende mais para quem continua jogando.

## Para o jogador

O evento aparece na própria arena, entre dois encontros, e não interrompe a exploração.

1. Ao fim de uma luta, surge um cartão sobre a arena ("Um mercador viajante apareceu") com as opções e uma contagem de **3 minutos**.
2. A exploração segue normalmente enquanto o cartão está aberto. Se o jogador estiver em outra aba do jogo, um selo no menu Exploração avisa.
3. O jogador escolhe. Escolhas que levam a uma luta (guardião, portal, chefe secreto) entram como o próximo encontro, com o replay normal.
4. O resultado aparece no mesmo cartão e entra no registro de "Últimos encontros".
5. Se o tempo acabar, o cartão some com "O mercador foi embora". Não há penalidade.

Um evento por vez, e no máximo um a cada 10 encontros. Na tela de Exploração, uma linha mostra quantos eventos de cada tipo ainda podem aparecer hoje, para o jogador saber que vale ficar.

## Como funciona por dentro

Tudo fica no `game.js` (e na cópia embutida no `_worker.js`) e no `sync()` do servidor; o navegador só mostra o cartão e envia a escolha.

- **Estado:** `state.event = {id, kind, offeredAt, expiresAt, options}` e `state.eventDay = {day, counts}`, com o dia do `dailyCycle` que o jogo já usa (reinicia ao meio-dia de Brasília).
- **Quando surge:** uma função nova, `offerEvent(state, now, presente)`, roda no `sync()` **depois** do `advanceWithPresence`. Ela só sorteia se a aba foi reportada como visível e a observação está dentro do limite de 30 s já usado pelo servidor (`observationAge`), se não é um lote da recuperação offline, se não há evento aberto, se já se passaram 10 encontros desde o último e se o limite diário daquele tipo não foi atingido. Como o sorteio fica fora do `advance`, a recuperação offline nunca cria eventos.
- **Sorteio:** `rng(state.seed, OFFSET + state.eventIndex++)`, um contador separado do das lutas, para não mudar nenhum resultado de combate existente.
- **Escolha:** uma ação nova em `applyGameAction`, `{type:'event', id, choice}`. A ação confere o ID, o prazo e a opção. O servidor grava a resolução e a recompensa na mesma atualização do save, usando a revisão da campanha para impedir resgates duplicados em abas concorrentes. A resposta de uma repetição deve preservar o resultado que já foi gravado.
- **Lutas do evento:** seguem o mesmo caminho da torre, que já enfileira uma luta especial (`state.towerQueued`). Um `state.eventBattle` agenda o encontro para depois da luta em andamento e de uma tentativa de Torre já enfileirada. Uma etapa aceita preserva o adversário e a recompensa definidos na oferta. A próxima escolha do portal só fica disponível após a apuração da etapa anterior.
- **Bênção do Santuário:** `state.blessing = {kind, remaining: 30}`. O `makeBattle` aplica o bônus e o `settle` desconta 1 por encontro, inclusive offline (é uma recompensa já conquistada).
- **Prazo:** o `sync()` apaga o evento vencido (`now >= expiresAt`).
- **Jogo solo (HTML local):** o mesmo `offerEvent` roda no navegador, usando a observação local que o modo solo já registra.

![Ciclo de vida de um evento: sorteio, escolha e prazo](img/eventos-ciclo.png)

O sorteio só acontece no `sync()` com o jogador presente; qualquer que seja a escolha, ou se o prazo acabar, a exploração continua sem pausa.

## Balanceamento inicial

Com todos os limites usados, os eventos rendem no fim da campanha cerca de **2 h de exploração em ouro** e **até 3 tokens de reroll por dia**. Os limites somam 14 eventos por dia. O tempo para atingir todos depende do Ritmo, do sorteio e da distribuição dos tipos.

| Evento | Máximo por dia (mundo 10, G ≈ 330) |
| --- | --- |
| Baú misterioso | 240 G ≈ 79 mil de ouro + até 6 Essências (30% cada) |
| Mercador viajante | 3 itens com 30% a 50% de desconto (≈ 36 mil a 60 mil poupados por item) |
| Portal dimensional | 190 G ≈ 63 mil de ouro + 2 tokens |
| Chefe secreto | 50 G ≈ 16 mil de ouro + 1 token |
| Santuário | 60 encontros com +25% de ouro ou XP, ou +50% de chance de recruta |

Para comparar: hoje a exploração no fim da campanha rende cerca de 95 mil de ouro por hora, e um token custa 150 mil no mercado. As 3 tentativas diárias da raid já dão 3 tokens.

- **O ponto mais sensível são os tokens:** 3 por dia dobram a oferta atual. Se pesar demais, o portal pode dar Essência em vez de token.
- **Frequência:** depois do intervalo de 10 encontros, 15% de chance por encontro, o que dá um evento a cada 15 ou 20 encontros (de 3 a 6 minutos, conforme o Ritmo).
- **Escala:** tudo em G acompanha mundo, área e upgrades sem precisar de tabela por mundo.

## Plano em PRs pequenas

Cada etapa entra sozinha, com testes, e o jogo continua funcionando entre elas.

1. **Base e eventos sem luta.** `state.event`, `offerEvent` no `sync()`, a ação `event`, o prazo, o limite diário e o cartão na arena. Entram o Baú (só "abrir") e o Mercador. Testes: não surge na recuperação offline, não surge sem presença, respeita o limite, a escolha não pode ser repetida e as lutas existentes não mudam.
2. **Lutas de evento.** A fila `state.eventBattle` no `advance`, o guardião do Baú e o Chefe secreto.
3. **Portal dimensional.** A sequência de até 3 lutas com "parar ou continuar".
4. **Santuário.** A bênção com contagem de encontros, aplicada no `makeBattle` e descontada no `settle`.
5. **Ajuste fino.** Contadores para as métricas abaixo e revisão dos valores com dados reais.

As etapas 1 e 2 entregam as primeiras escolhas da exploração. Os limites de ouro e itens precisam ser medidos com o Ritmo da Build 69 antes do lançamento.

## Como medir, riscos e decisões

**Sucesso** = mais tempo com a aba visível no endgame (o `play_ms` que o servidor já mede) e uma fatia pequena e estável da economia vindo dos eventos.

- Eventos oferecidos, aceitos e expirados por tipo e por dia.
- Ouro e tokens vindos de eventos em relação ao total ganho.
- `play_ms` por dia dos jogadores no mundo 10 ou além, antes e depois.

**Riscos**

- **Script fingindo presença.** Um script pode mandar `visible` e escolher sozinho. Os limites diários definem o ganho máximo, e o limite de requisições da API reduz o volume, e o teto diário limita a emissão de recompensas. O sinal de atividade é informado pelo cliente.
- **Inflação de tokens.** Monitorar logo na primeira semana; o ajuste mais simples é trocar token por Essência no portal.
- **Poluição visual.** Um evento por vez e cartão pequeno sobre a arena.

**Decisões para o Tydas**

- [ ] Aprovar os 5 eventos ou começar só por Baú e Mercador
- [ ] Prazo de 3 minutos para decidir
- [ ] Tokens por evento (até 3 por dia) ou trocar por Essência
- [ ] Arte: cartão só com texto no começo, ou um sprite por evento
