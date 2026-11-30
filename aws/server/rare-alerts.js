const RETRY_MS=30000;
const SEND_EVERY_MS=3000;
const oddsNumber=new Intl.NumberFormat('pt-BR');
const mysteriousCaptures={
  prime_tenchi:[
    'Uma figura branca surgiu. Por um instante, até o tempo pareceu esperar por ela.',
    '“Pode descansar. Eu estou aqui.”',
  ],
  prime_truth:[
    'No vazio, só se via um sorriso. Do outro lado, alguém esperava o preço da passagem.',
    '“Você já sabe o que precisa deixar para trás.”',
  ],
  prime_zeno:[
    'Uma voz pequena ecoou no silêncio. Quando ela se calou, uma estrela já não estava lá.',
    '“Pronto! Podemos brincar agora?”',
  ],
};
const unknownCapture=['O mundo ficou em silêncio por um instante. Alguém respondeu do outro lado.','“Você me encontrou.”'];

export function readRareAlertConfig(env){
  const address=env.ALCA_DISCORD_RARE_WEBHOOK;
  const role=env.ALCA_DISCORD_RARE_ROLE_ID;
  if(!address&&!role)return null;
  try{
    const url=new URL(address);
    if(url.origin!=='https://discord.com'||url.username||url.password||
      !/^\/api(?:\/v\d+)?\/webhooks\/\d{17,20}\/[A-Za-z0-9_-]+$/.test(url.pathname)||
      !/^\d{17,20}$/.test(role??''))return null;
    const thread=url.searchParams.get('thread_id');
    if(thread!==null&&!/^\d{17,20}$/.test(thread))return null;
    url.search='?wait=true';
    if(thread)url.searchParams.set('thread_id',thread);
    url.hash='';
    return {url,role};
  }catch{return null;}
}

function text(value){
  return value.replace(/[\\`*_~|<>@\[\]\r\n]/g,' ').trim();
}

function captureLabel({tier,kind,name,rarity,shiny,odds}){
  if(tier===10)return (mysteriousCaptures[kind]??unknownCapture).join('\n');
  if(tier===9)return 'Personagem de raridade ???';
  const threshold=Number.isFinite(odds)&&odds>3_000_000?' · 1 em '+oddsNumber.format(odds):'';
  return text(name)+(shiny?' · Shiny':'')+' · '+(rarity??'Transcendente')+threshold;
}

function payload(role,rows){
  const title=rows.length===1?'Captura rara':'Capturas raras';
  const lines=rows.slice(0,8).map(({label})=>'• '+label);
  if(rows.length>lines.length)lines.push('• +'+(rows.length-lines.length)+' captura(s)');
  return {
    content:'<@&'+role+'> '+(rows[0].label.includes('\n')
      ?rows[0].label:'**'+title+' de '+text(rows[0].player_name)+'**\n'+lines.join('\n')),
    allowed_mentions:{parse:[],roles:[role],users:[]}
  };
}

export function createRareAlerts(db,config,{send=fetch,now=Date.now,log=console.error}={}){
  db.prepare(`CREATE TABLE IF NOT EXISTS alca_rare_alerts (
    player TEXT NOT NULL, uid TEXT NOT NULL, player_name TEXT NOT NULL,
    label TEXT NOT NULL, ready INTEGER NOT NULL,
    PRIMARY KEY(player,uid)
  )`).run();
  db.prepare('CREATE INDEX IF NOT EXISTS alca_rare_alerts_ready ON alca_rare_alerts(ready)').run();
  let sending=false,stopped=false,nextSend=0;
  const put=db.prepare('INSERT OR IGNORE INTO alca_rare_alerts VALUES(?,?,?,?,?)');
  const release=db.prepare('UPDATE alca_rare_alerts SET ready=1 WHERE player=? AND ready=0');
  const remove=db.prepare('DELETE FROM alca_rare_alerts WHERE player=? AND uid=?');
  return {
    // Chamado dentro da mesma transação que salva as capturas.
    enqueue({player,playerName,captures,partial,releaseDeferred=true}){
      for(const capture of captures)
        put.bind(player,capture.uid,playerName,captureLabel(capture),partial?0:1).run();
      if(!partial&&releaseDeferred)release.bind(player).run();
    },
    async flush(){
      if(stopped||sending||now()<nextSend)return;
      const first=db.prepare('SELECT * FROM alca_rare_alerts WHERE ready=1 ORDER BY rowid LIMIT 1').first();
      if(!first)return;
      // Only the fixed mysterious messages contain line breaks. Send each one whole and by itself.
      const rows=first.label.includes('\n')?[first]:
        db.prepare('SELECT * FROM alca_rare_alerts WHERE ready=1 AND player=? AND instr(label,char(10))=0 ORDER BY rowid')
          .bind(first.player).all().results;
      sending=true;
      nextSend=now()+SEND_EVERY_MS;
      try{
        const response=await send(config.url,{
          method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
          signal:AbortSignal.timeout(8000),body:JSON.stringify(payload(config.role,rows))
        });
        if(stopped){await response.body?.cancel();return;}
        if(response.status===429){
          const seconds=Number(response.headers.get('Retry-After') ?? (await response.json().catch(()=>null))?.retry_after);
          nextSend=now()+(Number.isFinite(seconds)&&seconds>0?Math.ceil(seconds*1000):RETRY_MS);
        }else if(response.ok){
          db.transaction(()=>{for(const row of rows)remove.bind(row.player,row.uid).run();});
        }else{
          const details=await response.json().catch(()=>null);
          const code=Number.isInteger(details?.code)?' (Discord '+details.code+')':'';
          // Não insista com credenciais inválidas, destinos removidos ou configurações rejeitadas.
          if(response.status>=400&&response.status<500&&response.status!==408)stopped=true;
          nextSend=now()+RETRY_MS;
          log('Alca RNG · webhook de capturas retornou HTTP '+response.status+code+
            (stopped?' · fila pausada. Confira a integração e reinicie o serviço.':' · nova tentativa em 30 s.'));
        }
        if(!response.bodyUsed)await response.body?.cancel();
      }catch{
        nextSend=now()+RETRY_MS;
        if(!stopped)log('Alca RNG · entrega de captura pendente. Nova tentativa em 30 s.');
      }finally{sending=false;}
    },
    stop(){stopped=true;}
  };
}
