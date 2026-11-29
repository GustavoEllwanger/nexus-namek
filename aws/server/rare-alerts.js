const RETRY_MS=30000;
const SEND_EVERY_MS=3000;

export function readRareAlertConfig(env){
  const address=env.ALCA_DISCORD_RARE_WEBHOOK;
  const role=env.ALCA_DISCORD_RARE_ROLE_ID;
  if(!address&&!role)return null;
  try{
    const url=new URL(address);
    if(url.origin!=='https://discord.com'||url.username||url.password||
      !/^\/api(?:\/v\d+)?\/webhooks\/\d{17,20}\/[A-Za-z0-9_-]+$/.test(url.pathname)||
      !/^\d{17,20}$/.test(role??''))return null;
    url.search='?wait=true';
    url.hash='';
    return {url,role};
  }catch{return null;}
}

function text(value){
  return value.replace(/[\\`*_~|<>@\[\]\r\n]/g,' ').trim();
}

function payload(role,rows){
  const title=rows.length===1?'Captura rara':'Capturas raras';
  const lines=rows.slice(0,8).map(({label})=>'• '+label);
  if(rows.length>lines.length)lines.push('• +'+(rows.length-lines.length)+' captura(s)');
  return {
    content:'<@&'+role+'> **'+title+' de '+text(rows[0].player_name)+'**\n'+lines.join('\n'),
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
    enqueue({player,playerName,captures,partial}){
      for(const {uid,tier,name,shiny} of captures){
        const rarity=tier===8?'Transcendente':name?'Singular':'???';
        const label=name?text(name)+(shiny?' · Shiny':'')+' · '+rarity:'Personagem de raridade ???';
        put.bind(player,uid,playerName,label,partial?0:1).run();
      }
      if(!partial)release.bind(player).run();
    },
    async flush(){
      if(stopped||sending||now()<nextSend)return;
      const first=db.prepare('SELECT player FROM alca_rare_alerts WHERE ready=1 ORDER BY rowid LIMIT 1').first();
      if(!first)return;
      const rows=db.prepare('SELECT * FROM alca_rare_alerts WHERE ready=1 AND player=? ORDER BY rowid').bind(first.player).all().results;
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
          // Uma URL revogada ou sem acesso exige correção no Discord e reinício do serviço.
          if(response.status>=400&&response.status<500)stopped=true;
          nextSend=now()+RETRY_MS;
          log('Alca RNG · webhook de capturas retornou HTTP '+response.status);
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
