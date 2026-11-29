// Limite de requisições em memória (balde de fichas) para a API do servidor Node.
// Cada chave tem um balde que enche `rate` fichas por segundo até `burst`.
export function createRateLimiter({rate,burst,maxKeys=100000,now=()=>Date.now()}){
  const buckets=new Map();
  function sweep(at){
    // Baldes cheios não guardam informação útil: descartá-los limita a memória.
    for(const [key,bucket] of buckets)
      if(bucket.tokens+(at-bucket.at)/1000*rate>=burst)buckets.delete(key);
  }
  return {
    // Devolve 0 quando a requisição pode seguir, ou os segundos até a próxima ficha.
    take(key){
      const at=now();
      let bucket=buckets.get(key);
      if(!bucket){
        if(buckets.size>=maxKeys)sweep(at);
        bucket={tokens:burst,at};
        buckets.set(key,bucket);
      }
      bucket.tokens=Math.min(burst,bucket.tokens+(at-bucket.at)/1000*rate);
      bucket.at=at;
      if(bucket.tokens>=1){bucket.tokens-=1;return 0;}
      return Math.max(1,Math.ceil((1-bucket.tokens)/rate));
    },
    sweep:()=>sweep(now()),
    get size(){return buckets.size;}
  };
}

// Agrupa IPv6 pelo bloco /64, que costuma ser entregue inteiro a um mesmo cliente.
export function clientKey(ip){
  if(typeof ip!=='string'||!ip.includes(':'))return ip||'local';
  if(ip.startsWith('::ffff:'))return ip.slice(7);
  const [head]=ip.split('%');
  const parts=head.split('::');
  const left=parts[0]?parts[0].split(':'):[];
  const right=parts.length>1&&parts[1]?parts[1].split(':'):[];
  const groups=[...left,...Array(Math.max(0,8-left.length-right.length)).fill('0'),...right];
  return groups.slice(0,4).map(g=>g.toLowerCase().replace(/^0+(?=.)/,'')).join(':')+'::/64';
}
