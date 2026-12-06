import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateMiningRevenue,parseRefineryJob,readRefineryJobs,refineryRemaining} from './public/verse-mining-tools.mjs';
test('profit uses decimal comma, actual expenses and equal crew split',()=>{
 assert.deepEqual(calculateMiningRevenue({scu:'12,5',price:'240',costs:'500',crew:'4'}),{gross:3000,net:2500,share:625,crew:4});
 assert.equal(calculateMiningRevenue({scu:'2',price:'5',costs:'20',crew:2}).share,-5);
 assert.equal(calculateMiningRevenue({scu:'2',price:'5',costs:'',crew:'1'}).net,10);
});
test('profit rejects malformed, non-finite, negative and fractional crew inputs',()=>{
 for(const bad of [{scu:0},{scu:'4e3'},{price:'Infinity'},{price:-1},{costs:-4},{crew:0},{crew:'2,5'},{crew:101}])
  assert.throws(()=>calculateMiningRevenue({scu:1,price:2,costs:1,crew:1,...bad}));
});
const now=+new Date(2026,11,6,16,30);
test('manually enters remaining duration or a valid local wall-clock end',()=>{
 const expected={station:'ARC-L1',ore:'Gold',endAt:now+95*60000};
 assert.deepEqual(parseRefineryJob({station:' ARC-L1 ',ore:'Gold',hours:'1',minutes:'35'},now),expected);
 assert.deepEqual(parseRefineryJob({station:'ARC-L1',ore:'Gold',end:'2026-12-06T18:05'},now),expected);
});
test('rejects blank labels, past end, mixed duration, invalid time and excessive timing',()=>{
 for(const bad of [{station:''},{end:'2026-12-07T01:00',hours:'1'},{end:'2026-12-06T16:29'},{end:'2026-11-31T12:15'},{end:'2026-12-07T24:00'},{hours:'1.2'},{minutes:'60'},{hours:'720',minutes:'1'}])
  assert.throws(()=>parseRefineryJob({station:'ARC-L1',ore:'Gold',...bad},now));
});
test('refinery restore validates storage, rejects duplicate IDs and keeps past jobs',()=>{
 const job={id:'known-123',station:'ARC-L1',ore:'<script>',endAt:now-1};
 assert.deepEqual(readRefineryJobs(JSON.stringify([job,job,{...job,id:'<bad>'},{...job,id:'other',endAt:null}])),[job]);
 assert.deepEqual(readRefineryJobs('{broken'),[]);
 assert.equal(refineryRemaining(now-10,now),'Fin estimée atteinte');
 assert.equal(refineryRemaining(now+3660001,now),'1 h 1 min 01 s');
});
