import test from 'node:test';
import assert from 'node:assert/strict';
import {comparison, sample, statistics, verdict} from '../js/guide-insights.mjs';
import {parseGuideDraft} from '../js/guide-draft-import.mjs';

test('targets compare ranges, percentages and flat minimums without scoring missing stats',()=>{
  assert.equal(verdict('35%','40–50%'),'Below');
  assert.equal(verdict('50%','40–50%'),'On target');
  assert.equal(verdict('85%','40–50%'),'Above range');
  assert.equal(verdict(2650,'2,500+'),'On target');
  assert.equal(verdict('176%','175%+'),'On target');
  assert.equal(verdict(undefined,'150%+'),'');
  assert.equal(verdict(140,'140%'),'');
  assert.equal(verdict(140,'As needed'),'');
});

test('public breakdown excludes private rows, mismatches and duplicate builds, and suppresses small samples',()=>{
  const base={characterName:'Zibai',id:'a',weaponName:'<b>',stats:[['CRIT Rate','40%']],cv:200};
  const rows=sample([base,base,{...base,id:'b',archivePrivate:true},{...base,id:'c',visibility:'hidden'},{...base,id:'d',characterName:'Other'}],'Zibai');
  assert.deepEqual(rows,[base]);
  assert.match(statistics(rows),/At least 10/);
  const html=statistics(Array.from({length:10},(_,i)=>({...base,id:i+1})));
  assert.match(html,/40.0%/);
  assert.match(html,/200.0/);
  assert.match(html,/&lt;b&gt;/);
  assert.doesNotMatch(html,/undefined|NaN/);
});

test('guide comparison shows main stats, build targets and escaped equipment',()=>{
  const html=comparison({name:'Zibai',stats:[['DEF',2300]],weapon:{name:'<test>'},artifacts:{Sands:{mainStat:'DEF 58.3%'}}},
    {name:'Triple Geo',statTargets:{rows:[{stat:'DEF',value:'2,500+'}]},artifacts:{main:{sands:'DEF%'}}},[{name:'Sword'}]);
  assert.match(html,/Below/);
  assert.match(html,/DEF%/);
  assert.match(html,/&lt;test&gt;/);
});

test('v1 import preserves independent weapon lists and targets, without granting publication rights',()=>{
  const parsed=parseGuideDraft(JSON.stringify({version:1,format:'leyra.guide-draft',content:{character:'Mavuika',
    weapons:[{name:'Shared'}],playstyles:[{name:'DPS',statTargets:{rows:[{stat:'ATK',value:'2,000+'}]}},
    {name:'Support',weapons:[{name:'Support weapon',refinement:'R1',teamDps:'101',basis:'test'}]}]}}));
  assert.equal(parsed.playstyles[0].statTargets.rows[0].value,'2,000+');
  assert.equal(parsed.playstyles[1].weapons[0].teamDps,'101');
  assert.equal(parsed.weapons[0].name,'Shared');
  assert.equal(parsed.status,undefined);
});
