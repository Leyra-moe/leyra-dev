import test from 'node:test';
import assert from 'node:assert/strict';
import { fiftyFiftyResults, fiftyFiftySummary, isStandardFiveStar, standardFiveStars } from '../js/wish-fifty.mjs';

const pull = (id, rank, name, time = '2026-01-10 18:00:00') => ({ id:String(id), banner:'301', rank, name, time, itemId:null });

test('standard pool lists the eight standard 5★ characters with their join version', () => {
  assert.deepEqual(standardFiveStars.map(entry => `${entry.name} ${entry.version}`), [
    'Jean 1.0', 'Diluc 1.0', 'Mona 1.0', 'Keqing 1.0', 'Qiqi 1.0', 'Tighnari 3.1', 'Dehya 3.6', 'Yumemizuki Mizuki 5.5',
  ]);
});

test('won, lost and guaranteed follow the 50:50 chain', () => {
  const results = fiftyFiftyResults([
    pull(1,5,'Furina'), pull(2,4,'Bennett'), pull(3,5,'Diluc'), pull(4,5,'Nahida'), pull(5,5,'Furina'), pull(6,5,'Qiqi'), pull(7,5,'Qiqi'),
  ]);
  assert.deepEqual([...results], [['1','won'],['3','lost'],['4','guaranteed'],['5','won'],['6','lost'],['7','lost']]);
  assert.deepEqual(fiftyFiftySummary(results), { won:2, lost:3, guaranteed:1, played:5 });
});

test('characters count as standard only from the version that added them', () => {
  assert.equal(isStandardFiveStar(pull(1,5,'Dehya','2023-03-02 12:00:00')), false);
  assert.equal(isStandardFiveStar(pull(1,5,'Dehya','2023-04-12 12:00:00')), true);
  assert.equal(isStandardFiveStar(pull(1,5,'Yumemizuki Mizuki','2025-02-13 12:00:00')), false);
  assert.equal(isStandardFiveStar(pull(1,5,'Yumemizuki Mizuki','2025-03-27 12:00:00')), true);
  assert.equal(isStandardFiveStar(pull(1,5,'Tighnari','2022-08-25 12:00:00')), false);
  const results = fiftyFiftyResults([pull(1,5,'Dehya','2023-03-02 12:00:00'), pull(2,5,'Dehya','2023-05-01 12:00:00'), pull(3,5,'Wanderer','2023-06-01 12:00:00')]);
  assert.deepEqual([...results], [['1','won'],['2','lost'],['3','guaranteed']]);
});

test('an unknown 5★ leaves the next featured result unknown', () => {
  const results = fiftyFiftyResults([pull(1,5,'Not a real name'), pull(2,5,'Furina'), pull(3,5,'Nahida')]);
  assert.deepEqual([...results], [['3','won']]);
});
