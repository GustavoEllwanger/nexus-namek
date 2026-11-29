import assert from 'node:assert/strict';
import test from 'node:test';
import {applyGameAction,fresh} from '../public/game.js';

test('presets de formação forjados são recusados sem erro',()=>{
  for(const preset of ['__proto__','constructor','toString','hasOwnProperty','inexistente']){
    const state=fresh(Date.UTC(2026,10,1),7);
    const positions=JSON.stringify(state.positions);
    assert.equal(applyGameAction(state,{type:'formationPreset',preset},Date.UTC(2026,10,1)),false,preset);
    assert.equal(JSON.stringify(state.positions),positions,preset);
  }
});
