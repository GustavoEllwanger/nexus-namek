import {readFile} from 'node:fs/promises';
import {CHARACTERS,SKILL_EFFECTS} from '../public/game.js';
import {primeKits} from '../public/build71-kits.js';
import {singulars} from '../public/mundo-15-kits.js';

const workerURL=new URL('../public/_worker.js',import.meta.url);
const script=(await readFile(workerURL,'utf8')).replace(/^import (.+) from '([^']+)';$/gm,
  (_,bindings,path)=>`import ${bindings} from '${new URL(path,workerURL).href}';`);
export const authoritative=await import('data:text/javascript;base64,'+Buffer.from(
  script+'\nexport {game,duelEngine,primeKits,singulars};',
).toString('base64'));

export function hydrateTestCatalog(){
  for(const card of Object.values(authoritative.game.CHARACTERS))
    CHARACTERS[card.id]={...card,...card.tier>=9&&{privateShiny:authoritative.game.spriteFor({id:card.id,shiny:true})}};
  Object.assign(SKILL_EFFECTS,authoritative.game.SKILL_EFFECTS);
  Object.assign(primeKits,authoritative.primeKits);
  Object.assign(singulars,authoritative.singulars);
}
